import { NextResponse } from "next/server";
import { db } from "@/db";
import { tutors, programmes, users } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { logAudit, sanitizeDetails } from "@/lib/audit";

async function requireAdmin() {
  const session = await getSessionUser();
  if (!session || session.role !== "admin") return null;
  return session;
}

export async function GET() {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  const rows = await db
    .select({
      tutor: tutors,
      portalEmail: users.email,
    })
    .from(tutors)
    .leftJoin(users, eq(tutors.userId, users.id))
    .orderBy(asc(tutors.sortOrder), asc(tutors.id));

  const allProgrammes = await db
    .select({ id: programmes.id, code: programmes.code, title: programmes.title, tutorId: programmes.tutorId })
    .from(programmes);

  return NextResponse.json({
    tutors: rows.map((r) => ({
      ...r.tutor,
      qualifications: (r.tutor.qualifications || []) as string[],
      portalEmail: r.portalEmail,
      programmes: allProgrammes
        .filter((p) => p.tutorId === r.tutor.id)
        .map((p) => ({ id: p.id, code: p.code, title: p.title })),
    })),
    programmes: allProgrammes,
  });
}

function normaliseQualifications(input: unknown): string[] {
  if (Array.isArray(input)) {
    return input.map((q) => String(q).trim()).filter((q) => q.length > 0).slice(0, 12);
  }
  if (typeof input === "string") {
    return input
      .split(/\n|;/)
      .map((q) => q.trim())
      .filter((q) => q.length > 0)
      .slice(0, 12);
  }
  return [];
}

export async function POST(req: Request) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  const body = await req.json();
  const name = String(body.name || "").trim();
  const title = String(body.title || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const qualifications = normaliseQualifications(body.qualifications);

  if (!name || !title) {
    return NextResponse.json({ error: "Tutor name and academic title are required." }, { status: 400 });
  }
  if (qualifications.length === 0) {
    return NextResponse.json({ error: "List at least one qualification." }, { status: 400 });
  }

  let userId: number | null = null;
  if (email) {
    const [portalUser] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (portalUser) userId = portalUser.id;
  }

  const [existing] = email
    ? await db.select({ id: tutors.id }).from(tutors).where(eq(tutors.email, email)).limit(1)
    : [];

  if (existing) {
    const [updated] = await db
      .update(tutors)
      .set({
        name,
        title,
        qualifications,
        bio: String(body.bio || "").trim() || null,
        email: email || null,
        country: String(body.country || "").trim() || null,
        avatarUrl: String(body.avatarUrl || "").trim() || null,
        userId,
      })
      .where(eq(tutors.id, existing.id))
      .returning();
    await logAudit({
      actorId: session.id,
      actorEmail: session.email,
      action: "tutor.updated",
      entityType: "tutor",
      entityId: existing.id,
      details: sanitizeDetails(body as Record<string, unknown>),
    });
    return NextResponse.json({ tutor: updated });
  }

  const [created] = await db
    .insert(tutors)
    .values({
      name,
      title,
      qualifications,
      bio: String(body.bio || "").trim() || null,
      email: email || null,
      country: String(body.country || "").trim() || null,
      avatarUrl: String(body.avatarUrl || "").trim() || null,
      userId,
    })
    .returning();

  await logAudit({
    actorId: session.id,
    actorEmail: session.email,
    action: "tutor.created",
    entityType: "tutor",
    entityId: created.id,
    details: sanitizeDetails(body as Record<string, unknown>),
  });

  return NextResponse.json({ tutor: created }, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  const body = await req.json();

  // Assign or reassign a tutor to a programme.
  if (body.action === "assign") {
    const programmeId = Number(body.programmeId);
    const tutorId = body.tutorId ? Number(body.tutorId) : null;
    if (!programmeId) {
      return NextResponse.json({ error: "A programme is required." }, { status: 400 });
    }

    const [updated] = await db
      .update(programmes)
      .set({ tutorId })
      .where(eq(programmes.id, programmeId))
      .returning();

    // Keep the instructor portal account aligned with the assigned tutor.
    let instructorId: number | null = null;
    if (tutorId) {
      const [tutor] = await db.select({ userId: tutors.userId }).from(tutors).where(eq(tutors.id, tutorId)).limit(1);
      instructorId = tutor?.userId ?? null;
    }
    if (instructorId) {
      await db.update(programmes).set({ instructorId }).where(eq(programmes.id, programmeId));
    }

    await logAudit({
      actorId: session.id,
      actorEmail: session.email,
      action: "tutor.assigned",
      entityType: "programme",
      entityId: programmeId,
      details: { tutorId: tutorId ?? "cleared" },
    });

    return NextResponse.json({ programme: updated });
  }

  const id = Number(body.id);
  if (!id) return NextResponse.json({ error: "Tutor id is required." }, { status: 400 });

  const updates: Partial<typeof tutors.$inferInsert> = {};
  if (typeof body.name === "string" && body.name.trim()) updates.name = body.name.trim();
  if (typeof body.title === "string" && body.title.trim()) updates.title = body.title.trim();
  if (body.qualifications !== undefined) updates.qualifications = normaliseQualifications(body.qualifications);
  if (typeof body.bio === "string") updates.bio = body.bio.trim() || null;
  if (typeof body.country === "string") updates.country = body.country.trim() || null;
  if (typeof body.avatarUrl === "string") updates.avatarUrl = body.avatarUrl.trim() || null;
  if (typeof body.isActive === "boolean") updates.isActive = body.isActive;
  if (typeof body.sortOrder === "number") updates.sortOrder = body.sortOrder;

  const [updated] = await db.update(tutors).set(updates).where(eq(tutors.id, id)).returning();
  await logAudit({
    actorId: session.id,
    actorEmail: session.email,
    action: "tutor.updated",
    entityType: "tutor",
    entityId: id,
    details: sanitizeDetails(body as Record<string, unknown>),
  });
  return NextResponse.json({ tutor: updated });
}

export async function DELETE(req: Request) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Tutor id is required." }, { status: 400 });

  await db.update(programmes).set({ tutorId: null }).where(eq(programmes.tutorId, id));
  await db.delete(tutors).where(eq(tutors.id, id));

  await logAudit({
    actorId: session.id,
    actorEmail: session.email,
    action: "tutor.deleted",
    entityType: "tutor",
    entityId: id,
  });
  return NextResponse.json({ ok: true });
}
