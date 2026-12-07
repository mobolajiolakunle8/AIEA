"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Calendar,
  BookOpen,
  Video,
  Users,
  ShieldCheck,
  Award,
  CreditCard,
  Building2,
  Loader2,
  ArrowRight,
  Lock,
} from "lucide-react";
import { useSite } from "./SiteProvider";

interface ModuleItem {
  id: number;
  title: string;
  description: string;
  lessons: {
    id: number;
    title: string;
    lessonType: string;
    durationMinutes: number;
  }[];
}

interface LiveSessionItem {
  id: number;
  title: string;
  description: string;
  scheduledAt: string;
  durationMinutes: number;
  status: string;
}

export interface ProgrammeDetailData {
  id: number;
  slug: string;
  code: string;
  title: string;
  subtitle: string;
  level: string;
  deliveryMode: string;
  durationWeeks: number;
  weeklyHours: string;
  priceUsd: number;
  isFree: boolean;
  nextCohortDate: string;
  imageUrl: string;
  overview: string;
  outcomes: string[];
  prerequisites: string;
  syllabusSummary: { week: string; title: string; topics: string[] }[];
  faculty: { id: number; name: string; shortName: string; slug: string };
  instructor: {
    id: number;
    name: string;
    title: string | null;
    bio: string | null;
    avatarUrl: string | null;
  } | null;
  tutor: {
    id: number;
    name: string;
    title: string;
    qualifications: string[];
    bio: string | null;
    avatarUrl: string | null;
    country: string | null;
  } | null;
  modules: ModuleItem[];
  liveSessions: LiveSessionItem[];
  community: { id: number; slug: string; name: string } | null;
}

export function ProgrammeDetailClient({
  programme,
  initialEnrolled,
  initialCommunityMember,
}: {
  programme: ProgrammeDetailData;
  initialEnrolled: boolean;
  initialCommunityMember: boolean;
}) {
  const router = useRouter();
  const { user, currency, formatPrice, refreshUser } = useSite();

  const [enrolled, setEnrolled] = useState(initialEnrolled);
  const [communityMember, setCommunityMember] = useState(initialCommunityMember);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"Card" | "Corporate Invoice">("Card");
  const [cardNumber, setCardNumber] = useState("4242 4242 4242 4242");
  const [cardExpiry, setCardExpiry] = useState("08/29");
  const [cardCvc, setCardCvc] = useState("482");
  const [processing, setProcessing] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [txnConfirmation, setTxnConfirmation] = useState<string | null>(null);

  const handleEnrolFree = async () => {
    if (!user) {
      router.push(`/login?redirect=/programmes/${programme.slug}`);
      return;
    }
    setProcessing(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          programmeId: programme.id,
          paymentMethod: "Free Access",
          currency,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to complete enrolment.");
      } else {
        setEnrolled(true);
        setCommunityMember(true);
        setStatusMsg("Enrolment confirmed! Your lessons and course community are unlocked.");
        await refreshUser();
      }
    } finally {
      setProcessing(false);
    }
  };

  const handlePaidCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push(`/login?redirect=/programmes/${programme.slug}`);
      return;
    }
    setProcessing(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          programmeId: programme.id,
          paymentMethod,
          currency,
          cardNumber,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Payment could not be verified.");
      } else {
        setEnrolled(true);
        setCommunityMember(true);
        setTxnConfirmation(data.payment?.transactionRef || "CONFIRMED");
        setStatusMsg(
          `Enrolment & payment confirmed (${data.payment?.transactionRef || "Confirmed"}). Welcome to ${programme.code}!`
        );
        setCheckoutOpen(false);
        await refreshUser();
      }
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="bg-[#F4F6F9] pb-20">
      {/* Header Banner */}
      <section className="border-b border-slate-200 bg-white py-12">
        <div className="mx-auto grid max-w-7xl items-start gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-5 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Link
                href={`/programmes?faculty=${programme.faculty.slug}`}
                className="font-bold uppercase tracking-wider text-[#2457C5] hover:underline"
              >
                {programme.faculty.shortName}
              </Link>
              <span className="text-slate-300">/</span>
              <span className="rounded-full bg-[#111827] px-2.5 py-0.5 font-semibold text-white">
                {programme.code}
              </span>
              <span className="rounded-full bg-[#EEF3FD] px-2.5 py-0.5 font-semibold text-[#2457C5]">
                {programme.deliveryMode}
              </span>
            </div>

            <h1 className="font-heading text-3xl font-extrabold text-[#090D16] sm:text-4xl">
              {programme.title}
            </h1>
            <p className="text-base leading-relaxed text-[#64748B]">
              {programme.subtitle}
            </p>

            <div className="grid grid-cols-2 gap-4 rounded-2xl border border-slate-200 bg-[#F4F6F9] p-4 sm:grid-cols-4">
              <div>
                <p className="text-[11px] font-medium text-[#64748B]">Duration</p>
                <p className="font-heading mt-0.5 text-sm font-bold tabular-nums text-[#090D16]">
                  {programme.durationWeeks} Weeks
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#64748B]">Effort</p>
                <p className="font-heading mt-0.5 text-sm font-bold text-[#090D16]">
                  {programme.weeklyHours}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#64748B]">Credential</p>
                <p className="font-heading mt-0.5 text-sm font-bold text-[#090D16]">
                  {programme.level}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#64748B]">Next Intake</p>
                <p className="font-heading mt-0.5 text-sm font-bold text-[#090D16]">
                  {programme.nextCohortDate}
                </p>
              </div>
            </div>
          </div>

          {/* Enrolment & Tuition Card */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
              <img
                src={programme.imageUrl}
                alt={programme.title}
                className="aspect-[16/9] w-full object-cover"
              />
              <div className="space-y-4 p-6">
                <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs font-medium text-[#64748B]">Programme Tuition</p>
                    <p className="font-heading text-3xl font-extrabold tabular-nums text-[#090D16]">
                      {formatPrice(programme.priceUsd, programme.isFree)}
                    </p>
                  </div>
                  <span className="rounded-full border border-slate-200 bg-[#F4F6F9] px-3 py-1 text-xs font-semibold text-[#111827]">
                    {currency} View
                  </span>
                </div>

                {statusMsg && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900">
                    {statusMsg}
                    {txnConfirmation && (
                      <span className="block mt-1 font-bold">
                        Receipt Reference: {txnConfirmation}
                      </span>
                    )}
                  </div>
                )}

                {errorMsg && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    {errorMsg}
                  </div>
                )}

                {enrolled ? (
                  <div className="space-y-2.5">
                    <Link
                      href={`/learn/${programme.slug}`}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2457C5] px-5 py-3.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
                    >
                      <BookOpen className="h-4 w-4" />
                      <span>Open Course in Learning Portal</span>
                    </Link>
                    {programme.community && (
                      <Link
                        href={`/communities/${programme.community.slug}`}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-xs font-semibold text-[#111827] hover:bg-[#F4F6F9]"
                      >
                        <Users className="h-4 w-4 text-[#2457C5]" />
                        <span>Enter Cohort Community</span>
                      </Link>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {programme.isFree ? (
                      <button
                        type="button"
                        disabled={processing}
                        onClick={handleEnrolFree}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2457C5] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1D4ED8] disabled:opacity-60"
                      >
                        {processing ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <BookOpen className="h-4 w-4" />
                        )}
                        <span>Enrol Free &amp; Start Immediately</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (!user) {
                            router.push(`/login?redirect=/programmes/${programme.slug}`);
                          } else {
                            setCheckoutOpen(true);
                          }
                        }}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2457C5] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1D4ED8]"
                      >
                        <CreditCard className="h-4 w-4" />
                        <span>Enrol &amp; Complete Tuition Checkout</span>
                      </button>
                    )}

                    <Link
                      href={`/admissions?programme=${programme.slug}`}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-xs font-semibold text-[#111827] transition hover:border-[#111827] hover:bg-[#F4F6F9]"
                    >
                      <span>Apply via Admissions (Unlocks Community)</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>

                    {communityMember && programme.community && (
                      <Link
                        href={`/communities/${programme.community.slug}`}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#EEF3FD] px-4 py-2.5 text-xs font-semibold text-[#2457C5]"
                      >
                        <Users className="h-3.5 w-3.5" />
                        <span>Applicant Access: Enter Course Community</span>
                      </Link>
                    )}
                  </div>
                )}

                <p className="text-[11px] leading-relaxed text-[#64748B]">
                  Includes automated enrolment confirmation, course materials, and private
                  cohort community membership.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="mx-auto mt-12 grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="space-y-10 lg:col-span-8">
          {/* Overview & Learning Outcomes */}
          <div className="rounded-3xl border border-slate-200 bg-white p-8">
            <h2 className="font-heading text-2xl font-extrabold text-[#090D16]">
              Programme Overview
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#64748B] sm:text-base">
              {programme.overview}
            </p>

            <h3 className="font-heading mt-8 text-lg font-bold text-[#090D16]">
              Verified Learning Outcomes
            </h3>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {programme.outcomes.map((o) => (
                <li
                  key={o}
                  className="flex items-start gap-2.5 rounded-2xl border border-slate-100 bg-[#F4F6F9] p-4 text-xs leading-relaxed text-[#111827]"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2457C5]" />
                  <span>{o}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Weekly Syllabus Breakdown */}
          <div className="rounded-3xl border border-slate-200 bg-white p-8">
            <h2 className="font-heading text-2xl font-extrabold text-[#090D16]">
              Curriculum &amp; Weekly Syllabus
            </h2>
            <div className="mt-6 space-y-4">
              {programme.syllabusSummary.map((wk) => (
                <div
                  key={wk.week}
                  className="rounded-2xl border border-slate-200 bg-[#F4F6F9]/60 p-5"
                >
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#2457C5]">
                    {wk.week}
                  </span>
                  <h3 className="font-heading mt-1 text-base font-bold text-[#090D16]">
                    {wk.title}
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-xs text-[#64748B]">
                    {wk.topics.map((tp) => (
                      <li key={tp} className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#2457C5]" />
                        <span>{tp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Live LMS Modules Outline */}
            <h3 className="font-heading mt-8 text-lg font-bold text-[#090D16]">
              LMS Course Modules ({programme.modules.length})
            </h3>
            <div className="mt-4 space-y-3">
              {programme.modules.map((mod) => (
                <div
                  key={mod.id}
                  className="rounded-2xl border border-slate-200 p-4"
                >
                  <p className="font-heading text-sm font-bold text-[#090D16]">
                    {mod.title}
                  </p>
                  <div className="mt-2.5 space-y-1.5">
                    {mod.lessons.map((l) => (
                      <div
                        key={l.id}
                        className="flex items-center justify-between rounded-xl bg-[#F4F6F9] px-3 py-2 text-xs text-[#111827]"
                      >
                        <div className="flex items-center gap-2">
                          {l.lessonType === "video" ? (
                            <Video className="h-3.5 w-3.5 text-[#2457C5]" />
                          ) : (
                            <BookOpen className="h-3.5 w-3.5 text-[#2457C5]" />
                          )}
                          <span>{l.title}</span>
                        </div>
                        <span className="tabular-nums text-[11px] text-[#64748B]">
                          {l.durationMinutes} min · {l.lessonType}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Instructor, Live Classes, Community & Accreditation */}
        <div className="space-y-6 lg:col-span-4">
          {(programme.tutor || programme.instructor) && (
            <div className="rounded-3xl border border-slate-200 bg-white p-6">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#2457C5]">
                Course Tutor
              </p>
              <div className="mt-4 flex items-center gap-3.5">
                <img
                  src={(programme.tutor || programme.instructor)?.avatarUrl || "/images/instructor-mentor.jpg"}
                  alt={(programme.tutor || programme.instructor)!.name}
                  className="h-14 w-14 rounded-2xl object-cover border border-slate-200"
                />
                <div>
                  <h3 className="font-heading text-base font-bold text-[#090D16]">
                    {(programme.tutor || programme.instructor)!.name}
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    {(programme.tutor || programme.instructor)!.title}
                    {programme.tutor?.country ? ` · ${programme.tutor.country}` : ""}
                  </p>
                </div>
              </div>
              {(programme.tutor || programme.instructor)!.bio && (
                <p className="mt-4 text-xs leading-relaxed text-[#64748B]">
                  {(programme.tutor || programme.instructor)!.bio}
                </p>
              )}
              {programme.tutor && programme.tutor.qualifications.length > 0 && (
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                    Qualifications
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {programme.tutor.qualifications.map((q) => (
                      <li key={q} className="flex items-start gap-2 text-[11px] leading-relaxed text-[#111827]">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#2457C5]" />
                        <span>{q}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <Link
                href="/tutors"
                className="mt-4 inline-block text-[11px] font-semibold text-[#2457C5] hover:underline"
              >
                View all tutors and faculty →
              </Link>
            </div>
          )}

          <div className="rounded-3xl border border-slate-200 bg-white p-6">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#2457C5]">
              Prerequisites
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
              {programme.prerequisites}
            </p>
          </div>

          {programme.liveSessions.length > 0 && (
            <div className="rounded-3xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2457C5]">
                <Calendar className="h-4 w-4" />
                <span>Live Seminars &amp; Clinics</span>
              </div>
              <div className="mt-4 space-y-3">
                {programme.liveSessions.map((ls) => (
                  <div
                    key={ls.id}
                    className="rounded-2xl border border-slate-100 bg-[#F4F6F9] p-3.5 text-xs"
                  >
                    <p className="font-semibold text-[#090D16]">{ls.title}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-[11px] text-[#64748B]">
                      <Clock className="h-3 w-3" />
                      <span>
                        {new Date(ls.scheduledAt).toUTCString().slice(0, 22)} ·{" "}
                        {ls.durationMinutes}m
                      </span>
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {programme.community && (
            <div className="rounded-3xl border border-slate-200 bg-[#111827] p-6 text-white">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-300">
                <Lock className="h-3.5 w-3.5" />
                <span>Private Course Community</span>
              </div>
              <h3 className="font-heading mt-2 text-base font-bold">
                {programme.community.name}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                Restricted exclusively to admitted applicants, enrolled learners, and
                faculty. Apply or enrol to join discussions and live Q&amp;A.
              </p>
              {communityMember || enrolled ? (
                <Link
                  href={`/communities/${programme.community.slug}`}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#2457C5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  <span>Open Community</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <Link
                  href={`/admissions?programme=${programme.slug}`}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
                >
                  <span>Apply to Unlock Access</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          )}

          <div className="rounded-3xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2 text-xs font-bold text-[#090D16]">
              <Award className="h-4 w-4 text-[#2457C5]" />
              <span>AIEA Certificate &amp; Transparency</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
              Graduates receive a downloadable AIEA Certificate of Completion with a unique
              public verification ID. Formal institutional accreditation pathways remain
              under active evaluation.
            </p>
          </div>
        </div>
      </section>

      {/* Secure Tuition Checkout Modal */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#2457C5]">
                  Secure Enrolment Checkout
                </p>
                <h3 className="font-heading text-lg font-extrabold text-[#090D16]">
                  {programme.code}: {formatPrice(programme.priceUsd, programme.isFree)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                className="rounded-lg px-2 py-1 text-xs text-[#64748B] hover:bg-slate-100"
              >
                Close
              </button>
            </div>

            <form onSubmit={handlePaidCheckout} className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("Card")}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold ${
                    paymentMethod === "Card"
                      ? "border-[#2457C5] bg-[#EEF3FD] text-[#2457C5]"
                      : "border-slate-200 text-[#111827]"
                  }`}
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  <span>International Card</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("Corporate Invoice")}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold ${
                    paymentMethod === "Corporate Invoice"
                      ? "border-[#2457C5] bg-[#EEF3FD] text-[#2457C5]"
                      : "border-slate-200 text-[#111827]"
                  }`}
                >
                  <Building2 className="h-3.5 w-3.5" />
                  <span>Sponsor / Invoice</span>
                </button>
              </div>

              {paymentMethod === "Card" ? (
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#111827]">
                      Card Number
                    </label>
                    <input
                      type="text"
                      required
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm tabular-nums focus:border-[#2457C5] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#111827]">
                        Expiry
                      </label>
                      <input
                        type="text"
                        required
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm tabular-nums focus:border-[#2457C5] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#111827]">
                        Security Code
                      </label>
                      <input
                        type="text"
                        required
                        value={cardCvc}
                        onChange={(e) => setCardCvc(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm tabular-nums focus:border-[#2457C5] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-[#F4F6F9] p-3.5 text-xs leading-relaxed text-[#64748B]">
                  Generates an immediate institutional payment record and unlocks your LMS
                  portal &amp; cohort community while issuing a formal VAT/tuition reference.
                </div>
              )}

              <div className="flex items-center gap-2 text-[11px] text-[#64748B]">
                <ShieldCheck className="h-4 w-4 text-[#2457C5]" />
                <span>Encrypted processing · Automated enrolment confirmation included</span>
              </div>

              <button
                type="submit"
                disabled={processing}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2457C5] py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
              >
                {processing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <span>
                    Confirm &amp; Enrol ({formatPrice(programme.priceUsd, programme.isFree)})
                  </span>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
