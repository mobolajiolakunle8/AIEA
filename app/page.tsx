import React from "react";
import { db } from "@/db";
import { faculties, programmes, users } from "@/db/schema";
import { asc, eq, and } from "drizzle-orm";
import { ensureSeeded } from "@/lib/seed";
import { getSiteContentMap } from "@/lib/site-content";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await ensureSeeded();

  const [featuredRows, allFaculties] = await Promise.all([
    db
      .select({
        programme: programmes,
        faculty: {
          shortName: faculties.shortName,
          slug: faculties.slug,
        },
        instructor: {
          name: users.name,
          title: users.title,
        },
      })
      .from(programmes)
      .innerJoin(faculties, eq(programmes.facultyId, faculties.id))
      .leftJoin(users, eq(programmes.instructorId, users.id))
      .where(and(eq(programmes.published, true), eq(programmes.featured, true)))
      .orderBy(asc(programmes.id)),
    db.select().from(faculties).orderBy(asc(faculties.sortOrder)),
  ]);

  const featuredProgrammes = featuredRows.map((r) => ({
    ...r.programme,
    faculty: r.faculty,
    instructor: r.instructor,
  }));

  const site = await getSiteContentMap();

  return (
    <HomeClient
      featuredProgrammes={featuredProgrammes}
      faculties={allFaculties}
      site={site}
    />
  );
}
