"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Globe,
  Layers,
  ShieldCheck,
  Users,
  Video,
  Building2,
} from "lucide-react";
import { useSite } from "./SiteProvider";
import { ProgrammeCard, ProgrammeCardItem } from "./ProgrammeCard";

interface FacultyItem {
  id: number;
  slug: string;
  name: string;
  shortName: string;
  deanName: string;
  deanTitle: string;
  description: string;
  imageUrl: string;
}

export function HomeClient({
  featuredProgrammes,
  faculties,
  site = {},
}: {
  featuredProgrammes: ProgrammeCardItem[];
  faculties: FacultyItem[];
  site?: Record<string, string>;
}) {
  const { t } = useSite();
  // Every string on the page is administrator-editable; fall back to translations when unset.
  const s = (key: string, fallback: string) => {
    const value = site[key];
    return value && value.trim().length > 0 ? value : fallback;
  };

  return (
    <div className="bg-[#F4F6F9]">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-[#F4F6F9] px-3.5 py-1.5 text-xs font-bold tracking-[0.14em] text-[#2457C5]">
              <span>{s("home.heroBadge", `AIEA · ${t.tagline}`)}</span>
            </div>

            <h1 className="font-heading text-4xl font-extrabold tracking-tight text-[#090D16] sm:text-5xl lg:text-[3.25rem] lg:leading-[1.08]">
              {s("home.heroHeadline", t.heroHeadline)}
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[#64748B] sm:text-lg">
              {s("home.heroSubhead", t.heroSubhead)}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/programmes"
                className="inline-flex items-center gap-2 rounded-xl bg-[#2457C5] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1D4ED8]"
              >
                <span>{t.exploreProgrammes}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/admissions"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-[#111827] transition hover:border-[#111827] hover:bg-[#F4F6F9]"
              >
                <span>{t.applyAdmissions}</span>
              </Link>
              <Link
                href="/programmes/ai-foundations-free"
                className="inline-flex items-center gap-1.5 px-2 py-2 text-sm font-semibold text-[#2457C5] hover:underline"
              >
                <span>{t.startFreeCourse}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-slate-200 pt-6">
              <div>
                <p className="font-heading text-2xl font-extrabold tabular-nums text-[#090D16]">
                  {s("home.stat1Value", "4")}
                </p>
                <p className="text-xs text-[#64748B]">
                  {s("home.stat1Label", "Specialist Faculties")}
                </p>
              </div>
              <div>
                <p className="font-heading text-2xl font-extrabold tabular-nums text-[#090D16]">
                  {s("home.stat2Value", "100%")}
                </p>
                <p className="text-xs text-[#64748B]">
                  {s("home.stat2Label", "Online Global Access")}
                </p>
              </div>
              <div>
                <p className="font-heading text-2xl font-extrabold tabular-nums text-[#090D16]">
                  {s("home.stat3Value", "Free + Pro")}
                </p>
                <p className="text-xs text-[#64748B]">
                  {s("home.stat3Label", "Open &amp; Cohort Tracks")}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-slate-100 shadow-2xl">
              <img
                src="/images/hero-academy.jpg"
                alt="African AI professionals collaborating in a modern sunlit workspace"
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="border-t border-slate-200/80 bg-white/95 px-5 py-4 backdrop-blur">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Globe className="h-4 w-4 text-[#2457C5]" />
                    <span className="text-xs font-semibold text-[#111827]">
                      Online-First · Africa &amp; Global Cohorts
                    </span>
                  </div>
                  <Link
                    href="/verify/AIEA-2026-FND-8492"
                    className="text-xs font-semibold text-[#2457C5] hover:underline"
                  >
                    Sample Verified Credential →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Academic Pillars */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-7">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF3FD] text-[#2457C5]">
              <Video className="h-5 w-5" />
            </div>
            <h3 className="font-heading text-lg font-bold text-[#090D16]">
              {s("home.pillar1Title", t.pillar1Title)}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
              {s("home.pillar1Body", t.pillar1Body)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-7">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF3FD] text-[#2457C5]">
              <Users className="h-5 w-5" />
            </div>
            <h3 className="font-heading text-lg font-bold text-[#090D16]">
              {s("home.pillar2Title", t.pillar2Title)}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
              {s("home.pillar2Body", t.pillar2Body)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-7">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF3FD] text-[#2457C5]">
              <Award className="h-5 w-5" />
            </div>
            <h3 className="font-heading text-lg font-bold text-[#090D16]">
              {s("home.pillar3Title", t.pillar3Title)}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
              {s("home.pillar3Body", t.pillar3Body)}
            </p>
          </div>
        </div>
      </section>

      {/* Featured Programmes */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#2457C5]">
              Curriculum Catalogue
            </p>
            <h2 className="font-heading mt-1 text-3xl font-extrabold text-[#090D16]">
              {s("home.featuredTitle", t.featuredTitle)}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#64748B]">
              {s("home.featuredSubtitle", t.featuredSubtitle)}
            </p>
          </div>
          <Link
            href="/programmes"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#111827] hover:border-[#2457C5] hover:text-[#2457C5]"
          >
            <span>{t.viewAllProgrammes}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {featuredProgrammes.map((prog) => (
            <ProgrammeCard key={prog.id} programme={prog} />
          ))}
        </div>
      </section>

      {/* Academic Faculties */}
      <section className="border-y border-slate-200 bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#2457C5]">
                Academic Architecture
              </p>
              <h2 className="font-heading mt-1 text-3xl font-extrabold text-[#090D16]">
                {t.facultiesTitle}
              </h2>
            </div>
            <Link
              href="/faculties"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2457C5] hover:underline"
            >
              <span>{t.exploreFaculties}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {faculties.map((fac) => (
              <Link
                key={fac.id}
                href={`/programmes?faculty=${fac.slug}`}
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-[#F4F6F9] transition hover:border-[#2457C5]/60 hover:bg-white hover:shadow-lg"
              >
                <div className="aspect-[16/10] overflow-hidden bg-slate-200">
                  <img
                    src={fac.imageUrl}
                    alt={fac.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-5">
                  <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#2457C5]">
                    <Layers className="h-3.5 w-3.5" />
                    <span>Faculty</span>
                  </div>
                  <h3 className="font-heading text-base font-bold text-[#090D16] group-hover:text-[#2457C5]">
                    {fac.shortName}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#64748B]">
                    {fac.description}
                  </p>
                  <p className="mt-3 text-[11px] font-semibold text-[#111827]">
                    Dean: {fac.deanName}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Authentic Educator & Student Learning Environment */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="grid grid-cols-2 gap-4 lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md">
              <img
                src="/images/instructor-mentor.jpg"
                alt="AIEA Faculty Lecturer leading a live online seminar"
                className="aspect-[3/4] w-full object-cover"
              />
            </div>
            <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md">
              <img
                src="/images/student-learning.jpg"
                alt="AIEA Postgraduate Learner studying online"
                className="aspect-[3/4] w-full object-cover"
              />
            </div>
          </div>

          <div className="space-y-6 lg:col-span-6">
            <p className="text-xs font-bold uppercase tracking-widest text-[#2457C5]">
              Built for Real Mastery
            </p>
            <h2 className="font-heading text-3xl font-extrabold text-[#090D16] sm:text-4xl">
              {s("home.lmsHeadline", t.lmsBannerHeadline)}
            </h2>
            <p className="text-sm leading-relaxed text-[#64748B] sm:text-base">
              {s("home.lmsBody", t.lmsBannerBody)}
            </p>

            <ul className="space-y-3 text-sm text-[#111827]">
              {[
                "Centralised learner dashboard tracking completion across modules & quizzes",
                "Private programme-specific communities unlocked immediately upon application",
                "In-platform support & messaging routed securely to AIEA academic staff",
                "Transparent public certificate verification for employers worldwide",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2457C5]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-[#111827] px-5 py-3 text-xs font-semibold text-white hover:bg-[#2457C5]"
              >
                <BookOpen className="h-4 w-4" />
                <span>Access Learning Portal</span>
              </Link>
              <Link
                href="/verify"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-xs font-semibold text-[#111827] hover:border-[#2457C5]"
              >
                <ShieldCheck className="h-4 w-4 text-[#2457C5]" />
                <span>Verify an AIEA Certificate</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Enterprise & Partnerships Banner */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl bg-[#111827] text-white shadow-2xl">
          <div className="grid items-center lg:grid-cols-12">
            <div className="space-y-5 p-8 sm:p-12 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-blue-200">
                <Building2 className="h-3.5 w-3.5" />
                <span>Enterprise &amp; Academic Alliances</span>
              </div>
              <h2 className="font-heading text-3xl font-extrabold sm:text-4xl">
                {s("home.enterpriseHeadline", t.enterpriseHeadline)}
              </h2>
              <p className="max-w-xl text-sm leading-relaxed text-slate-300">
                {s("home.enterpriseBody", t.enterpriseBody)}
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/corporate-training"
                  className="rounded-xl bg-[#2457C5] px-5 py-3 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  Explore Corporate Training
                </Link>
                <Link
                  href="/partnerships"
                  className="rounded-xl border border-white/25 px-5 py-3 text-xs font-semibold text-white hover:bg-white/10"
                >
                  Propose a Partnership
                </Link>
              </div>
            </div>
            <div className="h-full lg:col-span-5">
              <img
                src="/images/corporate-training.jpg"
                alt="Corporate AI training workshop with African executives"
                className="h-full min-h-[280px] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
