"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Award,
  Users,
  Calendar,
  FileCheck2,
  MessageSquare,
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
} from "lucide-react";
import { EnquiryForm } from "./EnquiryForm";
import { useSite } from "./SiteProvider";
import { VoucherRedeem } from "./VoucherRedeem";

export interface DashboardEnrolment {
  id: number;
  programmeId: number;
  status: string;
  progressPercent: number;
  programme: {
    id: number;
    slug: string;
    code: string;
    title: string;
    deliveryMode: string;
    durationWeeks: number;
    imageUrl: string;
  };
}

export interface DashboardLiveSession {
  id: number;
  title: string;
  description: string;
  scheduledAt: string;
  durationMinutes: number;
  meetingRoomCode: string;
  status: string;
  programmeTitle: string;
  programmeSlug: string;
}

export interface DashboardAssignment {
  id: number;
  lessonTitle: string;
  programmeTitle: string;
  programmeSlug: string;
  status: string;
  score: number | null;
  feedback: string | null;
  submittedAt: string;
}

export interface DashboardCertificate {
  id: number;
  verificationCode: string;
  programmeTitle: string;
  distinction: string;
  issuedAt: string;
}

export interface DashboardCommunity {
  id: number;
  slug: string;
  name: string;
  memberRole: string;
}

export interface DashboardMessage {
  id: number;
  ticketCode: string;
  source: string;
  subject: string;
  message: string;
  status: string;
  adminReply: string | null;
  createdAt: string;
}

export interface DashboardPayment {
  id: number;
  transactionRef: string;
  amountUsd: number;
  currency: string;
  paymentMethod: string;
  status: string;
  paidAt: string;
  programmeTitle: string;
}

export function StudentDashboardClient({
  studentName,
  studentTitle,
  enrolments,
  liveSessions,
  assignments,
  certificates,
  communities,
  messages,
  payments,
  initialTab = "courses",
}: {
  studentName: string;
  studentTitle: string | null;
  enrolments: DashboardEnrolment[];
  liveSessions: DashboardLiveSession[];
  assignments: DashboardAssignment[];
  certificates: DashboardCertificate[];
  communities: DashboardCommunity[];
  messages: DashboardMessage[];
  payments: DashboardPayment[];
  initialTab?: string;
}) {
  const { formatPrice } = useSite();
  const [tab, setTab] = useState(initialTab);

  const tabs = [
    { id: "courses", label: "My Courses", icon: BookOpen, count: enrolments.length },
    { id: "schedule", label: "Live Classes", icon: Calendar, count: liveSessions.length },
    { id: "assignments", label: "Assignments", icon: FileCheck2, count: assignments.length },
    { id: "certificates", label: "Certificates", icon: Award, count: certificates.length },
    { id: "communities", label: "Communities", icon: Users, count: communities.length },
    { id: "messages", label: "Messages & Billing", icon: MessageSquare, count: messages.length },
  ];

  return (
    <div className="bg-[#F4F6F9] pb-20">
      {/* Portal Top Header */}
      <section className="border-b border-slate-200 bg-white py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#2457C5]">
                AIEA Student Learning Portal
              </p>
              <h1 className="font-heading mt-1 text-3xl font-extrabold text-[#090D16]">
                Welcome back, {studentName}
              </h1>
              {studentTitle && (
                <p className="mt-1 text-sm text-[#64748B]">{studentTitle}</p>
              )}
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/programmes"
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#111827] hover:bg-[#F4F6F9]"
              >
                Browse Programmes
              </Link>
              <Link
                href="/admissions"
                className="rounded-xl bg-[#2457C5] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Apply to New Programme
              </Link>
            </div>
          </div>

          {/* Summary Stats */}
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-[#F4F6F9] p-4">
              <p className="text-xs text-[#64748B]">Active Programmes</p>
              <p className="font-heading mt-1 text-2xl font-extrabold tabular-nums text-[#090D16]">
                {enrolments.length}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-[#F4F6F9] p-4">
              <p className="text-xs text-[#64748B]">Earned Certificates</p>
              <p className="font-heading mt-1 text-2xl font-extrabold tabular-nums text-[#2457C5]">
                {certificates.length}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-[#F4F6F9] p-4">
              <p className="text-xs text-[#64748B]">Cohort Communities</p>
              <p className="font-heading mt-1 text-2xl font-extrabold tabular-nums text-[#090D16]">
                {communities.length}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-[#F4F6F9] p-4">
              <p className="text-xs text-[#64748B]">Support Threads</p>
              <p className="font-heading mt-1 text-2xl font-extrabold tabular-nums text-[#090D16]">
                {messages.length}
              </p>
            </div>
          </div>

          {/* Tabs */}
          <div className="mt-7 flex gap-2 overflow-x-auto pb-1">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                    active
                      ? "bg-[#111827] text-white"
                      : "border border-slate-200 bg-white text-[#111827] hover:bg-[#F4F6F9]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                      active ? "bg-white/20 text-white" : "bg-slate-100 text-[#64748B]"
                    }`}
                  >
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
        {tab === "courses" && <div className="mb-6"><VoucherRedeem /></div>}

        {/* TAB: COURSES */}
        {tab === "courses" && (
          <div>
            {enrolments.length === 0 ? (
              <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center">
                <h2 className="font-heading text-xl font-bold text-[#090D16]">
                  You have not enrolled in a programme yet
                </h2>
                <p className="mt-2 text-sm text-[#64748B]">
                  Start immediately with one of our free self-paced AI courses or apply for
                  an instructor-led cohort.
                </p>
                <div className="mt-6 flex justify-center gap-3">
                  <Link
                    href="/programmes?tier=free"
                    className="rounded-xl bg-[#2457C5] px-5 py-2.5 text-xs font-semibold text-white"
                  >
                    Start Free Course
                  </Link>
                  <Link
                    href="/programmes"
                    className="rounded-xl border border-slate-300 px-5 py-2.5 text-xs font-semibold text-[#111827]"
                  >
                    Browse All Programmes
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {enrolments.map((en) => (
                  <div
                    key={en.id}
                    className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs"
                  >
                    <div className="grid sm:grid-cols-12">
                      <div className="sm:col-span-4 bg-slate-100">
                        <img
                          src={en.programme.imageUrl}
                          alt={en.programme.title}
                          className="h-full min-h-[160px] w-full object-cover"
                        />
                      </div>
                      <div className="flex flex-col justify-between p-6 sm:col-span-8">
                        <div>
                          <div className="flex items-center justify-between text-[11px] font-bold">
                            <span className="text-[#2457C5]">{en.programme.code}</span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 ${
                                en.status === "completed"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-[#EEF3FD] text-[#2457C5]"
                              }`}
                            >
                              {en.status === "completed" ? "Completed" : "In Progress"}
                            </span>
                          </div>
                          <h3 className="font-heading mt-1.5 text-lg font-bold text-[#090D16]">
                            {en.programme.title}
                          </h3>
                          <p className="mt-1 text-xs text-[#64748B]">
                            {en.programme.deliveryMode} · {en.programme.durationWeeks} Weeks
                          </p>
                        </div>

                        <div className="mt-5">
                          <div className="mb-1.5 flex items-center justify-between text-xs">
                            <span className="font-medium text-[#64748B]">
                              Course Progress
                            </span>
                            <span className="font-bold tabular-nums text-[#090D16]">
                              {en.progressPercent}%
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-[#2457C5] transition-all"
                              style={{ width: `${en.progressPercent}%` }}
                            />
                          </div>

                          <div className="mt-4 flex flex-wrap gap-2">
                            <Link
                              href={`/learn/${en.programme.slug}`}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#111827] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2457C5]"
                            >
                              <span>
                                {en.progressPercent > 0 ? "Resume Course" : "Start Lesson 1"}
                              </span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                            <Link
                              href={`/communities/${en.programme.slug}`}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F4F6F9]"
                            >
                              <Users className="h-3.5 w-3.5 text-[#2457C5]" />
                              <span>Community</span>
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: SCHEDULE */}
        {tab === "schedule" && (
          <div className="space-y-4">
            {liveSessions.length === 0 ? (
              <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-[#64748B]">
                No live sessions scheduled for your active programmes right now.
              </div>
            ) : (
              liveSessions.map((ls) => (
                <div
                  key={ls.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="rounded-full bg-[#EEF3FD] px-2.5 py-0.5 font-bold text-[#2457C5]">
                        {ls.status.toUpperCase()}
                      </span>
                      <span className="font-semibold text-[#64748B]">
                        {ls.programmeTitle}
                      </span>
                    </div>
                    <h3 className="font-heading mt-2 text-lg font-bold text-[#090D16]">
                      {ls.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#64748B]">{ls.description}</p>
                    <p className="mt-2 flex items-center gap-2 text-xs font-medium text-[#111827]">
                      <Clock className="h-3.5 w-3.5 text-[#2457C5]" />
                      <span>
                        {new Date(ls.scheduledAt).toUTCString()} · {ls.durationMinutes} min
                        · Room: {ls.meetingRoomCode}
                      </span>
                    </p>
                  </div>
                  <Link
                    href={`/learn/${ls.programmeSlug}?view=live`}
                    className="shrink-0 rounded-xl bg-[#2457C5] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                  >
                    Open Live Classroom
                  </Link>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB: ASSIGNMENTS */}
        {tab === "assignments" && (
          <div className="space-y-4">
            {assignments.length === 0 ? (
              <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-[#64748B]">
                You have not submitted any assignments yet. Open a course to complete your
                capstone brief.
              </div>
            ) : (
              assignments.map((a) => (
                <div
                  key={a.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-[#2457C5]">
                        {a.programmeTitle}
                      </p>
                      <h3 className="font-heading text-base font-bold text-[#090D16]">
                        {a.lessonTitle}
                      </h3>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        a.status === "graded"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {a.status === "graded"
                        ? `Graded: ${a.score}%`
                        : "Submitted — Awaiting Review"}
                    </span>
                  </div>
                  {a.feedback && (
                    <div className="mt-4 rounded-xl border border-slate-100 bg-[#F4F6F9] p-4 text-xs leading-relaxed text-[#111827]">
                      <p className="font-bold text-[#090D16]">Instructor Feedback:</p>
                      <p className="mt-1 text-[#64748B]">{a.feedback}</p>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB: CERTIFICATES */}
        {tab === "certificates" && (
          <div className="grid gap-6 md:grid-cols-2">
            {certificates.length === 0 ? (
              <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-[#64748B] md:col-span-2">
                Complete 100% of a programme&apos;s lessons and assessments to automatically
                receive your verifiable AIEA Certificate.
              </div>
            ) : (
              certificates.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-7"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Verified Credential
                      </span>
                      <span className="font-mono text-xs font-bold text-[#2457C5]">
                        {c.verificationCode}
                      </span>
                    </div>
                    <h3 className="font-heading mt-4 text-xl font-extrabold text-[#090D16]">
                      {c.programmeTitle}
                    </h3>
                    <p className="mt-1 text-xs text-[#64748B]">
                      {c.distinction} · Issued{" "}
                      {new Date(c.issuedAt).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                  <div className="mt-6 flex flex-wrap gap-2">
                    <Link
                      href={`/verify/${c.verificationCode}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#111827] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2457C5]"
                    >
                      <Award className="h-3.5 w-3.5" />
                      <span>View &amp; Download Certificate</span>
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB: COMMUNITIES */}
        {tab === "communities" && (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {communities.length === 0 ? (
              <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-[#64748B] md:col-span-3">
                Submit an application or enrol in a programme to automatically unlock its
                dedicated Student Community.
              </div>
            ) : (
              communities.map((cm) => (
                <Link
                  key={cm.id}
                  href={`/communities/${cm.slug}`}
                  className="rounded-3xl border border-slate-200 bg-white p-6 transition hover:border-[#2457C5] hover:shadow-md"
                >
                  <span className="rounded-full bg-[#EEF3FD] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#2457C5]">
                    {cm.memberRole}
                  </span>
                  <h3 className="font-heading mt-3 text-base font-bold text-[#090D16]">
                    {cm.name}
                  </h3>
                  <p className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#2457C5]">
                    <span>Open Community Forum</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </p>
                </Link>
              ))
            )}
          </div>
        )}

        {/* TAB: MESSAGES & BILLING */}
        {tab === "messages" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="rounded-3xl border border-slate-200 bg-white p-6">
                <h2 className="font-heading text-lg font-extrabold text-[#090D16]">
                  My Internal Support &amp; Admissions Threads
                </h2>
                <div className="mt-4 space-y-3">
                  {messages.length === 0 ? (
                    <p className="text-xs text-[#64748B]">
                      No support messages sent yet.
                    </p>
                  ) : (
                    messages.map((m) => (
                      <div
                        key={m.id}
                        className="rounded-2xl border border-slate-200 bg-[#F4F6F9] p-4"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-bold text-[#2457C5]">
                            {m.ticketCode}
                          </span>
                          <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#111827]">
                            {m.status}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm font-bold text-[#090D16]">
                          {m.subject}
                        </p>
                        <p className="mt-1 text-xs text-[#64748B]">{m.message}</p>
                        {m.adminReply && (
                          <div className="mt-3 rounded-xl border border-emerald-200 bg-white p-3 text-xs text-[#111827]">
                            <strong className="text-emerald-700">
                              AIEA Support Response:
                            </strong>
                            <p className="mt-1 text-[#64748B]">{m.adminReply}</p>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-6">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-[#2457C5]" />
                  <h2 className="font-heading text-lg font-extrabold text-[#090D16]">
                    Payment &amp; Enrolment Receipts
                  </h2>
                </div>
                <div className="mt-4 space-y-2.5">
                  {payments.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-[#F4F6F9] px-4 py-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#090D16]">{p.programmeTitle}</p>
                        <p className="text-[11px] text-[#64748B]">
                          Ref: {p.transactionRef} · {p.paymentMethod}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold tabular-nums text-[#090D16]">
                          {formatPrice(p.amountUsd, p.amountUsd === 0)}
                        </p>
                        <p className="text-[11px] font-semibold text-emerald-700">
                          {p.status.toUpperCase()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <EnquiryForm
                source="student_support"
                heading="Message Student Support"
                subheading="Send an academic, billing, or technical question directly to AIEA Support."
                defaultSubject="Student Portal Support Request"
                submitLabel="Send Internal Support Message"
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
