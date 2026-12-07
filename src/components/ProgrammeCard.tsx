"use client";

import React from "react";
import Link from "next/link";
import { Clock, ArrowRight, Sparkles, Video, BookOpen } from "lucide-react";
import { useSite } from "./SiteProvider";
import { localizeProgramme } from "@/lib/i18n";

export interface ProgrammeCardItem {
  id: number;
  slug: string;
  code: string;
  title: string;
  subtitle: string;
  level: string;
  deliveryMode: string;
  durationWeeks: number;
  weeklyHours: string;
  priceUsd: number;
  isFree: boolean;
  nextCohortDate: string;
  imageUrl: string;
  faculty?: {
    shortName: string;
    slug: string;
  };
  instructor?: {
    name: string;
    title: string | null;
  } | null;
}

export function ProgrammeCard({ programme }: { programme: ProgrammeCardItem }) {
  const { formatPrice, lang, t } = useSite();
  const localized = localizeProgramme(programme, lang);

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-200 hover:-translate-y-0.5 hover:border-[#2457C5]/50 hover:shadow-xl">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        <img
          src={programme.imageUrl}
          alt={localized.title}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-[#111827]/90 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
            {programme.code}
          </span>
          {programme.isFree ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#2457C5] px-2.5 py-1 text-[11px] font-semibold text-white">
              <Sparkles className="h-3 w-3" />
              {t.freeBadge}
            </span>
          ) : (
            <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#111827] shadow-xs">
              {programme.level}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-6">
        {programme.faculty && (
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#2457C5]">
            {programme.faculty.shortName}
          </p>
        )}
        <h3 className="font-heading text-lg font-bold leading-snug text-[#090D16] group-hover:text-[#2457C5] transition">
          <Link href={`/programmes/${programme.slug}`}>{localized.title}</Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#64748B]">
          {localized.subtitle}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-2 border-y border-slate-100 py-3 text-xs text-[#64748B]">
          <div className="flex items-center gap-1.5">
            {programme.deliveryMode === "Self-Paced" ? (
              <BookOpen className="h-3.5 w-3.5 text-[#2457C5]" />
            ) : (
              <Video className="h-3.5 w-3.5 text-[#2457C5]" />
            )}
            <span className="font-medium text-[#111827]">
              {programme.deliveryMode === "Self-Paced"
                ? t.selfPaced
                : programme.deliveryMode === "Instructor-Led"
                ? t.instructorLed
                : programme.deliveryMode}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-[#2457C5]" />
            <span className="tabular-nums font-medium text-[#111827]">
              {programme.durationWeeks} {t.weeksLabel}
            </span>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-[#64748B]">{t.tuitionLabel}</p>
            <p className="font-heading text-base font-extrabold tabular-nums text-[#090D16]">
              {programme.isFree
                ? t.freeBadge
                : formatPrice(programme.priceUsd, programme.isFree)}
            </p>
          </div>
          <Link
            href={`/programmes/${programme.slug}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#111827] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#2457C5]"
          >
            <span>{t.exploreLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
