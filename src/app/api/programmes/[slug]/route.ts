import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  programmes,
  faculties,
  users,
  modules,
  lessons,
  liveSessions,
  communities,
} from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { logAudit, sanitizeDetails } from "@/lib/audit";
import { ensureSeeded } from "@/lib/seed";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    await ensureSeeded();
    const { slug } = await context.params;
    const [row] = await db
      .select({
        programme: programmes,
        faculty: faculties,
        instructor: {
          id: users.id,
          name: users.name,
          title: users.title,
          bio: users.bio,
          avatarUrl: users.avatarUrl,
        },
      })
      .from(programmes)
      .innerJoin(faculties, eq(programmes.facultyId, faculties.id))
      .leftJoin(users, eq(programmes.instructorId, users.id))
      .where(eq(programmes.slug, slug))
      .limit(1);

    if (!row) {
      return NextResponse.json({ error: "Programme not found" }, { status: 404 });
    }

    const progModules = await db
      .select()
      .from(modules)
      .where(eq(modules.programmeId, row.programme.id))
      .orderBy(asc(modules.sortOrder));

    const progLessons = await db
      .select({
        id: lessons.id,
        moduleId: lessons.moduleId,
        title: lessons.title,
        lessonType: lessons.lessonType,
        durationMinutes: lessons.durationMinutes,
        sortOrder: lessons.sortOrder,
      })
      .from(lessons)
      .where(eq(lessons.programmeId, row.programme.id))
      .orderBy(asc(lessons.sortOrder));

    const sessions = await db
      .select()
      .from(liveSessions)
      .where(eq(liveSessions.programmeId, row.programme.id));

    const [community] = await db
      .select()
      .from(communities)
      .where(eq(communities.programmeId, row.programme.id))
      .limit(1);

    return NextResponse.json({
      programme: {
        ...row.programme,
        faculty: row.faculty,
        instructor: row.instructor,
        modules: progModules.map((m) => ({
          ...m,
          lessons: progLessons.filter((l) => l.moduleId === m.id),
        })),
        liveSessions: sessions,
        community,
      },
    });
  } catch (err) {
    console.error("GET /api/programmes/[slug] error:", err);
    return NextResponse.json({ error: "Failed to load programme" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
    }

    const { slug } = await context.params;
    const body = await req.json();

    const [existing] = await db
      .select()
      .from(programmes)
      .where(eq(programmes.slug, slug))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Programme not found" }, { status: 404 });
    }

    const updates: Partial<typeof programmes.$inferInsert> = {};
    if (typeof body.title === "string" && body.title.trim()) {
      updates.title = body.title.trim();
    }
    if (typeof body.subtitle === "string") {
      updates.subtitle = body.subtitle.trim();
    }
    if (typeof body.priceUsd === "number") {
      updates.priceUsd = Math.max(0, body.priceUsd);
      updates.isFree = body.priceUsd === 0;
    }
    if (typeof body.isFree === "boolean") {
      updates.isFree = body.isFree;
      if (body.isFree) updates.priceUsd = 0;
    }
    if (typeof body.featured === "boolean") {
      updates.featured = body.featured;
    }
    if (typeof body.published === "boolean") {
      updates.published = body.published;
    }
    if (typeof body.deliveryMode === "string") {
      updates.deliveryMode = body.deliveryMode;
    }
    if (typeof body.nextCohortDate === "string") {
      updates.nextCohortDate = body.nextCohortDate;
    }
    if (typeof body.instructorId === "number") {
      updates.instructorId = body.instructorId;
    }
    // Tutors are assigned by administrators; the portal account follows the tutor.
    if (body.tutorId === null || typeof body.tutorId === "number") {
      updates.tutorId = body.tutorId as number | null;
    }

    const [updated] = await db
      .update(programmes)
      .set(updates)
      .where(eq(programmes.id, existing.id))
      .returning();

    await logAudit({
      actorId: session.id,
      actorEmail: session.email,
      action: "programme.updated",
      entityType: "programme",
      entityId: existing.id,
      details: sanitizeDetails(body as Record<string, unknown>),
    });

    return NextResponse.json({ programme: updated });
  } catch (err) {
    console.error("PATCH /api/programmes/[slug] error:", err);
    return NextResponse.json({ error: "Failed to update programme" }, { status: 500 });
  }
}
