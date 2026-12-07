"use client";

import React, { useState } from "react";
import Link from "next/link";
import { KeyRound, Loader2 } from "lucide-react";

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<"request" | "confirm" | "done">("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [sandboxCode, setSandboxCode] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const requestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send", email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send a reset code.");
        return;
      }
      setNotice(data.message);
      setSandboxCode(data.sandboxOtpCode || null);
      setStep("confirm");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const confirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "confirm", email, code, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to reset your password.");
        return;
      }
      setStep("done");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm focus:border-[#2457C5] focus:bg-white focus:outline-none";

  return (
    <div className="bg-[#F4F6F9] py-16">
      <div className="mx-auto max-w-md px-4 sm:px-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2457C5]">
            <KeyRound className="h-3.5 w-3.5" />
            <span>Account Recovery</span>
          </div>
          <h1 className="font-heading mt-2 text-2xl font-extrabold text-[#090D16]">
            {step === "done" ? "Password reset complete" : "Reset your password"}
          </h1>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {error}
            </div>
          )}

          {step === "request" && (
            <form onSubmit={requestCode} className="mt-6 space-y-4">
              <p className="text-xs text-[#64748B]">
                Enter the email address on your AIEA account. We will send a 6-digit reset code.
              </p>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className={inputClass}
              />
              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2457C5] py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Send Reset Code</span>
              </button>
            </form>
          )}

          {step === "confirm" && (
            <form onSubmit={confirmReset} className="mt-6 space-y-4">
              <p className="text-xs text-[#64748B]">{notice}</p>
              {sandboxCode && (
                <p className="rounded-lg bg-[#EEF3FD] px-3 py-2 text-[11px] text-[#2457C5]">
                  Sandbox Outbox Preview Code: <strong className="font-mono">{sandboxCode}</strong>
                </p>
              )}
              <input
                type="text"
                required
                maxLength={6}
                inputMode="numeric"
                placeholder="6-digit code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className={`${inputClass} font-mono tracking-widest`}
              />
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="New password (min. 8 characters)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={inputClass}
              />
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={inputClass}
              />
              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2457C5] py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Set New Password</span>
              </button>
            </form>
          )}

          {step === "done" && (
            <div className="mt-6 space-y-4">
              <p className="text-sm text-[#64748B]">
                Your password has been updated and all other sessions were signed out.
              </p>
              <Link
                href="/login"
                className="block w-full rounded-xl bg-[#111827] py-3 text-center text-sm font-semibold text-white hover:bg-[#2457C5]"
              >
                Continue to Sign In
              </Link>
            </div>
          )}

          <p className="mt-6 border-t border-slate-100 pt-5 text-center text-xs text-[#64748B]">
            Remembered it?{" "}
            <Link href="/login" className="font-semibold text-[#2457C5] hover:underline">
              Back to sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
