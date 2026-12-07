"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ArrowRight } from "lucide-react";

export function VerifySearchForm() {
  const router = useRouter();
  const [code, setCode] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) return;
    router.push(`/verify/${encodeURIComponent(cleaned)}`);
  };

  return (
    <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-3 sm:flex-row">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-[#64748B]" />
        <input
          type="text"
          required
          placeholder="e.g. AIEA-2026-FND-8492"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] py-3 pl-11 pr-4 text-sm font-semibold uppercase tracking-wide text-[#090D16] focus:border-[#2457C5] focus:bg-white focus:outline-none"
        />
      </div>
      <button
        type="submit"
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2457C5] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
      >
        <span>Verify ID</span>
        <ArrowRight className="h-4 w-4" />
      </button>
    </form>
  );
}
