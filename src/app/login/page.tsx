"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Lock, ShieldCheck } from "lucide-react";
import { useSite } from "@/components/SiteProvider";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const { refreshUser } = useSite();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid credentials.");
        return;
      }
      await refreshUser();
      const safeRedirect =
        redirectParam && redirectParam.startsWith("/") && !redirectParam.startsWith("//")
          ? redirectParam
          : null;
      if (safeRedirect) {
        router.push(safeRedirect);
      } else if (data.user.role === "admin") {
        router.push("/admin");
      } else if (data.user.role === "instructor") {
        router.push("/instructor");
      } else {
        router.push("/dashboard");
      }
      router.refresh();
    } catch {
      setError("Network error signing in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#F4F6F9] py-16">
      <div className="mx-auto max-w-md px-4 sm:px-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2457C5]">
            <Lock className="h-3.5 w-3.5" />
            <span>AIEA Portal Sign In</span>
          </div>
          <h1 className="font-heading mt-2 text-2xl font-extrabold text-[#090D16]">
            Access Your Learning &amp; Operations Portal
          </h1>
          <p className="mt-1.5 text-xs text-[#64748B]">
            Sign in with your student, instructor, or administrator account.
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="mb-1 block text-xs font-semibold text-[#111827]">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm focus:border-[#2457C5] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-1 block text-xs font-semibold text-[#111827]">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm focus:border-[#2457C5] focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2457C5] py-3 text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Sign In</span>
            </button>

            <div className="text-right">
              <Link href="/forgot-password" className="text-xs font-semibold text-[#2457C5] hover:underline">
                Forgot password?
              </Link>
            </div>
          </form>

          <div className="mt-5 flex items-center gap-1.5 text-[11px] text-[#64748B]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#2457C5]" />
            <span>Protected by secure sessions and sign-in rate limiting.</span>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5 text-xs text-[#64748B]">
            <span>
              New to AIEA?{" "}
              <Link href="/register" className="font-semibold text-[#2457C5] hover:underline">
                Create an account
              </Link>
            </span>
            <Link href="/contact" className="font-semibold text-[#2457C5] hover:underline">
              Need help?
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center text-sm text-[#64748B]">
          Loading portal sign-in...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
