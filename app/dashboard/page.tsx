import React from "react";
import { redirect } from "next/navigation";
import { db } from "@/db";
import {
  enrollments,
  programmes,
  liveSessions,
  assignmentSubmissions,
  lessons,
  certificates,
  communities,
  communityMemberships,
  supportMessages,
  payments,
} from "@/db/schema";
import { desc, eq, inArray } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { StudentDashboardClient } from "@/components/StudentDashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await ensureSeeded();
  const session = await getSessionUser();
  if (!session) {
    redirect("/login?redirect=/dashboard");
  }

  const params = await searchParams;

  const myEnrolments = await db
    .select({
      id: enrollments.id,
      programmeId: enrollments.programmeId,
      status: enrollments.status,
      progressPercent: enrollments.progressPercent,
      programme: {
        id: programmes.id,
        slug: programmes.slug,
        code: programmes.code,
        title: programmes.title,
        deliveryMode: programmes.deliveryMode,
        durationWeeks: programmes.durationWeeks,
        imageUrl: programmes.imageUrl,
      },
    })
    .from(enrollments)
    .innerJoin(programmes, eq(enrollments.programmeId, programmes.id))
    .where(eq(enrollments.userId, session.id));

  const enrolledProgIds = myEnrolments.map((e) => e.programmeId);

  const [
    myLiveSessions,
    myAssignments,
    myCertificates,
    myCommunities,
    myMessages,
    myPayments,
  ] = await Promise.all([
    enrolledProgIds.length > 0
      ? db
          .select({
            id: liveSessions.id,
            title: liveSessions.title,
            description: liveSessions.description,
            scheduledAt: liveSessions.scheduledAt,
            durationMinutes: liveSessions.durationMinutes,
            meetingRoomCode: liveSessions.meetingRoomCode,
            status: liveSessions.status,
            programmeTitle: programmes.title,
            programmeSlug: programmes.slug,
          })
          .from(liveSessions)
          .innerJoin(programmes, eq(liveSessions.programmeId, programmes.id))
          .where(inArray(liveSessions.programmeId, enrolledProgIds))
      : Promise.resolve([]),
    db
      .select({
        id: assignmentSubmissions.id,
        lessonTitle: lessons.title,
        programmeTitle: programmes.title,
        programmeSlug: programmes.slug,
        status: assignmentSubmissions.status,
        score: assignmentSubmissions.score,
        feedback: assignmentSubmissions.feedback,
        submittedAt: assignmentSubmissions.submittedAt,
      })
      .from(assignmentSubmissions)
      .innerJoin(lessons, eq(assignmentSubmissions.lessonId, lessons.id))
      .innerJoin(programmes, eq(assignmentSubmissions.programmeId, programmes.id))
      .where(eq(assignmentSubmissions.userId, session.id))
      .orderBy(desc(assignmentSubmissions.submittedAt)),
    db
      .select()
      .from(certificates)
      .where(eq(certificates.userId, session.id))
      .orderBy(desc(certificates.issuedAt)),
    db
      .select({
        id: communities.id,
        slug: communities.slug,
        name: communities.name,
        memberRole: communityMemberships.memberRole,
      })
      .from(communityMemberships)
      .innerJoin(communities, eq(communityMemberships.communityId, communities.id))
      .where(eq(communityMemberships.userId, session.id)),
    db
      .select()
      .from(supportMessages)
      .where(eq(supportMessages.userId, session.id))
      .orderBy(desc(supportMessages.createdAt)),
    db
      .select({
        id: payments.id,
        transactionRef: payments.transactionRef,
        amountUsd: payments.amountUsd,
        currency: payments.currency,
        paymentMethod: payments.paymentMethod,
        status: payments.status,
        paidAt: payments.paidAt,
        programmeTitle: programmes.title,
      })
      .from(payments)
      .innerJoin(programmes, eq(payments.programmeId, programmes.id))
      .where(eq(payments.userId, session.id))
      .orderBy(desc(payments.paidAt)),
  ]);

  return (
    <StudentDashboardClient
      studentName={session.name}
      studentTitle={session.title}
      enrolments={myEnrolments}
      liveSessions={myLiveSessions}
      assignments={myAssignments.map((a) => ({
        ...a,
        submittedAt: a.submittedAt.toISOString(),
      }))}
      certificates={myCertificates.map((c) => ({
        id: c.id,
        verificationCode: c.verificationCode,
        programmeTitle: c.programmeTitle,
        distinction: c.distinction,
        issuedAt: c.issuedAt.toISOString(),
      }))}
      communities={myCommunities}
      messages={myMessages.map((m) => ({
        id: m.id,
        ticketCode: m.ticketCode,
        source: m.source,
        subject: m.subject,
        message: m.message,
        status: m.status,
        adminReply: m.adminReply,
        createdAt: m.createdAt.toISOString(),
      }))}
      payments={myPayments.map((p) => ({
        ...p,
        paidAt: p.paidAt.toISOString(),
      }))}
      initialTab={params.tab || "courses"}
    />
  );
}
