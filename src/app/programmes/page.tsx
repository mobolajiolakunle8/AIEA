import React from "react";
import { db } from "@/db";
import { faculties, programmes, users } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { ensureSeeded } from "@/lib/seed";
import { ProgrammesCatalogClient } from "@/components/ProgrammesCatalogClient";
import { getSiteContentMap } from "@/lib/site-content";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Programmes",
  description:
    "Browse AIEA's free introductory courses, applied diplomas, MLOps tracks, and executive AI strategy programmes.",
};

export default async function ProgrammesPage({
  searchParams,
}: {
  searchParams: Promise<{ faculty?: string; tier?: string }>;
}) {
  await ensureSeeded();
  const site = await getSiteContentMap();
  const params = await searchParams;

  const [rows, allFaculties] = await Promise.all([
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
      .where(eq(programmes.published, true))
      .orderBy(asc(programmes.id)),
    db
      .select({ slug: faculties.slug, shortName: faculties.shortName })
      .from(faculties)
      .orderBy(asc(faculties.sortOrder)),
  ]);

  const list = rows.map((r) => ({
    ...r.programme,
    faculty: r.faculty,
    instructor: r.instructor,
  }));

  return (
    <div className="bg-[#F4F6F9] pb-16">
      <section className="border-b border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#2457C5]">
            AIEA Academic Catalogue
          </p>
          <h1 className="font-heading mt-2 text-4xl font-extrabold text-[#090D16]">{site["programmes.heroHeading"] || "Programmes &amp; Open Pathways"}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#64748B] sm:text-base">{site["programmes.heroBody"] || "Filter by academic faculty, self-paced or instructor-led delivery, or start immediately with our zero-cost introductory courses."}</p>
        </div>
      </section>

      <ProgrammesCatalogClient
        initialProgrammes={list}
        faculties={allFaculties}
        initialFaculty={params.faculty || ""}
        initialTier={params.tier || ""}
      />
    </div>
  );
}
