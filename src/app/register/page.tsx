"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, UserPlus, MailCheck, ShieldCheck } from "lucide-react";
import { useSite } from "@/components/SiteProvider";

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser } = useSite();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [country, setCountry] = useState("Nigeria");
  const [title, setTitle] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState(""); // honeypot

  // Email verification OTP state
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [sandboxHint, setSandboxHint] = useState<string | null>(null);
  const [verificationToken, setVerificationToken] = useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSendOtp = async () => {
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address first.");
      return;
    }
    setSendingOtp(true);
    setError("");
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, purpose: "register", action: "send" }),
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
          email,
          code: otpCode,
          purpose: "register",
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
    if (!verificationToken) {
      setError("Please verify your email address with the 6-digit code first.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          country,
          title,
          verificationToken,
          websiteUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to register.");
      } else {
        await refreshUser();
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setError("Network error creating account.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#F4F6F9] py-14">
      <div className="mx-auto max-w-md px-4 sm:px-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2457C5]">
            <UserPlus className="h-3.5 w-3.5" />
            <span>Global Student Registration</span>
          </div>
          <h1 className="font-heading mt-2 text-2xl font-extrabold text-[#090D16]">
            Create Your AIEA Learning Account
          </h1>
          <p className="mt-1.5 text-xs text-[#64748B]">
            Verify your email ownership to enrol in open AI courses, apply for cohorts,
            and earn verifiable PDF certificates.
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {/* Hidden Honeypot Trap */}
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              className="hidden"
              aria-hidden="true"
            />

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#111827]">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm focus:border-[#2457C5] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#111827]">
                Email Address
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  required
                  disabled={Boolean(verificationToken)}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setVerificationToken(null);
                    setOtpSent(false);
                  }}
                  placeholder="you@domain.com"
                  className="flex-1 rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm focus:border-[#2457C5] focus:bg-white focus:outline-none disabled:opacity-70"
                />
                {!verificationToken && (
                  <button
                    type="button"
                    disabled={sendingOtp}
                    onClick={handleSendOtp}
                    className="shrink-0 rounded-xl bg-[#111827] px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-[#2457C5] disabled:opacity-50"
                  >
                    {sendingOtp ? "Sending..." : otpSent ? "Resend Code" : "Send Code"}
                  </button>
                )}
              </div>

              {verificationToken ? (
                <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <MailCheck className="h-4 w-4" />
                  <span>Email Ownership Verified</span>
                </div>
              ) : otpSent ? (
                <div className="mt-3 space-y-2 rounded-2xl border border-blue-200 bg-[#EEF3FD] p-3.5">
                  <p className="text-[11px] font-semibold text-[#111827]">
                    Enter 6-Digit Email Verification Code
                  </p>
                  {sandboxHint && (
                    <p className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] text-[#2457C5]">
                      Sandbox Outbox Preview Code:{" "}
                      <strong className="font-mono">{sandboxHint}</strong>
                    </p>
                  )}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="6-digit code"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-mono tracking-widest"
                    />
                    <button
                      type="button"
                      disabled={verifyingOtp}
                      onClick={handleVerifyOtp}
                      className="rounded-xl bg-[#2457C5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                    >
                      {verifyingOtp ? "..." : "Verify"}
                    </button>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111827]">
                  Country
                </label>
                <input
                  type="text"
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm focus:border-[#2457C5] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111827]">
                  Current Role
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Engineer"
                  className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm focus:border-[#2457C5] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#111827]">
                Password (min. 6 characters)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a secure password"
                className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm focus:border-[#2457C5] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5 text-[11px] text-[#64748B]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#2457C5]" />
              <span>Protected by email verification &amp; rate limiting</span>
            </div>

            <button
              type="submit"
              disabled={loading || !verificationToken}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2457C5] py-3 text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Create Verified Account</span>
            </button>
          </form>

          <p className="mt-6 border-t border-slate-100 pt-5 text-center text-xs text-[#64748B]">
            Already registered?{" "}
            <Link href="/login" className="font-semibold text-[#2457C5] hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
