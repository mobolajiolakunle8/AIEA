"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  BarChart3,
  Inbox,
  FileText,
  BookOpen,
  CreditCard,
  Users,
  Award,
  Megaphone,
  Settings,
  Loader2,
  CheckCircle2,
  PlusCircle,
} from "lucide-react";

interface AdminOverviewData {
  metrics: {
    totalUsers: number;
    totalStudents: number;
    totalInstructors: number;
    totalEnrolments: number;
    totalApplications: number;
    totalRevenueUsd: number;
    openSupportTickets: number;
    validCertificates: number;
  };
  users: {
    id: number;
    name: string;
    email: string;
    role: string;
    country: string | null;
    title: string | null;
    isActive: boolean;
  }[];
  faculties: { id: number; shortName: string }[];
  programmes: {
    id: number;
    slug: string;
    code: string;
    title: string;
    priceUsd: number;
    isFree: boolean;
    deliveryMode: string;
    featured: boolean;
    published: boolean;
    instructorId: number | null;
    nextCohortDate: string;
  }[];
  applications: {
    id: number;
    referenceCode: string;
    programmeId: number;
    applicantName: string;
    applicantEmail: string;
    country: string;
    currentRole: string;
    motivation: string;
    status: string;
    createdAt: string;
  }[];
  payments: {
    id: number;
    transactionRef: string;
    userId: number;
    programmeId: number;
    amountUsd: number;
    paymentMethod: string;
    status: string;
    paidAt: string;
  }[];
  certificates: {
    id: number;
    verificationCode: string;
    recipientName: string;
    programmeTitle: string;
    distinction: string;
    status: string;
    issuedAt: string;
  }[];
  supportMessages: {
    id: number;
    ticketCode: string;
    senderName: string;
    senderEmail: string;
    source: string;
    subject: string;
    message: string;
    status: string;
    adminReply: string | null;
    createdAt: string;
  }[];
  cmsContent: {
    id: number;
    key: string;
    title: string;
    category: string;
    content: string;
  }[];
  communities: { id: number; slug: string; name: string }[];
  analyticsEvents: {
    id: number;
    eventType: string;
    path: string;
    createdAt: string;
  }[];
}

export function AdminPortalClient({ initialTab = "overview" }: { initialTab?: string }) {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(initialTab);
  const [notice, setNotice] = useState("");

  // Inbox reply state
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [statusFilter, setStatusFilter] = useState("all");

  // New programme state
  const [newTitle, setNewTitle] = useState("");
  const [newCode, setNewCode] = useState("");
  const [newFacultyId, setNewFacultyId] = useState<number>(1);
  const [newPrice, setNewPrice] = useState("650");
  const [newMode, setNewMode] = useState("Instructor-Led");
  const [newOverview, setNewOverview] = useState("");

  // New instructor state
  const [instName, setInstName] = useState("");
  const [instEmail, setInstEmail] = useState("");
  const [instTitle, setInstTitle] = useState("");

  // Broadcast announcement state
  const [annCommSlug, setAnnCommSlug] = useState("");
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");

  // Manual certificate state
  const [certUserId, setCertUserId] = useState<number>(0);
  const [certProgId, setCertProgId] = useState<number>(0);
  const [certDistinction, setCertDistinction] = useState("Completed with Distinction");

  // CMS Upsert state
  const [cmsKey, setCmsKey] = useState("");
  const [cmsTitle, setCmsTitle] = useState("");
  const [cmsCategory, setCmsCategory] = useState("faq");
  const [cmsBody, setCmsBody] = useState("");

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as AdminOverviewData;
        setData(json);
        if (json.faculties[0]) setNewFacultyId(json.faculties[0].id);
        if (json.communities[0] && !annCommSlug) setAnnCommSlug(json.communities[0].slug);
        if (json.users[0] && !certUserId) setCertUserId(json.users[0].id);
        if (json.programmes[0] && !certProgId) setCertProgId(json.programmes[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [annCommSlug, certProgId, certUserId]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 4000);
  };

  if (loading || !data) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#F4F6F9] text-sm text-[#64748B]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#2457C5]" />
        Loading AIEA Administrative Operations Console...
      </div>
    );
  }

  const tabs = [
    { id: "overview", label: "Overview & Analytics", icon: BarChart3 },
    {
      id: "inbox",
      label: `Central Inbox (${data.metrics.openSupportTickets})`,
      icon: Inbox,
    },
    { id: "applications", label: "Applications", icon: FileText },
    { id: "programmes", label: "Programmes & Pricing", icon: BookOpen },
    { id: "payments", label: "Payments", icon: CreditCard },
    { id: "users", label: "Users & Instructors", icon: Users },
    { id: "communities", label: "Communities", icon: Megaphone },
    { id: "certificates", label: "Certificates", icon: Award },
    { id: "cms", label: "Website CMS", icon: Settings },
  ];

  const handleReplySupport = async (id: number, status: string) => {
    const adminReply = (replyDrafts[id] || "").trim();
    const res = await fetch("/api/support", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, adminReply }),
    });
    if (res.ok) {
      showToast("Support message updated and user notified.");
      await loadOverview();
    }
  };

  const handleApplicationStatus = async (id: number, status: string) => {
    const res = await fetch("/api/admin/overview", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity: "application_status", id, status }),
    });
    if (res.ok) {
      showToast(`Application status changed to ${status}.`);
      await loadOverview();
    }
  };

  const handleUpdateProgramme = async (
    slug: string,
    updates: Record<string, unknown>
  ) => {
    const res = await fetch(`/api/programmes/${slug}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    if (res.ok) {
      showToast("Programme settings saved.");
      await loadOverview();
    }
  };

  const handleCreateProgramme = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/programmes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newTitle,
        code: newCode,
        facultyId: newFacultyId,
        priceUsd: Number(newPrice) || 0,
        deliveryMode: newMode,
        overview: newOverview,
      }),
    });
    if (res.ok) {
      setNewTitle("");
      setNewCode("");
      setNewOverview("");
      showToast("New programme and its dedicated course community created.");
      await loadOverview();
    }
  };

  const handleUserRole = async (userId: number, role: string, isActive: boolean) => {
    const res = await fetch("/api/admin/overview", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity: "user_role", userId, role, isActive }),
    });
    if (res.ok) {
      showToast("User permissions updated.");
      await loadOverview();
    }
  };

  const handleCreateInstructor = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/overview", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "create_instructor",
        name: instName,
        email: instEmail,
        title: instTitle,
      }),
    });
    if (res.ok) {
      setInstName("");
      setInstEmail("");
      setInstTitle("");
      showToast("New faculty instructor account created.");
      await loadOverview();
    }
  };

  const handleBroadcastAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annCommSlug) return;
    const res = await fetch(`/api/communities/${annCommSlug}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: "announcement",
        title: annTitle,
        body: annBody,
        isPinned: true,
      }),
    });
    if (res.ok) {
      setAnnTitle("");
      setAnnBody("");
      showToast("Pinned announcement published to course community.");
    }
  };

  const handleIssueCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/certificates/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: certUserId,
        programmeId: certProgId,
        distinction: certDistinction,
      }),
    });
    if (res.ok) {
      showToast("Verifiable AIEA certificate issued.");
      await loadOverview();
    }
  };

  const handleToggleCertStatus = async (id: number, currentStatus: string) => {
    const next = currentStatus === "valid" ? "revoked" : "valid";
    const res = await fetch("/api/certificates/verify", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: next }),
    });
    if (res.ok) {
      showToast(`Certificate status updated to ${next}.`);
      await loadOverview();
    }
  };

  const handleCmsUpsert = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/overview", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "cms_upsert",
        key: cmsKey,
        title: cmsTitle,
        category: cmsCategory,
        content: cmsBody,
      }),
    });
    if (res.ok) {
      setCmsKey("");
      setCmsTitle("");
      setCmsBody("");
      showToast("Website CMS content saved live.");
      await loadOverview();
    }
  };

  return (
    <div className="bg-[#F4F6F9] pb-20">
      {/* Admin Top Header */}
      <section className="border-b border-slate-200 bg-[#090D16] py-10 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-400">
                AIEA Institutional Governance
              </p>
              <h1 className="font-heading mt-1 text-3xl font-extrabold">
                Admin Operations Portal
              </h1>
            </div>
            <Link
              href="/instructor"
              className="rounded-xl border border-white/20 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
            >
              Open Instructor View →
            </Link>
            <Link
              href="/admin/content"
              className="rounded-xl bg-[#2457C5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              Tutors, Certificates &amp; Website →
            </Link>
            <Link
              href="/admin/ops"
              className="rounded-xl border border-white/20 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
            >
              Operations Console →
            </Link>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {tabs.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    tab === t.id
                      ? "bg-[#2457C5] text-white"
                      : "bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto mt-8 max-w-7xl px-4 sm:px-6 lg:px-8">
        {notice && (
          <div className="mb-6 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-xs font-bold text-emerald-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>{notice}</span>
          </div>
        )}

        {/* TAB: OVERVIEW & ANALYTICS */}
        {tab === "overview" && (
          <div className="space-y-8">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Total Registered Users", val: data.metrics.totalUsers },
                { label: "Active LMS Enrolments", val: data.metrics.totalEnrolments },
                {
                  label: "Confirmed Tuition Revenue",
                  val: `$${data.metrics.totalRevenueUsd.toLocaleString()} USD`,
                },
                {
                  label: "Open Inbox Tickets",
                  val: data.metrics.openSupportTickets,
                },
                { label: "Applications Submitted", val: data.metrics.totalApplications },
                { label: "Valid Certificates Issued", val: data.metrics.validCertificates },
                { label: "Faculty Instructors", val: data.metrics.totalInstructors },
                { label: "Published Programmes", val: data.programmes.length },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <p className="text-xs font-medium text-[#64748B]">{kpi.label}</p>
                  <p className="font-heading mt-1 text-2xl font-extrabold tabular-nums text-[#090D16]">
                    {kpi.val}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6">
              <h2 className="font-heading text-lg font-extrabold text-[#090D16]">
                Recent Institutional Analytics Events
              </h2>
              <div className="mt-4 divide-y divide-slate-100 text-xs">
                {data.analyticsEvents.slice(0, 12).map((ev) => (
                  <div key={ev.id} className="flex items-center justify-between py-2.5">
                    <div className="flex items-center gap-3">
                      <span className="rounded-md bg-[#EEF3FD] px-2 py-0.5 font-mono text-[11px] font-bold text-[#2457C5]">
                        {ev.eventType}
                      </span>
                      <span className="font-medium text-[#111827]">{ev.path}</span>
                    </div>
                    <span className="text-[#64748B]">
                      {new Date(ev.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB: CENTRALISED INBOX */}
        {tab === "inbox" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-xl font-extrabold text-[#090D16]">
                  Centralised Support, Enquiries &amp; AI Escalations
                </h2>
                <p className="text-xs text-[#64748B]">
                  Every contact form, admissions enquiry, corporate proposal, partnership,
                  and AI assistant escalation routes here.
                </p>
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold"
              >
                <option value="all">All Statuses</option>
                <option value="new">New</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>

            {data.supportMessages
              .filter((m) => statusFilter === "all" || m.status === statusFilter)
              .map((msg) => (
                <div
                  key={msg.id}
                  className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-[#2457C5]">
                        {msg.ticketCode}
                      </span>
                      <span className="rounded-full bg-[#F4F6F9] px-2.5 py-0.5 font-bold uppercase text-[#111827]">
                        {msg.source.replace("_", " ")}
                      </span>
                      <span className="text-[#64748B]">
                        From <strong>{msg.senderName}</strong> ({msg.senderEmail})
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-3 py-0.5 text-[11px] font-bold uppercase ${
                        msg.status === "resolved"
                          ? "bg-emerald-50 text-emerald-700"
                          : msg.status === "in_progress"
                          ? "bg-blue-50 text-blue-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {msg.status}
                    </span>
                  </div>

                  <h3 className="font-heading mt-2.5 text-base font-bold text-[#090D16]">
                    {msg.subject}
                  </h3>
                  <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-[#64748B]">
                    {msg.message}
                  </p>

                  {msg.adminReply && (
                    <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-950">
                      <strong>Sent Reply:</strong> {msg.adminReply}
                    </div>
                  )}

                  <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      placeholder="Write internal reply (notifies portal user)..."
                      value={replyDrafts[msg.id] ?? ""}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({
                          ...prev,
                          [msg.id]: e.target.value,
                        }))
                      }
                      className="flex-1 rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleReplySupport(msg.id, "in_progress")}
                      className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F4F6F9]"
                    >
                      Mark In Progress
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReplySupport(msg.id, "resolved")}
                      className="rounded-xl bg-[#2457C5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                    >
                      Send Reply &amp; Resolve
                    </button>
                  </div>
                </div>
              ))}
          </div>
        )}

        {/* TAB: APPLICATIONS */}
        {tab === "applications" && (
          <div className="space-y-4">
            <h2 className="font-heading text-xl font-extrabold text-[#090D16]">
              Admissions Applications ({data.applications.length})
            </h2>
            {data.applications.map((app) => {
              const prog = data.programmes.find((p) => p.id === app.programmeId);
              return (
                <div
                  key={app.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-[#2457C5]">
                        {app.referenceCode}
                      </span>
                      <span className="font-semibold text-[#090D16]">
                        {prog?.code} — {prog?.title}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-[#090D16]">
                      {app.applicantName} ({app.applicantEmail}) · {app.country}
                    </p>
                    <p className="mt-1 text-xs text-[#64748B]">
                      Role: {app.currentRole} · {app.motivation.slice(0, 140)}
                    </p>
                  </div>
                  <select
                    value={app.status}
                    onChange={(e) => handleApplicationStatus(app.id, e.target.value)}
                    className="rounded-xl border border-slate-200 bg-[#F4F6F9] px-3 py-2 text-xs font-bold text-[#111827]"
                  >
                    <option value="pending">Pending</option>
                    <option value="admitted">Admitted</option>
                    <option value="enrolled">Enrolled</option>
                    <option value="waitlisted">Waitlisted</option>
                  </select>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB: PROGRAMMES & PRICING */}
        {tab === "programmes" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <h2 className="font-heading text-xl font-extrabold text-[#090D16]">
                Active Programmes &amp; Tuition Controls
              </h2>
              {data.programmes.map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold text-[#2457C5]">{p.code}</span>
                      <h3 className="font-heading text-base font-bold text-[#090D16]">
                        {p.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#64748B]">
                        {p.deliveryMode} · Next: {p.nextCohortDate}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="text-[11px] font-semibold text-[#64748B]">
                        USD $
                      </label>
                      <input
                        type="number"
                        defaultValue={p.priceUsd}
                        onBlur={(e) =>
                          handleUpdateProgramme(p.slug, {
                            priceUsd: Number(e.target.value),
                          })
                        }
                        className="w-24 rounded-xl border border-slate-200 bg-[#F4F6F9] px-2.5 py-1.5 text-xs font-bold tabular-nums"
                      />
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateProgramme(p.slug, { featured: !p.featured })
                      }
                      className={`rounded-lg px-3 py-1.5 font-semibold ${
                        p.featured
                          ? "bg-[#EEF3FD] text-[#2457C5]"
                          : "bg-slate-100 text-[#64748B]"
                      }`}
                    >
                      {p.featured ? "Featured on Home" : "Not Featured"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateProgramme(p.slug, { published: !p.published })
                      }
                      className={`rounded-lg px-3 py-1.5 font-semibold ${
                        p.published
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {p.published ? "Published" : "Draft"}
                    </button>
                    <select
                      value={p.instructorId || ""}
                      onChange={(e) =>
                        handleUpdateProgramme(p.slug, {
                          instructorId: Number(e.target.value),
                        })
                      }
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                    >
                      <option value="">Assign Instructor...</option>
                      {data.users
                        .filter((u) => u.role === "instructor" || u.role === "admin")
                        .map((inst) => (
                          <option key={inst.id} value={inst.id}>
                            {inst.name}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleCreateProgramme}
              className="h-fit space-y-4 rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-5"
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2457C5]">
                <PlusCircle className="h-4 w-4" />
                <span>Create New Programme</span>
              </div>
              <input
                type="text"
                required
                placeholder="Programme Title"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Code (e.g. AIEA-350)"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm"
                />
                <input
                  type="number"
                  required
                  placeholder="Price USD (0 = Free)"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={newFacultyId}
                  onChange={(e) => setNewFacultyId(Number(e.target.value))}
                  className="rounded-xl border border-slate-200 bg-[#F4F6F9] px-3 py-2.5 text-xs font-semibold"
                >
                  {data.faculties.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.shortName}
                    </option>
                  ))}
                </select>
                <select
                  value={newMode}
                  onChange={(e) => setNewMode(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-[#F4F6F9] px-3 py-2.5 text-xs font-semibold"
                >
                  <option value="Instructor-Led">Instructor-Led</option>
                  <option value="Self-Paced">Self-Paced</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
              </div>
              <textarea
                rows={3}
                placeholder="Programme overview..."
                value={newOverview}
                onChange={(e) => setNewOverview(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] p-3.5 text-sm"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-[#2457C5] py-3 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Create Programme &amp; Community
              </button>
            </form>
          </div>
        )}

        {/* TAB: PAYMENTS */}
        {tab === "payments" && (
          <div className="rounded-3xl border border-slate-200 bg-white p-6">
            <h2 className="font-heading text-xl font-extrabold text-[#090D16]">
              Payment Transactions ({data.payments.length})
            </h2>
            <div className="mt-4 divide-y divide-slate-100 text-xs">
              {data.payments.map((pay) => {
                const usr = data.users.find((u) => u.id === pay.userId);
                const prog = data.programmes.find((p) => p.id === pay.programmeId);
                return (
                  <div
                    key={pay.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                  >
                    <div>
                      <p className="font-mono font-bold text-[#2457C5]">
                        {pay.transactionRef}
                      </p>
                      <p className="font-semibold text-[#090D16]">
                        {usr?.name} · {prog?.code} ({pay.paymentMethod})
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-heading text-sm font-extrabold tabular-nums">
                        ${pay.amountUsd} USD
                      </span>
                      <select
                        value={pay.status}
                        onChange={async (e) => {
                          await fetch("/api/admin/overview", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              entity: "payment_status",
                              id: pay.id,
                              status: e.target.value,
                            }),
                          });
                          showToast("Payment status updated.");
                          await loadOverview();
                        }}
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold"
                      >
                        <option value="completed">Completed</option>
                        <option value="pending">Pending</option>
                        <option value="refunded">Refunded</option>
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB: USERS & INSTRUCTORS */}
        {tab === "users" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-8">
              <h2 className="font-heading text-xl font-extrabold text-[#090D16]">
                User &amp; Role Directory ({data.users.length})
              </h2>
              {data.users.map((u) => (
                <div
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-xs"
                >
                  <div>
                    <p className="text-sm font-bold text-[#090D16]">{u.name}</p>
                    <p className="text-[#64748B]">
                      {u.email} · {u.country || "Global"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={u.role}
                      onChange={(e) => handleUserRole(u.id, e.target.value, u.isActive)}
                      className="rounded-lg border border-slate-200 bg-[#F4F6F9] px-2.5 py-1.5 font-bold"
                    >
                      <option value="student">Student</option>
                      <option value="instructor">Instructor</option>
                      <option value="admin">Admin</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleUserRole(u.id, u.role, !u.isActive)}
                      className={`rounded-lg px-2.5 py-1.5 font-semibold ${
                        u.isActive
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {u.isActive ? "Active" : "Suspended"}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleCreateInstructor}
              className="h-fit space-y-3.5 rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-4"
            >
              <h3 className="font-heading text-base font-extrabold text-[#090D16]">
                Onboard Faculty Instructor
              </h3>
              <input
                type="text"
                required
                placeholder="Faculty Full Name"
                value={instName}
                onChange={(e) => setInstName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm"
              />
              <input
                type="email"
                required
                placeholder="faculty@aiea.academy"
                value={instEmail}
                onChange={(e) => setInstEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                placeholder="Academic Title"
                value={instTitle}
                onChange={(e) => setInstTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-[#111827] py-2.5 text-xs font-semibold text-white hover:bg-[#2457C5]"
              >
                Create Instructor Account
              </button>
            </form>
          </div>
        )}

        {/* TAB: COMMUNITIES & ANNOUNCEMENTS */}
        {tab === "communities" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleBroadcastAnnouncement}
              className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-6"
            >
              <h2 className="font-heading text-lg font-extrabold text-[#090D16]">
                Broadcast Pinned Announcement to Course Community
              </h2>
              <select
                value={annCommSlug}
                onChange={(e) => setAnnCommSlug(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm"
              >
                {data.communities.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Announcement Title"
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm"
              />
              <textarea
                required
                rows={4}
                placeholder="Official institutional or cohort update..."
                value={annBody}
                onChange={(e) => setAnnBody(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] p-3.5 text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#2457C5] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Publish Pinned Announcement
              </button>
            </form>

            <div className="space-y-3 lg:col-span-6">
              <h3 className="font-heading text-lg font-extrabold text-[#090D16]">
                Course Communities ({data.communities.length})
              </h3>
              {data.communities.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 text-xs"
                >
                  <span className="font-bold text-[#090D16]">{c.name}</span>
                  <Link
                    href={`/communities/${c.slug}`}
                    className="font-semibold text-[#2457C5] hover:underline"
                  >
                    Moderate Forum →
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: CERTIFICATES */}
        {tab === "certificates" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              <h2 className="font-heading text-xl font-extrabold text-[#090D16]">
                Issued Credentials Registry ({data.certificates.length})
              </h2>
              {data.certificates.map((cert) => (
                <div
                  key={cert.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-xs"
                >
                  <div>
                    <Link
                      href={`/verify/${cert.verificationCode}`}
                      className="font-mono font-bold text-[#2457C5] hover:underline"
                    >
                      {cert.verificationCode}
                    </Link>
                    <p className="mt-0.5 text-sm font-bold text-[#090D16]">
                      {cert.recipientName}
                    </p>
                    <p className="text-[#64748B]">
                      {cert.programmeTitle} · {cert.distinction}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleCertStatus(cert.id, cert.status)}
                    className={`rounded-xl px-3.5 py-2 font-semibold ${
                      cert.status === "valid"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    {cert.status === "valid" ? "Valid (Click to Revoke)" : "Revoked (Reinstate)"}
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleIssueCertificate}
              className="h-fit space-y-4 rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-5"
            >
              <h3 className="font-heading text-base font-extrabold text-[#090D16]">
                Issue Verifiable Certificate
              </h3>
              <select
                value={certUserId}
                onChange={(e) => setCertUserId(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3 py-2.5 text-sm"
              >
                {data.users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </select>
              <select
                value={certProgId}
                onChange={(e) => setCertProgId(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3 py-2.5 text-sm"
              >
                {data.programmes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.title}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={certDistinction}
                onChange={(e) => setCertDistinction(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-[#2457C5] py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Generate &amp; Issue Certificate
              </button>
            </form>
          </div>
        )}

        {/* TAB: WEBSITE CMS */}
        {tab === "cms" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              <h2 className="font-heading text-xl font-extrabold text-[#090D16]">
                Managed FAQs &amp; Resources ({data.cmsContent.length})
              </h2>
              {data.cmsContent.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-[#EEF3FD] px-2 py-0.5 font-mono font-bold text-[#2457C5]">
                      {item.key} ({item.category})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setCmsKey(item.key);
                        setCmsTitle(item.title);
                        setCmsCategory(item.category);
                        setCmsBody(item.content);
                      }}
                      className="font-semibold text-[#2457C5] hover:underline"
                    >
                      Load into Editor
                    </button>
                  </div>
                  <h3 className="font-heading mt-2 text-sm font-bold text-[#090D16]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-[#64748B]">{item.content}</p>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleCmsUpsert}
              className="h-fit space-y-3.5 rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-5"
            >
              <h3 className="font-heading text-base font-extrabold text-[#090D16]">
                Add or Update Website Content
              </h3>
              <input
                type="text"
                required
                placeholder="Unique Content Key (e.g. faq-scholarships)"
                value={cmsKey}
                onChange={(e) => setCmsKey(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-xs"
              />
              <select
                value={cmsCategory}
                onChange={(e) => setCmsCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-xs font-semibold"
              >
                <option value="faq">FAQ Entry</option>
                <option value="resource">Open Resource Publication</option>
              </select>
              <input
                type="text"
                required
                placeholder="Heading / Question"
                value={cmsTitle}
                onChange={(e) => setCmsTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm"
              />
              <textarea
                required
                rows={4}
                placeholder="Approved public content..."
                value={cmsBody}
                onChange={(e) => setCmsBody(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] p-3.5 text-sm"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-[#111827] py-2.5 text-xs font-semibold text-white hover:bg-[#2457C5]"
              >
                Publish Live Content
              </button>
            </form>
          </div>
        )}
      </section>
    </div>
  );
}
