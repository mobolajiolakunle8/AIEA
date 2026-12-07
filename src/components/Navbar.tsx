"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  ChevronDown,
  Globe,
  Menu,
  X,
  LogOut,
  GraduationCap,
  ShieldCheck,
  BookOpen,
  Users,
} from "lucide-react";
import { useSite } from "./SiteProvider";
import { CURRENCIES, LANGUAGES, SupportedCurrency, SupportedLang } from "@/lib/i18n";

export function Navbar() {
  const pathname = usePathname();
  const {
    user,
    notifications,
    lang,
    currency,
    setLang,
    setCurrency,
    t,
    markNotificationsRead,
    logout,
  } = useSite();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const primaryLinks = [
    { label: t.navProgrammes, href: "/programmes" },
    { label: t.navFaculties, href: "/faculties" },
    { label: t.navAdmissions, href: "/admissions" },
    { label: t.navAbout, href: "/about" },
    { label: t.navCorporate, href: "/corporate-training" },
    { label: t.navResources, href: "/resources" },
  ];

  const secondaryLinks = [
    { label: t.navPartnerships, href: "/partnerships" },
    { label: t.navTutors, href: "/tutors" },
    { label: t.navVerify, href: "/verify" },
    { label: t.navContact, href: "/contact" },
    { label: t.navFaq, href: "/faq" },
    { label: t.navCommunities, href: "/communities" },
  ];

  const portalHref =
    user?.role === "admin"
      ? "/admin"
      : user?.role === "instructor"
      ? "/instructor"
      : "/dashboard";

  const portalLabel =
    user?.role === "admin"
      ? "Admin Portal"
      : user?.role === "instructor"
      ? "Instructor Portal"
      : t.studentPortal;

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Emblem */}
        <Link href="/" className="flex items-center gap-3 shrink-0 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#111827] text-white shadow-sm transition group-hover:bg-[#2457C5]">
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3L4 20h3.5l1.8-4h5.4l1.8 4H20L12 3z" />
              <path d="M10.2 13L12 8.8 13.8 13h-3.6z" />
            </svg>
          </div>
          <div className="leading-tight">
            <span className="font-heading block text-base font-extrabold tracking-tight text-[#090D16]">
              AIEA
            </span>
            <span className="hidden sm:block text-[9px] font-semibold tracking-[0.16em] text-[#64748B]">
              {t.tagline}
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1">
          {primaryLinks.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-[#EEF3FD] text-[#2457C5]"
                    : "text-[#111827] hover:bg-slate-100 hover:text-[#2457C5]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          {/* Institution Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              onBlur={() => setTimeout(() => setMoreOpen(false), 180)}
              className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-[#111827] transition hover:bg-slate-100"
            >
              <span>{t.navInstitution}</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#64748B]" />
            </button>
            {moreOpen && (
              <div className="absolute left-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                {secondaryLinks.map((s) => (
                  <Link
                    key={s.href}
                    href={s.href}
                    onClick={() => setMoreOpen(false)}
                    className="block rounded-xl px-3 py-2 text-sm font-medium text-[#111827] hover:bg-[#F4F6F9] hover:text-[#2457C5]"
                  >
                    {s.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {/* Currency & Language Switchers */}
          <div className="hidden md:flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F4F6F9] px-2 py-1 text-xs font-medium text-[#111827]">
            <Globe className="h-3.5 w-3.5 text-[#64748B]" />
            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => setLang(e.target.value as SupportedLang)}
              className="bg-transparent pr-1 text-xs font-semibold text-[#111827] focus:outline-none cursor-pointer"
            >
              {Object.entries(LANGUAGES).map(([code, meta]) => (
                <option key={code} value={code}>
                  {meta.native}
                </option>
              ))}
            </select>
            <span className="text-slate-300">|</span>
            <select
              aria-label="Currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as SupportedCurrency)}
              className="bg-transparent text-xs font-semibold text-[#111827] focus:outline-none cursor-pointer"
            >
              {Object.keys(CURRENCIES).map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </div>

          {user ? (
            <div className="flex items-center gap-2">
              {/* Notification Bell */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((v) => !v);
                    if (!notifOpen && unreadCount > 0) markNotificationsRead();
                  }}
                  aria-label="Notifications"
                  className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#111827] hover:bg-[#F4F6F9]"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#2457C5] text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl">
                    <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="font-heading text-xs font-bold uppercase tracking-wider text-[#64748B]">
                        Portal Notifications
                      </span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs text-[#64748B] hover:text-[#111827]"
                      >
                        Close
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-[#64748B]">
                        No notifications yet.
                      </p>
                    ) : (
                      <div className="max-h-72 space-y-2 overflow-y-auto">
                        {notifications.map((n) => (
                          <Link
                            key={n.id}
                            href={n.linkUrl || "/dashboard"}
                            onClick={() => setNotifOpen(false)}
                            className="block rounded-xl border border-slate-100 bg-[#F4F6F9]/60 p-2.5 transition hover:border-[#2457C5]/40 hover:bg-[#EEF3FD]"
                          >
                            <p className="text-xs font-semibold text-[#090D16]">{n.title}</p>
                            <p className="mt-0.5 text-[11px] text-[#64748B] line-clamp-2">
                              {n.body}
                            </p>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <Link
                href="/communities"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F4F6F9]"
              >
                <Users className="h-3.5 w-3.5 text-[#2457C5]" />
                <span>{t.navCommunities}</span>
              </Link>

              <Link
                href={portalHref}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2457C5] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#1D4ED8]"
              >
                {user.role === "admin" ? (
                  <ShieldCheck className="h-3.5 w-3.5" />
                ) : user.role === "instructor" ? (
                  <BookOpen className="h-3.5 w-3.5" />
                ) : (
                  <GraduationCap className="h-3.5 w-3.5" />
                )}
                <span>{portalLabel}</span>
              </Link>
              <Link
                href="/settings"
                className="hidden lg:inline-flex items-center rounded-xl px-3 py-2 text-xs font-semibold text-[#111827] hover:bg-slate-100"
              >
                {t.portal.account}
              </Link>

              <button
                type="button"
                onClick={logout}
                title="Sign out"
                className="hidden sm:flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-[#64748B] hover:bg-slate-100 hover:text-[#090D16]"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="rounded-xl px-3 py-2 text-xs font-semibold text-[#111827] hover:bg-slate-100"
              >
                {t.signIn}
              </Link>
              <Link
                href="/admissions"
                className="rounded-xl bg-[#111827] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#2457C5]"
              >
                {t.applyNow}
              </Link>
            </div>
          )}

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <div className="mb-3 flex items-center justify-between gap-2 rounded-xl bg-[#F4F6F9] p-2.5 text-xs">
            <select
              aria-label="Mobile Language"
              value={lang}
              onChange={(e) => setLang(e.target.value as SupportedLang)}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-semibold"
            >
              {Object.entries(LANGUAGES).map(([code, meta]) => (
                <option key={code} value={code}>
                  {meta.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Mobile Currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as SupportedCurrency)}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-semibold"
            >
              {Object.entries(CURRENCIES).map(([code, meta]) => (
                <option key={code} value={code}>
                  {meta.label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {[...primaryLinks, ...secondaryLinks].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2 text-sm font-medium text-[#111827] hover:bg-[#F4F6F9]"
              >
                {link.label}
              </Link>
            ))}
          </div>
          {user && (
            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
              <span className="text-xs text-[#64748B]">
                Signed in as <strong className="text-[#090D16]">{user.name}</strong>
              </span>
              <button
                type="button"
                onClick={logout}
                className="text-xs font-semibold text-red-600"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
