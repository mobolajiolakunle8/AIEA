import { NextResponse } from "next/server";
import { db } from "@/db";
import { liveSessions, liveAttendance } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { isStaffForProgramme, isEnrolled } from "@/lib/access";
import { createLiveKitToken, isLiveKitConfigured } from "@/lib/livekit";

export async function POST(req: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  const body = await req.json();
  const sessionId = Number(body.sessionId);
  const [ls] = await db.select().from(liveSessions).where(eq(liveSessions.id, sessionId)).limit(1);
  if (!ls) {
    return NextResponse.json({ error: "Live session not found." }, { status: 404 });
  }

  const staff = await isStaffForProgramme(session, ls.programmeId);
  if (!staff && !(await isEnrolled(session.id, ls.programmeId))) {
    return NextResponse.json({ error: "Enrol in this programme to join its live seminars." }, { status: 403 });
  }

  // Attendance is recorded whenever a learner opens the room, with or without video.
  const [existing] = await db
    .select({ id: liveAttendance.id })
    .from(liveAttendance)
    .where(and(eq(liveAttendance.userId, session.id), eq(liveAttendance.sessionId, ls.id)))
    .limit(1);
  if (!existing) {
    await db.insert(liveAttendance).values({
      userId: session.id,
      sessionId: ls.id,
      programmeId: ls.programmeId,
      status: "attended",
    });
  }

  if (!isLiveKitConfigured()) {
    return NextResponse.json({
      configured: false,
      error: "Live video is not connected on this server yet. Your attendance has been recorded.",
    });
  }

  const token = createLiveKitToken({
    identity: `user-${session.id}`,
    name: session.name,
    room: ls.meetingRoomCode,
    canPublish: staff,
  });

  return NextResponse.json({
    configured: true,
    serverUrl: process.env.LIVEKIT_URL,
    token,
    roomName: ls.meetingRoomCode,
    canPublish: staff,
  });
}
