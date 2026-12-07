import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  certificates,
  programmes,
  users,
  analyticsEvents,
  notifications,
} from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { generateCode } from "@/lib/lms";
import { ensureSeeded } from "@/lib/seed";

export async function GET(req: Request) {
  try {
    await ensureSeeded();
    const { searchParams } = new URL(req.url);
    const code = (searchParams.get("code") || "").trim().toUpperCase();

    if (!code) {
      return NextResponse.json(
        { error: "Please provide a certificate verification ID." },
        { status: 400 }
      );
    }

    const [cert] = await db
      .select({
        certificate: certificates,
        programme: {
          slug: programmes.slug,
          code: programmes.code,
          level: programmes.level,
          durationWeeks: programmes.durationWeeks,
        },
      })
      .from(certificates)
      .innerJoin(programmes, eq(certificates.programmeId, programmes.id))
      .where(eq(certificates.verificationCode, code))
      .limit(1);

    await db.insert(analyticsEvents).values({
      eventType: "certificate_verify",
      path: `/verify/${code}`,
      meta: { code, found: cert ? "yes" : "no" },
    });

    if (!cert) {
      return NextResponse.json({ valid: false, certificate: null }, { status: 404 });
    }

    return NextResponse.json({
      valid: cert.certificate.status === "valid",
      certificate: {
        ...cert.certificate,
        programme: cert.programme,
      },
      accreditationDisclosure:
        "This verifiable credential attests to successful completion of the stated AIEA programme. Formal institutional accreditation pathways remain under active evaluation.",
    });
  } catch (err) {
    console.error("GET /api/certificates/verify error:", err);
    return NextResponse.json({ error: "Verification lookup failed" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
    }

    const body = await req.json();
    const userId = Number(body.userId);
    const programmeId = Number(body.programmeId);
    const distinction = String(body.distinction || "Completed with Distinction");

    const [student] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    const [prog] = await db
      .select()
      .from(programmes)
      .where(eq(programmes.id, programmeId))
      .limit(1);

    if (!student || !prog) {
      return NextResponse.json(
        { error: "Valid user and programme are required." },
        { status: 400 }
      );
    }

    let instructorName = "Dr. Ngozi Adeyemi";
    if (prog.instructorId) {
      const [inst] = await db
        .select({ name: users.name })
        .from(users)
        .where(eq(users.id, prog.instructorId))
        .limit(1);
      if (inst) instructorName = inst.name;
    }

    const code = generateCode("AIEA");
    const [created] = await db
      .insert(certificates)
      .values({
        verificationCode: code,
        userId: student.id,
        programmeId: prog.id,
        recipientName: student.name,
        programmeTitle: prog.title,
        distinction,
        instructorName,
        status: "valid",
      })
      .returning();

    await db.insert(notifications).values({
      userId: student.id,
      title: `Certificate Issued: ${code}`,
      body: `An official AIEA Certificate for ${prog.title} has been issued to your record.`,
      linkUrl: `/verify/${code}`,
    });

    return NextResponse.json({ certificate: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/certificates/verify error:", err);
    return NextResponse.json({ error: "Failed to issue certificate" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
    }
    const body = await req.json();
    const id = Number(body.id);
    const status = body.status === "revoked" ? "revoked" : "valid";

    const [updated] = await db
      .update(certificates)
      .set({ status })
      .where(eq(certificates.id, id))
      .returning();

    return NextResponse.json({ certificate: updated });
  } catch (err) {
    console.error("PATCH /api/certificates/verify error:", err);
    return NextResponse.json({ error: "Failed to update certificate" }, { status: 500 });
  }
}
