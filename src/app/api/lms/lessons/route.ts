import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  lessons,
  modules,
  liveSessions,
  programmes,
  QuizQuestion,
} from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { generateCode } from "@/lib/lms";

async function authorizeProgrammeInstructor(
  programmeId: number,
  userId: number,
  role: string
) {
  const [prog] = await db
    .select()
    .from(programmes)
    .where(eq(programmes.id, programmeId))
    .limit(1);
  if (!prog) return { ok: false, status: 404, error: "Programme not found", prog: null };
  if (role === "instructor" && prog.instructorId && prog.instructorId !== userId) {
    return {
      ok: false,
      status: 403,
      error: "You can only manage curriculum for programmes assigned to you.",
      prog: null,
    };
  }
  return { ok: true, status: 200, error: "", prog };
}

export async function POST(req: Request) {
  try {
    const session = await getSessionUser();
    if (!session || (session.role !== "instructor" && session.role !== "admin")) {
      return NextResponse.json(
        { error: "Instructor or Admin authorization required" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const action = String(body.action || "lesson");
    const programmeId = Number(body.programmeId);

    const authz = await authorizeProgrammeInstructor(
      programmeId,
      session.id,
      session.role
    );
    if (!authz.ok || !authz.prog) {
      return NextResponse.json({ error: authz.error }, { status: authz.status });
    }
    const prog = authz.prog;

    if (action === "module") {
      const title = String(body.title || "").trim();
      const description = String(body.description || "").trim();
      if (!title) {
        return NextResponse.json({ error: "Module title is required." }, { status: 400 });
      }
      const existingMods = await db
        .select()
        .from(modules)
        .where(eq(modules.programmeId, prog.id));
      const [createdModule] = await db
        .insert(modules)
        .values({
          programmeId: prog.id,
          title,
          description: description || "Curriculum module",
          sortOrder: existingMods.length + 1,
        })
        .returning();
      return NextResponse.json({ module: createdModule }, { status: 201 });
    }

    if (action === "live_session") {
      const title = String(body.title || "").trim();
      const description = String(body.description || "").trim();
      const scheduledAt = String(body.scheduledAt || "").trim();
      const durationMinutes = Number(body.durationMinutes) || 60;

      if (!title || !scheduledAt) {
        return NextResponse.json(
          { error: "Live class title and scheduled date/time are required." },
          { status: 400 }
        );
      }

      const [created] = await db
        .insert(liveSessions)
        .values({
          programmeId: prog.id,
          instructorId: session.id,
          title,
          description: description || "Interactive live faculty seminar and Q&A.",
          scheduledAt,
          durationMinutes,
          meetingRoomCode: generateCode("AIEA-LIVE"),
          status: "upcoming",
        })
        .returning();

      return NextResponse.json({ liveSession: created }, { status: 201 });
    }

    // Create lesson
    let moduleId = Number(body.moduleId);
    if (!moduleId) {
      const existingMods = await db
        .select()
        .from(modules)
        .where(eq(modules.programmeId, prog.id))
        .orderBy(asc(modules.sortOrder));
      if (existingMods.length > 0) {
        moduleId = existingMods[0].id;
      } else {
        const [newMod] = await db
          .insert(modules)
          .values({
            programmeId: prog.id,
            title: `Module 1: Core Curriculum`,
            description: "Instructor-authored curriculum unit",
            sortOrder: 1,
          })
          .returning();
        moduleId = newMod.id;
      }
    }

    const title = String(body.title || "").trim();
    const lessonType = String(body.lessonType || "reading");
    const content = String(body.content || "").trim();
    const durationMinutes = Number(body.durationMinutes) || 25;

    if (!title || !content) {
      return NextResponse.json(
        { error: "Lesson title and content are required." },
        { status: 400 }
      );
    }

    const existingLessons = await db
      .select({ id: lessons.id })
      .from(lessons)
      .where(eq(lessons.programmeId, prog.id));

    let quizData: QuizQuestion[] | null = null;
    if (lessonType === "quiz" && Array.isArray(body.quizData)) {
      quizData = body.quizData as QuizQuestion[];
    }

    const [createdLesson] = await db
      .insert(lessons)
      .values({
        moduleId,
        programmeId: prog.id,
        title,
        lessonType,
        durationMinutes,
        videoUrl: lessonType === "video" ? "studio-seminar-01" : null,
        muxPlaybackId: body.muxPlaybackId ? String(body.muxPlaybackId).trim() : null,
        content,
        quizData,
        assignmentPrompt:
          lessonType === "assignment"
            ? String(body.assignmentPrompt || content)
            : null,
        downloadableTitle: body.downloadableTitle
          ? String(body.downloadableTitle)
          : `${prog.code}-${title.slice(0, 20).replace(/[^a-zA-Z0-9]+/g, "-")}.md`,
        downloadableContent: String(body.downloadableContent || `# ${title}\n\n${content}`),
        sortOrder: Number(body.sortOrder) || existingLessons.length + 1,
      })
      .returning();

    return NextResponse.json({ lesson: createdLesson }, { status: 201 });
  } catch (err) {
    console.error("POST /api/lms/lessons error:", err);
    return NextResponse.json({ error: "Failed to save curriculum item" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getSessionUser();
    if (!session || (session.role !== "instructor" && session.role !== "admin")) {
      return NextResponse.json(
        { error: "Instructor or Admin authorization required" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const lessonId = Number(body.lessonId);
    const [existing] = await db
      .select()
      .from(lessons)
      .where(eq(lessons.id, lessonId))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
    }

    const authz = await authorizeProgrammeInstructor(
      existing.programmeId,
      session.id,
      session.role
    );
    if (!authz.ok) {
      return NextResponse.json({ error: authz.error }, { status: authz.status });
    }

    const updates: Partial<typeof lessons.$inferInsert> = {};
    if (typeof body.title === "string" && body.title.trim()) {
      updates.title = body.title.trim();
    }
    if (typeof body.content === "string" && body.content.trim()) {
      updates.content = body.content.trim();
    }
    if (typeof body.durationMinutes === "number" && body.durationMinutes > 0) {
      updates.durationMinutes = body.durationMinutes;
    }
    if (typeof body.sortOrder === "number") {
      updates.sortOrder = body.sortOrder;
    }
    if (typeof body.assignmentPrompt === "string") {
      updates.assignmentPrompt = body.assignmentPrompt;
    }
    if (typeof body.downloadableTitle === "string") {
      updates.downloadableTitle = body.downloadableTitle;
    }
    if (typeof body.downloadableContent === "string") {
      updates.downloadableContent = body.downloadableContent;
    }
    if (Array.isArray(body.quizData)) {
      updates.quizData = body.quizData as QuizQuestion[];
    }
    if (typeof body.muxPlaybackId === "string") {
      updates.muxPlaybackId = body.muxPlaybackId.trim() || null;
    }

    const [updated] = await db
      .update(lessons)
      .set(updates)
      .where(eq(lessons.id, existing.id))
      .returning();

    return NextResponse.json({ lesson: updated });
  } catch (err) {
    console.error("PATCH /api/lms/lessons error:", err);
    return NextResponse.json({ error: "Failed to update lesson" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getSessionUser();
    if (!session || (session.role !== "instructor" && session.role !== "admin")) {
      return NextResponse.json(
        { error: "Instructor or Admin authorization required" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const lessonId = Number(searchParams.get("lessonId"));
    const [existing] = await db
      .select()
      .from(lessons)
      .where(eq(lessons.id, lessonId))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
    }

    const authz = await authorizeProgrammeInstructor(
      existing.programmeId,
      session.id,
      session.role
    );
    if (!authz.ok) {
      return NextResponse.json({ error: authz.error }, { status: authz.status });
    }

    await db.delete(lessons).where(eq(lessons.id, existing.id));
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/lms/lessons error:", err);
    return NextResponse.json({ error: "Failed to delete lesson" }, { status: 500 });
  }
}
