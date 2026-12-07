import React from "react";
import { redirect } from "next/navigation";
import { db } from "@/db";
import {
  programmes,
  modules,
  lessons,
  enrollments,
  assignmentSubmissions,
  liveSessions,
  liveAttendance,
  quizAttempts,
  users,
} from "@/db/schema";
import { asc, desc, eq, inArray, count } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { InstructorPortalClient } from "@/components/InstructorPortalClient";

export const dynamic = "force-dynamic";

export default async function InstructorPage() {
  await ensureSeeded();
  const session = await getSessionUser();

  if (!session) {
    redirect("/login?redirect=/instructor");
  }
  if (session.role !== "instructor" && session.role !== "admin") {
    redirect("/dashboard");
  }

  const assignedProgs = await db
    .select()
    .from(programmes)
    .where(
      session.role === "admin" ? undefined : eq(programmes.instructorId, session.id)
    );

  const progIds = assignedProgs.map((p) => p.id);

  const [
    allMods,
    allLessonsList,
    allEnrolCounts,
    submissions,
    liveList,
    attendanceRows,
    quizLogs,
  ] = progIds.length > 0
    ? await Promise.all([
        db
          .select()
          .from(modules)
          .where(inArray(modules.programmeId, progIds))
          .orderBy(asc(modules.sortOrder)),
        db
          .select()
          .from(lessons)
          .where(inArray(lessons.programmeId, progIds))
          .orderBy(asc(lessons.sortOrder)),
        db
          .select({
            programmeId: enrollments.programmeId,
            value: count(),
          })
          .from(enrollments)
          .where(inArray(enrollments.programmeId, progIds))
          .groupBy(enrollments.programmeId),
        db
          .select({
            sub: assignmentSubmissions,
            studentName: users.name,
            studentEmail: users.email,
            lessonTitle: lessons.title,
            programmeTitle: programmes.title,
          })
          .from(assignmentSubmissions)
          .innerJoin(users, eq(assignmentSubmissions.userId, users.id))
          .innerJoin(lessons, eq(assignmentSubmissions.lessonId, lessons.id))
          .innerJoin(programmes, eq(assignmentSubmissions.programmeId, programmes.id))
          .where(inArray(assignmentSubmissions.programmeId, progIds))
          .orderBy(desc(assignmentSubmissions.submittedAt)),
        db
          .select({
            ls: liveSessions,
            programmeTitle: programmes.title,
          })
          .from(liveSessions)
          .innerJoin(programmes, eq(liveSessions.programmeId, programmes.id))
          .where(inArray(liveSessions.programmeId, progIds)),
        db
          .select({
            id: liveAttendance.id,
            sessionId: liveAttendance.sessionId,
            studentName: users.name,
            studentEmail: users.email,
            joinedAt: liveAttendance.joinedAt,
          })
          .from(liveAttendance)
          .innerJoin(users, eq(liveAttendance.userId, users.id))
          .where(inArray(liveAttendance.programmeId, progIds))
          .orderBy(desc(liveAttendance.joinedAt)),
        db
          .select({
            id: quizAttempts.id,
            lessonTitle: lessons.title,
            programmeTitle: programmes.title,
            studentName: users.name,
            score: quizAttempts.score,
            passed: quizAttempts.passed,
            attemptedAt: quizAttempts.attemptedAt,
          })
          .from(quizAttempts)
          .innerJoin(users, eq(quizAttempts.userId, users.id))
          .innerJoin(lessons, eq(quizAttempts.lessonId, lessons.id))
          .innerJoin(programmes, eq(quizAttempts.programmeId, programmes.id))
          .where(inArray(quizAttempts.programmeId, progIds))
          .orderBy(desc(quizAttempts.attemptedAt))
          .limit(30),
      ])
    : [[], [], [], [], [], [], []];

  const enrolCountMap = new Map<number, number>();
  allEnrolCounts.forEach((r) => enrolCountMap.set(r.programmeId, Number(r.value)));

  return (
    <InstructorPortalClient
      instructorName={session.name}
      instructorTitle={session.title}
      programmes={assignedProgs.map((p) => {
        const pLessons = allLessonsList.filter((l) => l.programmeId === p.id);
        return {
          id: p.id,
          slug: p.slug,
          code: p.code,
          title: p.title,
          deliveryMode: p.deliveryMode,
          modules: allMods
            .filter((m) => m.programmeId === p.id)
            .map((m) => ({
              id: m.id,
              title: m.title,
              lessons: pLessons
                .filter((l) => l.moduleId === m.id)
                .map((l) => ({
                  id: l.id,
                  title: l.title,
                  lessonType: l.lessonType,
                  durationMinutes: l.durationMinutes,
                  content: l.content,
                  sortOrder: l.sortOrder,
                  quizData: l.quizData,
                  muxPlaybackId: l.muxPlaybackId,
                })),
            })),
          lessonCount: pLessons.length,
          enrolmentCount: enrolCountMap.get(p.id) || 0,
        };
      })}
      initialSubmissions={submissions.map((s) => ({
        id: s.sub.id,
        studentName: s.studentName,
        studentEmail: s.studentEmail,
        programmeId: s.sub.programmeId,
        programmeTitle: s.programmeTitle,
        lessonTitle: s.lessonTitle,
        submissionText: s.sub.submissionText,
        artifactUrl: s.sub.artifactUrl,
        status: s.sub.status,
        score: s.sub.score,
        feedback: s.sub.feedback,
        submittedAt: s.sub.submittedAt.toISOString(),
      }))}
      initialLiveSessions={liveList.map((l) => ({
        id: l.ls.id,
        programmeId: l.ls.programmeId,
        programmeTitle: l.programmeTitle,
        title: l.ls.title,
        scheduledAt: l.ls.scheduledAt,
        durationMinutes: l.ls.durationMinutes,
        meetingRoomCode: l.ls.meetingRoomCode,
        status: l.ls.status,
        attendees: attendanceRows
          .filter((a) => a.sessionId === l.ls.id)
          .map((a) => ({
            name: a.studentName,
            email: a.studentEmail,
            joinedAt: a.joinedAt.toISOString(),
          })),
      }))}
      quizLogs={quizLogs.map((q) => ({
        ...q,
        attemptedAt: q.attemptedAt.toISOString(),
      }))}
    />
  );
}
