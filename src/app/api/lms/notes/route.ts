import { NextResponse } from "next/server";
import { db } from "@/db";
import { lessons, lessonNotes } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { isStaffForProgramme, isEnrolled } from "@/lib/access";

async function authoriseLesson(lessonId: number, session: { id: number; role: "student" | "instructor" | "admin" }) {
  const [lesson] = await db.select().from(lessons).where(eq(lessons.id, lessonId)).limit(1);
  if (!lesson) return null;
  const allowed = (await isStaffForProgramme(session as Parameters<typeof isStaffForProgramme>[0], lesson.programmeId))
    || (await isEnrolled(session.id, lesson.programmeId));
  return allowed ? lesson : null;
}

/** Private, per-learner notes attached to a lesson. */
export async function GET(req: Request) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const lessonId = Number(new URL(req.url).searchParams.get("lessonId"));
  const lesson = await authoriseLesson(lessonId, session);
  if (!lesson) return NextResponse.json({ error: "Enrolment required." }, { status: 403 });

  const [note] = await db
    .select({ body: lessonNotes.body, updatedAt: lessonNotes.updatedAt })
    .from(lessonNotes)
    .where(and(eq(lessonNotes.userId, session.id), eq(lessonNotes.lessonId, lessonId)))
    .limit(1);

  return NextResponse.json({ body: note?.body ?? "", updatedAt: note?.updatedAt ?? null });
}

export async function PUT(req: Request) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const body = await req.json();
  const lessonId = Number(body.lessonId);
  const text = String(body.body ?? "").slice(0, 5000);
  const lesson = await authoriseLesson(lessonId, session);
  if (!lesson) return NextResponse.json({ error: "Enrolment required." }, { status: 403 });

  await db
    .insert(lessonNotes)
    .values({ userId: session.id, lessonId, body: text, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: [lessonNotes.userId, lessonNotes.lessonId],
      set: { body: text, updatedAt: new Date() },
    });

  return NextResponse.json({ ok: true, savedAt: new Date().toISOString() });
}
