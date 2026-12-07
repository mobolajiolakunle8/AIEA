"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Users,
  ArrowRight,
  Loader2,
  ShieldCheck,
  Sparkles,
  MailCheck,
} from "lucide-react";
import { useSite } from "./SiteProvider";

interface ProgOption {
  id: number;
  slug: string;
  code: string;
  title: string;
  deliveryMode: string;
  priceUsd: number;
  isFree: boolean;
  nextCohortDate: string;
}

export function AdmissionsClient({
  programmes,
  initialSlug = "",
}: {
  programmes: ProgOption[];
  initialSlug?: string;
}) {
  const { user, formatPrice, refreshUser } = useSite();
  const initialProg =
    programmes.find((p) => p.slug === initialSlug) || programmes[0];

  const [programmeId, setProgrammeId] = useState<number>(initialProg?.id || 0);
  const [applicantName, setApplicantName] = useState("");
  const [applicantEmail, setApplicantEmail] = useState("");
  const [password, setPassword] = useState("");
  const [country, setCountry] = useState("Nigeria");
  const [currentRole, setCurrentRole] = useState("");
  const [preferredMode, setPreferredMode] = useState(
    initialProg?.deliveryMode || "Instructor-Led"
  );
  const [motivation, setMotivation] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState(""); // honeypot
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [sandboxHint, setSandboxHint] = useState<string | null>(null);
  const [verificationToken, setVerificationToken] = useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successData, setSuccessData] = useState<{
    referenceCode: string;
    communitySlug: string;
    communityName: string;
    signedIn: boolean;
    needsSignInToViewCommunity: boolean;
  } | null>(null);

  useEffect(() => {
    if (user) {
      setApplicantName((p) => p || user.name);
      setApplicantEmail((p) => p || user.email);
      setCountry((p) => (p === "Nigeria" && user.country ? user.country : p));
      setCurrentRole((p) => p || user.title || "");
    }
  }, [user]);

  const selectedProg = programmes.find((p) => p.id === programmeId);

  const handleSendOtp = async () => {
    if (!applicantEmail.trim() || !applicantEmail.includes("@")) {
      setError("Please enter a valid email address first.");
      return;
    }
    setSendingOtp(true);
    setError("");
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: applicantEmail,
          purpose: "admissions",
          action: "send",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send verification code.");
      } else {
        setOtpSent(true);
        setSandboxHint(data.sandboxOtpCode || null);
      }
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpCode.trim()) return;
    setVerifyingOtp(true);
    setError("");
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: applicantEmail,
          code: otpCode,
          purpose: "admissions",
          action: "verify",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid verification code.");
      } else {
        setVerificationToken(data.verificationToken);
      }
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user && !verificationToken) {
      setError("Please verify your email address with the 6-digit code before submitting.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          programmeId,
          applicantName,
          applicantEmail,
          password,
          country,
          currentRole,
          preferredMode,
          motivation,
          verificationToken,
          websiteUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to submit application.");
      } else {
        setSuccessData({
          referenceCode: data.application.referenceCode,
          communitySlug: data.communitySlug,
          communityName: data.communityName,
          signedIn: data.signedIn,
          needsSignInToViewCommunity: data.needsSignInToViewCommunity,
        });
        await refreshUser();
      }
    } catch {
      setError("Network error submitting your application.");
    } finally {
      setSubmitting(false);
    }
  };

  if (successData) {
    return (
      <div className="rounded-3xl border border-emerald-200 bg-white p-8 shadow-sm sm:p-10">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#2457C5]">
          Application Admitted · Community Unlocked
        </p>
        <h2 className="font-heading mt-1 text-2xl font-extrabold text-[#090D16]">
          Welcome to AIEA — Reference {successData.referenceCode}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#64748B]">
          Your admissions application for{" "}
          <strong className="text-[#090D16]">{selectedProg?.title}</strong> has been
          processed and routed to the AIEA Admissions Office. You have been{" "}
          <strong className="text-[#090D16]">
            automatically added to the dedicated cohort community
          </strong>{" "}
          ({successData.communityName}).
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          {successData.needsSignInToViewCommunity ? (
            <Link
              href={`/login?redirect=/communities/${successData.communitySlug}`}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2457C5] px-5 py-3 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <Users className="h-4 w-4" />
              <span>Sign In to Enter Course Community</span>
            </Link>
          ) : (
            <Link
              href={`/communities/${successData.communitySlug}`}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2457C5] px-5 py-3 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <Users className="h-4 w-4" />
              <span>Enter Course Community Now</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
          {selectedProg && (
            <Link
              href={`/programmes/${selectedProg.slug}`}
              className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-xs font-semibold text-[#111827] hover:bg-[#F4F6F9]"
            >
              Proceed to Enrolment &amp; Tuition
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-3xl border border-slate-200 bg-white p-7 shadow-xs sm:p-9"
    >
      <div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF3FD] px-3 py-1 text-[11px] font-bold text-[#2457C5]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Instant Course Community Onboarding</span>
        </div>
        <h2 className="font-heading mt-3 text-2xl font-extrabold text-[#090D16]">
          Programme Admissions Application
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
          Upon successful submission, you are automatically added to the selected
          programme&apos;s private student community.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      <div>
        <label className="mb-1.5 block text-xs font-semibold text-[#111827]">
          Select Programme
        </label>
        <select
          value={programmeId}
          onChange={(e) => {
            const id = Number(e.target.value);
            setProgrammeId(id);
            const found = programmes.find((p) => p.id === id);
            if (found) setPreferredMode(found.deliveryMode);
          }}
          className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-3 text-sm font-medium text-[#090D16] focus:border-[#2457C5] focus:bg-white focus:outline-none"
        >
          {programmes.map((p) => (
            <option key={p.id} value={p.id}>
              {p.code} — {p.title} ({formatPrice(p.priceUsd, p.isFree)})
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#111827]">
            Full Name
          </label>
          <input
            type="text"
            required
            value={applicantName}
            onChange={(e) => setApplicantName(e.target.value)}
            placeholder="Your full legal name"
            className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm focus:border-[#2457C5] focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#111827]">
            Email Address (Portal Login)
          </label>
          <div className="flex gap-2">
            <input
              type="email"
              required
              disabled={Boolean(user) || Boolean(verificationToken)}
              value={applicantEmail}
              onChange={(e) => {
                setApplicantEmail(e.target.value);
                setVerificationToken(null);
                setOtpSent(false);
              }}
              placeholder="you@domain.com"
              className="flex-1 rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm focus:border-[#2457C5] focus:bg-white focus:outline-none disabled:opacity-70"
            />
            {!user && !verificationToken && (
              <button
                type="button"
                disabled={sendingOtp}
                onClick={handleSendOtp}
                className="shrink-0 rounded-xl bg-[#111827] px-3 py-2 text-xs font-semibold text-white hover:bg-[#2457C5]"
              >
                {sendingOtp ? "..." : otpSent ? "Resend" : "Verify Email"}
              </button>
            )}
          </div>
          {!user && verificationToken && (
            <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-emerald-700">
              <MailCheck className="h-3.5 w-3.5" />
              <span>Email Ownership Verified</span>
            </p>
          )}
        </div>
      </div>

      {/* Hidden Honeypot */}
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        value={websiteUrl}
        onChange={(e) => setWebsiteUrl(e.target.value)}
        className="hidden"
        aria-hidden="true"
      />

      {!user && otpSent && !verificationToken && (
        <div className="space-y-2 rounded-2xl border border-blue-200 bg-[#EEF3FD] p-4">
          <p className="text-xs font-bold text-[#111827]">
            Verify Your Email to Protect Admissions &amp; Community Access
          </p>
          {sandboxHint && (
            <p className="rounded-lg bg-white px-3 py-1.5 text-xs text-[#2457C5]">
              Sandbox Outbox Preview Code:{" "}
              <strong className="font-mono">{sandboxHint}</strong>
            </p>
          )}
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={6}
              placeholder="Enter 6-digit code"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-mono tracking-widest"
            />
            <button
              type="button"
              disabled={verifyingOtp}
              onClick={handleVerifyOtp}
              className="rounded-xl bg-[#2457C5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              {verifyingOtp ? "..." : "Confirm Code"}
            </button>
          </div>
        </div>
      )}

      {!user && (
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#111827]">
            Create Portal Password (for immediate community access)
          </label>
          <input
            type="password"
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 6 characters (optional if already registered)"
            className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm focus:border-[#2457C5] focus:bg-white focus:outline-none"
          />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#111827]">
            Country / Region
          </label>
          <input
            type="text"
            required
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            placeholder="e.g. Nigeria, Kenya, UK"
            className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm focus:border-[#2457C5] focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#111827]">
            Current Role / Profession
          </label>
          <input
            type="text"
            required
            value={currentRole}
            onChange={(e) => setCurrentRole(e.target.value)}
            placeholder="e.g. Data Analyst, Director"
            className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm focus:border-[#2457C5] focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#111827]">
            Preferred Learning Mode
          </label>
          <select
            value={preferredMode}
            onChange={(e) => setPreferredMode(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm focus:border-[#2457C5] focus:bg-white focus:outline-none"
          >
            <option value="Self-Paced">Self-Paced</option>
            <option value="Instructor-Led">Instructor-Led</option>
            <option value="Hybrid">Hybrid</option>
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-[#111827]">
          Learning Goals &amp; Motivation
        </label>
        <textarea
          required
          rows={4}
          value={motivation}
          onChange={(e) => setMotivation(e.target.value)}
          placeholder="Briefly outline your background and what you aim to achieve through this AIEA programme..."
          className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm focus:border-[#2457C5] focus:bg-white focus:outline-none"
        />
      </div>

      <div className="flex items-center gap-2 text-[11px] text-[#64748B]">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[#2457C5]" />
        <span>
          Your application is tracked inside the AIEA Portal and immediately unlocks cohort
          community discussions.
        </span>
      </div>

      <button
        type="submit"
        disabled={submitting || (!user && !verificationToken)}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2457C5] py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1D4ED8] disabled:opacity-50"
      >
        {submitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <span>Submit Application &amp; Join Course Community</span>
        )}
      </button>
    </form>
  );
}
