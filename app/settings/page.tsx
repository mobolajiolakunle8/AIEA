"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, UserCog, KeyRound, Ticket, Building2 } from "lucide-react";
import { useSite } from "@/components/SiteProvider";

interface ProfileForm {
  name: string;
  country: string;
  title: string;
  bio: string;
}

export default function SettingsPage() {
  const router = useRouter();
  const { refreshUser, t } = useSite();

  const [loaded, setLoaded] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [profile, setProfile] = useState<ProfileForm>({ name: "", country: "", title: "", bio: "" });
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [profileNotice, setProfileNotice] = useState("");
  const [passwordNotice, setPasswordNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!data.user) {
          router.replace("/login?redirect=/settings");
          return;
        }
        setEmail(data.user.email);
        setRole(data.user.role);
        setProfile({
          name: data.user.name || "",
          country: data.user.country || "",
          title: data.user.title || "",
          bio: data.user.bio || "",
        });
        setLoaded(true);
      })
      .catch(() => setError("Unable to load your account."));
  }, [router]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setProfileNotice("");
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      if (!res.ok) throw new Error();
      await refreshUser();
      setProfileNotice("Profile saved.");
    } catch {
      setError("Your profile could not be saved.");
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError("The new passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    setPasswordNotice("");
    try {
      const res = await fetch("/api/auth/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Password could not be changed.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordNotice(data.message || "Password updated.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm focus:border-[#2457C5] focus:bg-white focus:outline-none";

  if (!loaded) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-[#64748B]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#2457C5]" />
        Loading your account…
      </div>
    );
  }

  return (
    <div className="bg-[#F4F6F9] pb-20">
      <section className="border-b border-slate-200 bg-white py-10">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#2457C5]">{t.portal.profileSettings}</p>
          <h1 className="font-heading mt-1 text-3xl font-extrabold text-[#090D16]">{profile.name}</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {email} · <span className="capitalize">{role}</span>
          </p>
          <div className="mt-5 flex flex-wrap gap-2 text-xs">
            <Link href="/dashboard" className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-semibold text-[#111827] hover:bg-[#F4F6F9]">
              <Ticket className="mr-1 inline h-3.5 w-3.5 text-[#2457C5]" />
              {t.portal.redeemVoucher}
            </Link>
            <Link href="/sponsor" className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-semibold text-[#111827] hover:bg-[#F4F6F9]">
              <Building2 className="mr-1 inline h-3.5 w-3.5 text-[#2457C5]" />
              {t.portal.sponsorPortal}
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-10 grid max-w-5xl gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 lg:col-span-12">{error}</div>
        )}

        <form onSubmit={saveProfile} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-7 lg:col-span-7">
          <div className="flex items-center gap-2 text-sm font-bold text-[#090D16]">
            <UserCog className="h-4 w-4 text-[#2457C5]" />
            <span>{t.portal.profileSettings}</span>
          </div>
          {profileNotice && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">{profileNotice}</p>}
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#111827]">{t.portal.fullName}</label>
            <input className={inputClass} required value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#111827]">{t.portal.country}</label>
              <input className={inputClass} value={profile.country} onChange={(e) => setProfile({ ...profile, country: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#111827]">{t.portal.currentRole}</label>
              <input className={inputClass} value={profile.title} onChange={(e) => setProfile({ ...profile, title: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#111827]">{t.portal.bio}</label>
            <textarea rows={4} className={inputClass} value={profile.bio} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} />
          </div>
          <button type="submit" disabled={busy} className="rounded-xl bg-[#2457C5] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60">
            {t.portal.saveChanges}
          </button>
        </form>

        <form onSubmit={changePassword} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-7 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-bold text-[#090D16]">
            <KeyRound className="h-4 w-4 text-[#2457C5]" />
            <span>{t.portal.changePassword}</span>
          </div>
          {passwordNotice && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">{passwordNotice}</p>}
          <input type="password" required autoComplete="current-password" placeholder={t.portal.currentPassword} className={inputClass} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
          <input type="password" required minLength={8} autoComplete="new-password" placeholder={t.portal.newPassword} className={inputClass} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          <input type="password" required minLength={8} autoComplete="new-password" placeholder={t.portal.confirmPassword} className={inputClass} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
          <button type="submit" disabled={busy} className="rounded-xl bg-[#111827] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2457C5] disabled:opacity-60">
            {t.portal.changePassword}
          </button>
          <p className="text-[11px] text-[#64748B]">
            <Link href="/forgot-password" className="font-semibold text-[#2457C5] hover:underline">Forgot your current password?</Link>
          </p>
        </form>
      </section>
    </div>
  );
}
