import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/db";
import {
  programmes,
  users,
  modules,
  lessons,
  liveSessions,
  enrollments,
  lessonProgress,
  certificates,
  assignmentSubmissions,
  quizAttempts,
  liveAttendance,
  QuizQuestion,
} from "@/db/schema";
import { and, asc, desc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { CoursePlayerClient } from "@/components/CoursePlayerClient";
import { Lock } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function LearnProgrammePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ view?: string }>;
}) {
  await ensureSeeded();
  const { slug } = await params;
  const query = await searchParams;
  const session = await getSessionUser();

  if (!session) {
    redirect(`/login?redirect=/learn/${slug}`);
  }

  const [progRow] = await db
    .select({
      programme: programmes,
      instructorName: users.name,
    })
    .from(programmes)
    .leftJoin(users, eq(programmes.instructorId, users.id))
    .where(eq(programmes.slug, slug))
    .limit(1);

  if (!progRow) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-heading text-2xl font-bold">Programme Not Found</h1>
        <Link href="/programmes" className="mt-4 inline-block text-sm text-[#2457C5]">
          Return to Programmes
        </Link>
      </div>
    );
  }

  const [enrolment] = await db
    .select()
    .from(enrollments)
    .where(
      and(
        eq(enrollments.userId, session.id),
        eq(enrollments.programmeId, progRow.programme.id)
      )
    )
    .limit(1);

  const canAccess =
    Boolean(enrolment) || session.role === "admin" || session.role === "instructor";

  if (!canAccess) {
    return (
      <div className="bg-[#F4F6F9] py-20">
        <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF3FD] text-[#2457C5]">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="font-heading mt-4 text-2xl font-extrabold text-[#090D16]">
            Enrolment Required
          </h1>
          <p className="mt-2 text-sm text-[#64748B]">
            Please complete enrolment for{" "}
            <strong className="text-[#090D16]">{progRow.programme.title}</strong> to
            unlock course modules, quizzes, and certificates.
          </p>
          <Link
            href={`/programmes/${slug}`}
            className="mt-6 inline-block rounded-xl bg-[#2457C5] px-6 py-3 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
          >
            Go to Programme Enrolment
          </Link>
        </div>
      </div>
    );
  }

  const [
    progModules,
    progLessons,
    progLive,
    progProgress,
    [cert],
    mySubs,
    myAttempts,
    myAttendance,
  ] = await Promise.all([
    db
      .select()
      .from(modules)
      .where(eq(modules.programmeId, progRow.programme.id))
      .orderBy(asc(modules.sortOrder)),
    db
      .select()
      .from(lessons)
      .where(eq(lessons.programmeId, progRow.programme.id))
      .orderBy(asc(lessons.sortOrder)),
    db
      .select()
      .from(liveSessions)
      .where(eq(liveSessions.programmeId, progRow.programme.id)),
    db
      .select()
      .from(lessonProgress)
      .where(
        and(
          eq(lessonProgress.userId, session.id),
          eq(lessonProgress.programmeId, progRow.programme.id),
          eq(lessonProgress.completed, true)
        )
      ),
    db
      .select()
      .from(certificates)
      .where(
        and(
          eq(certificates.userId, session.id),
          eq(certificates.programmeId, progRow.programme.id)
        )
      )
      .limit(1),
    db
      .select()
      .from(assignmentSubmissions)
      .where(
        and(
          eq(assignmentSubmissions.userId, session.id),
          eq(assignmentSubmissions.programmeId, progRow.programme.id)
        )
      )
      .orderBy(desc(assignmentSubmissions.submittedAt)),
    db
      .select()
      .from(quizAttempts)
      .where(
        and(
          eq(quizAttempts.userId, session.id),
          eq(quizAttempts.programmeId, progRow.programme.id)
        )
      )
      .orderBy(desc(quizAttempts.attemptedAt)),
    db
      .select({ sessionId: liveAttendance.sessionId })
      .from(liveAttendance)
      .where(
        and(
          eq(liveAttendance.userId, session.id),
          eq(liveAttendance.programmeId, progRow.programme.id)
        )
      ),
  ]);

  return (
    <CoursePlayerClient
      programme={{
        id: progRow.programme.id,
        slug: progRow.programme.slug,
        code: progRow.programme.code,
        title: progRow.programme.title,
        instructorName: progRow.instructorName || "AIEA Faculty",
        imageUrl: progRow.programme.imageUrl,
      }}
      modules={progModules.map((m) => ({
        ...m,
        lessons: progLessons
          .filter((l) => l.moduleId === m.id)
          .map((l) => ({
            id: l.id,
            moduleId: l.moduleId,
            title: l.title,
            lessonType: l.lessonType,
            durationMinutes: l.durationMinutes,
            videoUrl: l.videoUrl,
            content: l.content,
            transcript: l.transcript,
            quizData: l.quizData as QuizQuestion[] | null,
            assignmentPrompt: l.assignmentPrompt,
            downloadableTitle: l.downloadableTitle,
          })),
      }))}
      liveSessions={progLive}
      initialCompletedLessonIds={progProgress.map((p) => p.lessonId)}
      initialProgressPercent={enrolment?.progressPercent ?? 0}
      initialCertificateCode={cert?.verificationCode || null}
      initialSubmissions={mySubs.map((s) => ({
        ...s,
        submittedAt: s.submittedAt.toISOString(),
      }))}
      initialQuizAttempts={myAttempts.map((a) => ({
        id: a.id,
        lessonId: a.lessonId,
        score: a.score,
        passed: a.passed,
        attemptedAt: a.attemptedAt.toISOString(),
      }))}
      initialAttendedSessionIds={myAttendance.map((a) => a.sessionId)}
      initialView={query.view}
    />
  );
}
