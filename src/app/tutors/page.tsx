import React from "react";
import Link from "next/link";
import { db } from "@/db";
import { tutors, programmes, faculties } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { ensureSeeded } from "@/lib/seed";
import { getSiteContentMap } from "@/lib/site-content";
import { GraduationCap, Award, MapPin, ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Tutors & Faculty",
  description:
    "Meet the AIEA teaching faculty: every course tutor, their academic titles, professional qualifications and the programmes they lead.",
};

export default async function TutorsPage() {
  await ensureSeeded();

  const [rows, allProgrammes, site] = await Promise.all([
    db.select().from(tutors).where(eq(tutors.isActive, true)).orderBy(asc(tutors.sortOrder), asc(tutors.id)),
    db
      .select({
        id: programmes.id,
        code: programmes.code,
        title: programmes.title,
        slug: programmes.slug,
        tutorId: programmes.tutorId,
        facultyShortName: faculties.shortName,
      })
      .from(programmes)
      .innerJoin(faculties, eq(programmes.facultyId, faculties.id))
      .where(eq(programmes.published, true)),
    getSiteContentMap(),
  ]);

  const unassigned = allProgrammes.filter((p) => !p.tutorId);

  return (
    <div className="bg-[#F4F6F9] pb-20">
      <section className="border-b border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#EEF3FD] px-3 py-1 text-xs font-bold text-[#2457C5]">
            <GraduationCap className="h-3.5 w-3.5" />
            <span>Teaching Faculty</span>
          </div>
          <h1 className="font-heading mt-3 text-4xl font-extrabold text-[#090D16]">
            AIEA Tutors &amp; Academic Faculty
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-[#64748B]">
            Every AIEA programme is led by a named tutor whose academic titles and professional qualifications are
            published in full. Tutors are appointed by the Academic Administration and are accountable for curriculum
            quality, live teaching, assignment grading and cohort support.
          </p>
          <div className="mt-6 flex flex-wrap gap-3 text-xs">
            <span className="rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2 font-semibold text-[#111827]">
              {rows.length} tutors
            </span>
            <span className="rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2 font-semibold text-[#111827]">
              {allProgrammes.length} programmes with named tutors
            </span>
            <Link
              href="/programmes"
              className="rounded-xl bg-[#111827] px-4 py-2 font-semibold text-white hover:bg-[#2457C5]"
            >
              Browse all courses →
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-12 max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
        {rows.map((t) => {
          const taught = allProgrammes.filter((p) => p.tutorId === t.id);
          const quals = (t.qualifications || []) as string[];
          return (
            <div
              key={t.id}
              className="grid overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs lg:grid-cols-12"
            >
              <div className="flex flex-col gap-4 border-b border-slate-100 p-7 lg:col-span-4 lg:border-b-0 lg:border-r">
                {t.avatarUrl && (
                  <img
                    src={t.avatarUrl}
                    alt={t.name}
                    className="h-20 w-20 rounded-2xl border border-slate-200 object-cover"
                  />
                )}
                <div>
                  <h2 className="font-heading text-xl font-extrabold text-[#090D16]">{t.name}</h2>
                  <p className="mt-1 text-xs font-semibold text-[#2457C5]">{t.title}</p>
                  {t.country && (
                    <p className="mt-1.5 flex items-center gap-1 text-[11px] text-[#64748B]">
                      <MapPin className="h-3 w-3" />
                      {t.country}
                    </p>
                  )}
                </div>
                {t.bio && <p className="text-xs leading-relaxed text-[#64748B]">{t.bio}</p>}
              </div>

              <div className="p-7 lg:col-span-8">
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                  <Award className="h-3.5 w-3.5 text-[#2457C5]" />
                  <span>Qualifications</span>
                </div>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {quals.map((q) => (
                    <li
                      key={q}
                      className="flex items-start gap-2 rounded-2xl border border-slate-100 bg-[#F4F6F9] p-3 text-xs leading-relaxed text-[#111827]"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2457C5]" />
                      <span>{q}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-5 border-t border-slate-100 pt-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                    Programmes taught ({taught.length})
                  </p>
                  {taught.length === 0 ? (
                    <p className="mt-2 text-xs text-[#64748B]">
                      This tutor has not been assigned to a programme yet.
                    </p>
                  ) : (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {taught.map((p) => (
                        <Link
                          key={p.id}
                          href={`/programmes/${p.slug}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] transition hover:border-[#2457C5] hover:bg-[#EEF3FD] hover:text-[#2457C5]"
                        >
                          <span>
                            {p.code}: {p.title}
                          </span>
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {unassigned.length > 0 && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-semibold text-amber-900">
            {unassigned.length} published programme(s) do not yet have an assigned tutor. Administrators can assign one
            from the Admin Portal → Tutors &amp; Faculty.
          </div>
        )}
      </section>
    </div>
  );
}
