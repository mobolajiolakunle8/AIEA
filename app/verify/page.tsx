import React from "react";
import Link from "next/link";
import { getSiteContentMap } from "@/lib/site-content";
import { VerifySearchForm } from "@/components/VerifySearchForm";
import { ShieldCheck } from "lucide-react";

export const dynamic = "force-dynamic";

const FALLBACK_HEADING = "Verify an AIEA Certificate";
const FALLBACK_BODY =
  "Enter the unique verification ID printed on an AIEA Certificate of Completion to confirm recipient identity, programme title, issue date, and status.";

export default async function VerifyIndexPage() {
  const site = await getSiteContentMap();
  const heading = site["verify.heroHeading"] || FALLBACK_HEADING;
  const body = site["verify.heroBody"] || FALLBACK_BODY;

  return (
    <div className="bg-[#F4F6F9] py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-12">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#EEF3FD] px-3 py-1 text-xs font-bold text-[#2457C5]">
            <ShieldCheck className="h-4 w-4" />
            <span>Public Credential Registry</span>
          </div>
          <h1 className="font-heading mt-4 text-3xl font-extrabold text-[#090D16] sm:text-4xl">{heading}</h1>
          <p className="mt-3 text-sm leading-relaxed text-[#64748B]">{body}</p>

          <VerifySearchForm />

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 text-xs text-[#64748B]">
            <span>Sample credential for testing:</span>
            <Link
              href="/verify/AIEA-2026-FND-8492"
              className="rounded-lg bg-[#F4F6F9] px-3 py-1.5 font-mono font-bold text-[#2457C5] hover:bg-[#EEF3FD]"
            >
              AIEA-2026-FND-8492 →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
