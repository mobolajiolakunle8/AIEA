import React from "react";
import Link from "next/link";
import { db } from "@/db";
import { faculties, programmes } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { ensureSeeded } from "@/lib/seed";
import { ArrowRight, Layers, UserCheck } from "lucide-react";
import { getSiteContentMap } from "@/lib/site-content";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Faculties",
  description:
    "Explore AIEA's four specialized academic faculties covering Applied Machine Learning, Executive AI Strategy, Data Systems & MLOps, and Responsible AI Governance.",
};

export default async function FacultiesPage() {
  await ensureSeeded();
  const site = await getSiteContentMap();

  const [allFaculties, allProgrammes] = await Promise.all([
    db.select().from(faculties).orderBy(asc(faculties.sortOrder)),
    db.select().from(programmes).where(eq(programmes.published, true)),
  ]);

  return (
    <div className="bg-[#F4F6F9] pb-20">
      <section className="border-b border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#2457C5]">
            Academic Faculties
          </p>
          <h1 className="font-heading mt-2 text-4xl font-extrabold text-[#090D16] sm:text-5xl">{site["faculties.heroHeading"] || "Four Schools. One Standard of Excellence."}</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#64748B]">{site["faculties.heroBody"] || "Each AIEA faculty is led by experienced practitioners and educators bridging fundamental theory, production software engineering, strategic leadership, and ethical governance."}</p>
        </div>
      </section>

      <section className="mx-auto mt-12 max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
        {allFaculties.map((fac) => {
          const facProgs = allProgrammes.filter((p) => p.facultyId === fac.id);
          return (
            <div
              key={fac.id}
              className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs"
            >
              <div className="grid lg:grid-cols-12">
                <div className="lg:col-span-5 bg-slate-100">
                  <img
                    src={fac.imageUrl}
                    alt={fac.name}
                    className="h-full min-h-[260px] w-full object-cover"
                  />
                </div>
                <div className="flex flex-col justify-between p-8 lg:col-span-7">
                  <div>
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF3FD] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#2457C5]">
                      <Layers className="h-3.5 w-3.5" />
                      <span>{fac.shortName}</span>
                    </div>
                    <h2 className="font-heading mt-3 text-2xl font-extrabold text-[#090D16]">
                      {fac.name}
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-[#64748B]">
                      {fac.description}
                    </p>

                    <div className="mt-5 rounded-2xl border border-slate-100 bg-[#F4F6F9] p-4">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                        Faculty Mission
                      </p>
                      <p className="mt-1 text-sm font-medium text-[#111827]">
                        {fac.mission}
                      </p>
                      <div className="mt-3 flex items-center gap-2 text-xs text-[#64748B]">
                        <UserCheck className="h-4 w-4 text-[#2457C5]" />
                        <span>
                          Led by <strong className="text-[#090D16]">{fac.deanName}</strong> ·{" "}
                          {fac.deanTitle}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 border-t border-slate-100 pt-5">
                    <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#64748B]">
                      Programmes Offered ({facProgs.length})
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {facProgs.map((p) => (
                        <Link
                          key={p.id}
                          href={`/programmes/${p.slug}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2 text-xs font-semibold text-[#111827] transition hover:border-[#2457C5] hover:bg-[#EEF3FD] hover:text-[#2457C5]"
                        >
                          <span>
                            {p.code}: {p.title}
                          </span>
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
