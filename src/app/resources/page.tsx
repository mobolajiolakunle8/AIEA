import React from "react";
import Link from "next/link";
import { db } from "@/db";
import { cmsContent } from "@/db/schema";
import { eq } from "drizzle-orm";
import { ensureSeeded } from "@/lib/seed";
import { BookOpen, FileText, ArrowRight, Sparkles } from "lucide-react";
import { getSiteContentMap } from "@/lib/site-content";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Resources & Publications",
  description:
    "Open-access AIEA study guides, enterprise AI readiness playbooks, evaluation handbooks, and governance templates.",
};

export default async function ResourcesPage() {
  await ensureSeeded();
  const site = await getSiteContentMap();
  const resources = await db
    .select()
    .from(cmsContent)
    .where(eq(cmsContent.category, "resource"));

  return (
    <div className="bg-[#F4F6F9] pb-20">
      <section className="border-b border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#2457C5]">
            Open Academic Library
          </p>
          <h1 className="font-heading mt-2 text-4xl font-extrabold text-[#090D16]">{site["resources.heroHeading"] || "AIEA Research &amp; Learning Resources"}</h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#64748B]">{site["resources.heroBody"] || "Practical field guides, evaluation checklists, and institutional governance briefings authored by AIEA faculty for practitioners worldwide."}</p>
        </div>
      </section>

      <section className="mx-auto mt-12 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          {resources.map((item) => {
            const meta = (item.metadata || {}) as Record<string, string>;
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-7 shadow-xs"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#2457C5]">
                    <span>{meta.type || "Institutional Brief"}</span>
                    <span className="text-[#64748B]">{meta.readingTime || "15 min"}</span>
                  </div>
                  <h2 className="font-heading mt-3 text-xl font-extrabold text-[#090D16]">
                    {item.title}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#64748B]">
                    {item.content}
                  </p>
                </div>

                <div className="mt-6 border-t border-slate-100 pt-4">
                  <p className="text-xs font-medium text-[#111827]">
                    Faculty: {meta.faculty || "AIEA Academic Board"}
                  </p>
                  <div className="mt-3 flex items-center gap-3">
                    <Link
                      href="/programmes?tier=free"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2457C5] hover:underline"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Start Related Free Course</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-12 rounded-3xl bg-[#111827] p-8 text-white sm:p-10">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Full Study Workbooks Inside LMS</span>
              </div>
              <h3 className="font-heading text-2xl font-extrabold">
                Unlock Interactive Labs &amp; Downloadable Rubrics
              </h3>
              <p className="max-w-xl text-xs leading-relaxed text-slate-300">
                Enrol in either of our free introductory programmes (`AIEA-101` or
                `AIEA-104`) to access downloadable study planners, quizzes, and guided
                studio video lessons immediately.
              </p>
            </div>
            <Link
              href="/programmes/ai-foundations-free"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#2457C5] px-5 py-3 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <BookOpen className="h-4 w-4" />
              <span>Start Free Course Now</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
