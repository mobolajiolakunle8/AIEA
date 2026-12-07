import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  lessons,
  lessonProgress,
  enrollments,
  quizAttempts,
  QuizQuestion,
} from "@/db/schema";
import { and, desc, eq } from "drizzle-orm";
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
    const answers = Array.isArray(body.answers) ? (body.answers as number[]) : null;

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

    if (!enrolment && session.role !== "admin" && session.role !== "instructor") {
      return NextResponse.json(
        { error: "Please enrol in this programme to record progress." },
        { status: 403 }
      );
    }

    let quizScore: number | null = null;
    let quizResults: { correct: boolean; explanation: string; correctIndex: number }[] | null =
      null;
    let passed = true;

    if (lesson.lessonType === "quiz" && Array.isArray(lesson.quizData) && answers) {
      const questions = lesson.quizData as QuizQuestion[];
      let correctCount = 0;
      quizResults = questions.map((q, idx) => {
        const correct = answers[idx] === q.correctIndex;
        if (correct) correctCount += 1;
        return {
          correct,
          explanation: q.explanation,
          correctIndex: q.correctIndex,
        };
      });
      quizScore =
        questions.length > 0
          ? Math.round((correctCount / questions.length) * 100)
          : 100;
      passed = quizScore >= 60;

      // Persist quiz attempt log in PostgreSQL
      await db.insert(quizAttempts).values({
        userId: session.id,
        lessonId: lesson.id,
        programmeId: lesson.programmeId,
        score: quizScore,
        passed,
        answersJson: answers,
      });
    }

    if (passed && enrolment) {
      const [existing] = await db
        .select()
        .from(lessonProgress)
        .where(
          and(
            eq(lessonProgress.userId, session.id),
            eq(lessonProgress.lessonId, lesson.id)
          )
        )
        .limit(1);

      if (existing) {
        const bestScore =
          quizScore !== null
            ? Math.max(existing.quizScore ?? 0, quizScore)
            : existing.quizScore;
        await db
          .update(lessonProgress)
          .set({
            completed: true,
            quizScore: bestScore,
            completedAt: new Date(),
          })
          .where(eq(lessonProgress.id, existing.id));
      } else {
        await db.insert(lessonProgress).values({
          userId: session.id,
          lessonId: lesson.id,
          programmeId: lesson.programmeId,
          completed: true,
          quizScore,
        });
      }
    }

    const attempts =
      lesson.lessonType === "quiz"
        ? await db
            .select()
            .from(quizAttempts)
            .where(
              and(
                eq(quizAttempts.userId, session.id),
                eq(quizAttempts.lessonId, lesson.id)
              )
            )
            .orderBy(desc(quizAttempts.attemptedAt))
            .limit(10)
        : [];

    const summary = enrolment
      ? await recalculateProgrammeProgress(session.id, lesson.programmeId)
      : { progressPercent: 0, certificateCode: null };

    return NextResponse.json({
      completed: passed,
      quizScore,
      quizResults,
      attempts,
      progressPercent: summary.progressPercent,
      certificateCode: summary.certificateCode,
    });
  } catch (err) {
    console.error("POST /api/lms/progress error:", err);
    return NextResponse.json({ error: "Failed to save progress" }, { status: 500 });
  }
}
