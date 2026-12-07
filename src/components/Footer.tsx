"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck, Globe, MessageSquare } from "lucide-react";
import { useSite } from "./SiteProvider";

export function Footer({ site = {} }: { site?: Record<string, string> }) {
  const { t } = useSite();
  const s = (key: string, fallback: string) => {
    const value = site[key];
    return value && value.trim().length > 0 ? value : fallback;
  };

  return (
    <footer className="no-print border-t border-slate-800 bg-[#090D16] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2457C5] text-white">
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M12 3L4 20h3.5l1.8-4h5.4l1.8 4H20L12 3z" />
                </svg>
              </div>
              <div>
                <p className="font-heading text-base font-extrabold text-white">AIEA</p>
                <p className="text-[10px] font-semibold tracking-[0.18em] text-slate-400">
                  {t.tagline}
                </p>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-slate-400">
              {s("footer.tagline", t.footerTagline)}
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-[#111827] px-3 py-1.5 text-xs text-slate-300">
              <Globe className="h-3.5 w-3.5 text-[#2457C5]" />
              <span>Global Online-First Institution</span>
            </div>
          </div>

          <div>
            <h3 className="font-heading mb-4 text-xs font-bold uppercase tracking-widest text-slate-400">
              Academics &amp; Learning
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/programmes" className="hover:text-white transition">
                  {t.navProgrammes}
                </Link>
              </li>
              <li>
                <Link href="/faculties" className="hover:text-white transition">
                  {t.navFaculties}
                </Link>
              </li>
              <li>
                <Link href="/admissions" className="hover:text-white transition">
                  {t.navAdmissions}
                </Link>
              </li>
              <li>
                <Link href="/communities" className="hover:text-white transition">
                  {t.navCommunities}
                </Link>
              </li>
              <li>
                <Link href="/resources" className="hover:text-white transition">
                  {t.navResources}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-heading mb-4 text-xs font-bold uppercase tracking-widest text-slate-400">
              {t.navInstitution}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/about" className="hover:text-white transition">
                  {t.navAbout}
                </Link>
              </li>
              <li>
                <Link href="/corporate-training" className="hover:text-white transition">
                  {t.navCorporate}
                </Link>
              </li>
              <li>
                <Link href="/partnerships" className="hover:text-white transition">
                  {t.navPartnerships}
                </Link>
              </li>
              <li>
                <Link href="/verify" className="hover:text-white transition">
                  {t.navVerify}
                </Link>
              </li>
              <li>
                <Link href="/tutors" className="hover:text-white transition">
                  {t.navTutors}
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-white transition">
                  {t.navFaq}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="font-heading text-xs font-bold uppercase tracking-widest text-slate-400">
              Centralised Support &amp; Trust
            </h3>
            <p className="text-xs leading-relaxed text-slate-400">
              All learner enquiries, applications, corporate proposals, and technical assistance
              are handled securely within the AIEA platform for full privacy and auditability.
            </p>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-xl bg-[#2457C5] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>{t.navContact}</span>
            </Link>
            <div className="rounded-xl border border-slate-800 bg-[#111827] p-3 text-[11px] leading-relaxed text-slate-400">
              <div className="mb-1 flex items-center gap-1.5 font-semibold text-slate-200">
                <ShieldCheck className="h-3.5 w-3.5 text-[#2457C5]" />
                <span>Credential Transparency</span>
              </div>
              {s("footer.disclosure", t.footerDisclosure)}
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-slate-800/80 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} Artificial Intelligence Excellence Academy (AIEA). All
            rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/login" className="hover:text-slate-300">
              {t.signIn}
            </Link>
            <Link href="/verify" className="hover:text-slate-300">
              {t.navVerify}
            </Link>
            <Link href="/contact" className="hover:text-slate-300">
              {t.navContact}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
