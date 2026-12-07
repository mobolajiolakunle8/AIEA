"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Ticket, Loader2, CheckCircle2 } from "lucide-react";
import { useSite } from "./SiteProvider";

export function VoucherRedeem() {
  const { t } = useSite();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<{ programmeSlug: string; programmeTitle: string; alreadyEnrolled: boolean } | null>(null);

  const redeem = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/vouchers/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "This voucher could not be redeemed.");
      else {
        setSuccess(data);
        setCode("");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#2457C5]/25 bg-[#EEF3FD] p-5">
      <div className="flex items-center gap-2 text-sm font-bold text-[#090D16]">
        <Ticket className="h-4 w-4 text-[#2457C5]" />
        <span>{t.portal.voucherHeading}</span>
      </div>
      <p className="mt-1 text-xs text-[#64748B]">{t.portal.voucherHint}</p>

      {success ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-3 text-xs">
          <span className="flex items-center gap-2 font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4" />
            {success.alreadyEnrolled ? "You are already enrolled in" : "Enrolled in"} {success.programmeTitle}
          </span>
          <Link href={`/learn/${success.programmeSlug}`} className="rounded-lg bg-[#111827] px-3 py-1.5 font-semibold text-white">
            Open course
          </Link>
        </div>
      ) : (
        <form onSubmit={redeem} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="AIEA-ORG-…"
            className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm tracking-wide focus:border-[#2457C5] focus:outline-none"
          />
          <button type="submit" disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2457C5] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50">
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {t.portal.redeemButton}
          </button>
        </form>
      )}
      {error && <p className="mt-2 text-xs font-semibold text-red-700">{error}</p>}
    </div>
  );
}
