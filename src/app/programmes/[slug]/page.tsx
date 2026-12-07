import React from "react";
import { notFound } from "next/navigation";
import { db } from "@/db";
import {
  programmes,
  faculties,
  users,
  tutors,
  modules,
  lessons,
  liveSessions,
  communities,
  enrollments,
  communityMemberships,
} from "@/db/schema";
import { and, asc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { ProgrammeDetailClient } from "@/components/ProgrammeDetailClient";

export const dynamic = "force-dynamic";

export default async function ProgrammeDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await ensureSeeded();
  const { slug } = await params;

  const [row] = await db
    .select({
      programme: programmes,
      faculty: {
        id: faculties.id,
        name: faculties.name,
        shortName: faculties.shortName,
        slug: faculties.slug,
      },
      instructor: {
        id: users.id,
        name: users.name,
        title: users.title,
        bio: users.bio,
        avatarUrl: users.avatarUrl,
      },
      tutor: {
        id: tutors.id,
        name: tutors.name,
        title: tutors.title,
        qualifications: tutors.qualifications,
        bio: tutors.bio,
        avatarUrl: tutors.avatarUrl,
        country: tutors.country,
      },
    })
    .from(programmes)
    .innerJoin(faculties, eq(programmes.facultyId, faculties.id))
    .leftJoin(users, eq(programmes.instructorId, users.id))
    .leftJoin(tutors, eq(programmes.tutorId, tutors.id))
    .where(eq(programmes.slug, slug))
    .limit(1);

  if (!row) notFound();

  const [progModules, progLessons, progLiveSessions, [community], session] =
    await Promise.all([
      db
        .select()
        .from(modules)
        .where(eq(modules.programmeId, row.programme.id))
        .orderBy(asc(modules.sortOrder)),
      db
        .select({
          id: lessons.id,
          moduleId: lessons.moduleId,
          title: lessons.title,
          lessonType: lessons.lessonType,
          durationMinutes: lessons.durationMinutes,
        })
        .from(lessons)
        .where(eq(lessons.programmeId, row.programme.id))
        .orderBy(asc(lessons.sortOrder)),
      db
        .select()
        .from(liveSessions)
        .where(eq(liveSessions.programmeId, row.programme.id)),
      db
        .select({
          id: communities.id,
          slug: communities.slug,
          name: communities.name,
        })
        .from(communities)
        .where(eq(communities.programmeId, row.programme.id))
        .limit(1),
      getSessionUser(),
    ]);

  let isEnrolled = false;
  let isCommunityMember = false;

  if (session) {
    const [enrol] = await db
      .select({ id: enrollments.id })
      .from(enrollments)
      .where(
        and(
          eq(enrollments.userId, session.id),
          eq(enrollments.programmeId, row.programme.id)
        )
      )
      .limit(1);
    isEnrolled = Boolean(enrol);

    if (community) {
      const [member] = await db
        .select({ id: communityMemberships.id })
        .from(communityMemberships)
        .where(
          and(
            eq(communityMemberships.communityId, community.id),
            eq(communityMemberships.userId, session.id)
          )
        )
        .limit(1);
      isCommunityMember =
        Boolean(member) || session.role === "admin" || session.role === "instructor";
    }
  }

  return (
    <ProgrammeDetailClient
      programme={{
        ...row.programme,
        outcomes: row.programme.outcomes as string[],
        syllabusSummary: row.programme.syllabusSummary as {
          week: string;
          title: string;
          topics: string[];
        }[],
        faculty: row.faculty,
        instructor: row.instructor,
        tutor: row.tutor?.id
          ? {
              id: row.tutor.id,
              name: row.tutor.name,
              title: row.tutor.title,
              qualifications: (row.tutor.qualifications || []) as string[],
              bio: row.tutor.bio,
              avatarUrl: row.tutor.avatarUrl,
              country: row.tutor.country,
            }
          : null,
        modules: progModules.map((m) => ({
          ...m,
          lessons: progLessons.filter((l) => l.moduleId === m.id),
        })),
        liveSessions: progLiveSessions,
        community: community || null,
      }}
      initialEnrolled={isEnrolled}
      initialCommunityMember={isCommunityMember}
    />
  );
}
