import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  assignmentSubmissions,
  lessons,
  lessonProgress,
  enrollments,
  notifications,
  programmes,
  users,
} from "@/db/schema";
import { sendEmail } from "@/lib/email";
import { and, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { recalculateProgrammeProgress } from "@/lib/lms";

export async function POST(req: Request) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const lessonId = Number(body.lessonId);
    const submissionText = String(body.submissionText || "").trim();
    const artifactUrl = String(body.artifactUrl || "").trim();

    if (!lessonId || submissionText.length < 20) {
      return NextResponse.json(
        { error: "Please provide a substantive assignment response (minimum 20 characters)." },
        { status: 400 }
      );
    }

    const [lesson] = await db
      .select()
      .from(lessons)
      .where(eq(lessons.id, lessonId))
      .limit(1);

    if (!lesson) {
      return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
    }

    const [enrolment] = await db
      .select()
      .from(enrollments)
      .where(
        and(
          eq(enrollments.userId, session.id),
          eq(enrollments.programmeId, lesson.programmeId)
        )
      )
      .limit(1);

    if (!enrolment) {
      return NextResponse.json(
        { error: "Please enrol in this programme before submitting assignments." },
        { status: 403 }
      );
    }

    const [submission] = await db
      .insert(assignmentSubmissions)
      .values({
        userId: session.id,
        lessonId: lesson.id,
        programmeId: lesson.programmeId,
        submissionText,
        artifactUrl: artifactUrl || null,
        status: "submitted",
      })
      .returning();

    const [existingProgress] = await db
      .select()
      .from(lessonProgress)
      .where(
        and(
          eq(lessonProgress.userId, session.id),
          eq(lessonProgress.lessonId, lesson.id)
        )
      )
      .limit(1);

    if (!existingProgress) {
      await db.insert(lessonProgress).values({
        userId: session.id,
        lessonId: lesson.id,
        programmeId: lesson.programmeId,
        completed: true,
      });
    }

    const summary = await recalculateProgrammeProgress(session.id, lesson.programmeId);

    return NextResponse.json(
      {
        submission,
        progressPercent: summary.progressPercent,
        certificateCode: summary.certificateCode,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/lms/assignments error:", err);
    return NextResponse.json({ error: "Failed to submit assignment" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getSessionUser();
    if (!session || (session.role !== "instructor" && session.role !== "admin")) {
      return NextResponse.json(
        { error: "Instructor or Admin authorization required." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const submissionId = Number(body.submissionId);
    const score = Math.min(100, Math.max(0, Number(body.score)));
    const feedback = String(body.feedback || "").trim();

    if (!submissionId || Number.isNaN(score) || !feedback) {
      return NextResponse.json(
        { error: "Submission ID, numeric score (0-100), and feedback are required." },
        { status: 400 }
      );
    }

    const [updated] = await db
      .update(assignmentSubmissions)
      .set({
        score,
        feedback,
        status: "graded",
        gradedBy: session.id,
        gradedAt: new Date(),
      })
      .where(eq(assignmentSubmissions.id, submissionId))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 });
    }

    const [prog] = await db
      .select()
      .from(programmes)
      .where(eq(programmes.id, updated.programmeId))
      .limit(1);

    await db.insert(notifications).values({
      userId: updated.userId,
      title: `Assignment Graded (${score}%): ${prog?.code || "Course"}`,
      body: `${session.name} reviewed your submission: "${feedback.slice(0, 120)}"`,
      linkUrl: prog ? `/learn/${prog.slug}` : "/dashboard",
    });

    const [learner] = await db
      .select({ email: users.email, name: users.name })
      .from(users)
      .where(eq(users.id, updated.userId))
      .limit(1);
    if (learner) {
      await sendEmail({
        to: learner.email,
        subject: `Your assignment has been graded (${score}%)`,
        text: `Hello ${learner.name},\n\n${session.name} has graded your submission for ${prog?.code ?? "your programme"} with a score of ${score}%.\n\nFeedback: ${feedback}\n\nView the full feedback in your AIEA Learning Portal.\n\nLEARN. MASTER. EXCEL.`,
      });
    }

    return NextResponse.json({ submission: updated });
  } catch (err) {
    console.error("PATCH /api/lms/assignments error:", err);
    return NextResponse.json({ error: "Failed to grade assignment" }, { status: 500 });
  }
}
