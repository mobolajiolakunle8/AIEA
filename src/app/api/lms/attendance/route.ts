import { NextResponse } from "next/server";
import { db } from "@/db";
import { liveAttendance, liveSessions, enrollments, users } from "@/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const sessionId = Number(body.sessionId);

    const [ls] = await db
      .select()
      .from(liveSessions)
      .where(eq(liveSessions.id, sessionId))
      .limit(1);

    if (!ls) {
      return NextResponse.json({ error: "Live session not found" }, { status: 404 });
    }

    if (session.role !== "admin" && session.role !== "instructor") {
      const [enrol] = await db
        .select({ id: enrollments.id })
        .from(enrollments)
        .where(
          and(
            eq(enrollments.userId, session.id),
            eq(enrollments.programmeId, ls.programmeId)
          )
        )
        .limit(1);
      if (!enrol) {
        return NextResponse.json(
          { error: "Please enrol in this programme to join its live seminars." },
          { status: 403 }
        );
      }
    }

    const [existing] = await db
      .select()
      .from(liveAttendance)
      .where(
        and(
          eq(liveAttendance.userId, session.id),
          eq(liveAttendance.sessionId, ls.id)
        )
      )
      .limit(1);

    if (existing) {
      return NextResponse.json({ attendance: existing, alreadyRecorded: true });
    }

    const [created] = await db
      .insert(liveAttendance)
      .values({
        userId: session.id,
        sessionId: ls.id,
        programmeId: ls.programmeId,
        status: "attended",
      })
      .returning();

    return NextResponse.json({ attendance: created, alreadyRecorded: false }, { status: 201 });
  } catch (err) {
    console.error("POST /api/lms/attendance error:", err);
    return NextResponse.json({ error: "Failed to record attendance" }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const session = await getSessionUser();
    if (!session || (session.role !== "instructor" && session.role !== "admin")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const { searchParams } = new URL(req.url);
    const sessionId = Number(searchParams.get("sessionId"));

    const rows = await db
      .select({
        id: liveAttendance.id,
        sessionId: liveAttendance.sessionId,
        joinedAt: liveAttendance.joinedAt,
        status: liveAttendance.status,
        studentName: users.name,
        studentEmail: users.email,
      })
      .from(liveAttendance)
      .innerJoin(users, eq(liveAttendance.userId, users.id))
      .where(sessionId ? eq(liveAttendance.sessionId, sessionId) : undefined)
      .orderBy(desc(liveAttendance.joinedAt));

    return NextResponse.json({ attendance: rows });
  } catch (err) {
    console.error("GET /api/lms/attendance error:", err);
    return NextResponse.json({ error: "Failed to load attendance" }, { status: 500 });
  }
}
