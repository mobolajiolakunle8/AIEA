"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, Loader2, Play, RefreshCw, Building2, BarChart3, FileDown, ShieldCheck } from "lucide-react";

type Section = "analytics" | "exports" | "enterprise" | "system";

export function AdminOpsPanels() {
  const [section, setSection] = useState<Section>("analytics");
  const tabs: { id: Section; label: string; icon: React.ElementType }[] = [
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "exports", label: "CSV Exports", icon: FileDown },
    { id: "enterprise", label: "Enterprise & Vouchers", icon: Building2 },
    { id: "system", label: "Audit, Email & Jobs", icon: ShieldCheck },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSection(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                section === t.id ? "bg-[#111827] text-white" : "border border-slate-200 bg-white text-[#111827] hover:bg-[#F4F6F9]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>
      {section === "analytics" && <AnalyticsSection />}
      {section === "exports" && <ExportsSection />}
      {section === "enterprise" && <EnterpriseSection />}
      {section === "system" && <SystemSection />}
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6">
      <h3 className="font-heading text-sm font-extrabold text-[#090D16]">{title}</h3>
      <div className="mt-4 space-y-3">{children}</div>
    </div>
  );
}

function BarRow({ label, value, max, suffix = "" }: { label: string; value: number; max: number; suffix?: string }) {
  const pct = max > 0 ? Math.max(3, Math.round((value / max) * 100)) : 0;
  return (
    <div className="space-y-1">
      <div className="flex justify-between gap-3 text-xs">
        <span className="truncate font-medium text-[#111827]">{label}</span>
        <span className="shrink-0 tabular-nums text-[#64748B]">
          {value}
          {suffix}
        </span>
      </div>
      <div className="h-2 rounded-full bg-slate-100">
        <div className="h-2 rounded-full bg-[#2457C5]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

interface Analytics {
  totals: { students: number; enrolments: number; completions: number; revenueUsd: number };
  enrolmentsByMonth: { month: string; count: number }[];
  completionByProgramme: { code: string; title: string; enrolled: number; completed: number; avgProgress: number }[];
  countryDistribution: { country: string; count: number }[];
  quizPassRate: { attempts: number; passed: number; rate: number };
  revenueByProgramme: { code: string; revenueUsd: number }[];
  applicationsByStatus: { status: string; count: number }[];
}

function AnalyticsSection() {
  const [data, setData] = useState<Analytics | null>(null);
  useEffect(() => {
    fetch("/api/admin/analytics", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(setData);
  }, []);

  if (!data) {
    return (
      <div className="flex items-center gap-2 text-sm text-[#64748B]">
        <Loader2 className="h-4 w-4 animate-spin text-[#2457C5]" /> Loading analytics…
      </div>
    );
  }

  const maxMonth = Math.max(0, ...data.enrolmentsByMonth.map((m) => m.count));
  const maxCountry = Math.max(0, ...data.countryDistribution.map((c) => c.count));
  const maxRevenue = Math.max(0, ...data.revenueByProgramme.map((r) => r.revenueUsd));
  const maxEnrol = Math.max(0, ...data.completionByProgramme.map((p) => p.enrolled));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Students", value: data.totals.students },
          { label: "Enrolments", value: data.totals.enrolments },
          { label: "Completions", value: data.totals.completions },
          { label: "Confirmed revenue", value: `$${data.totals.revenueUsd.toLocaleString()}` },
        ].map((k) => (
          <div key={k.label} className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-[#64748B]">{k.label}</p>
            <p className="font-heading mt-1 text-2xl font-extrabold tabular-nums text-[#090D16]">{k.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Enrolments over time">
          {data.enrolmentsByMonth.length === 0 && <p className="text-xs text-[#64748B]">No enrolments yet.</p>}
          {data.enrolmentsByMonth.map((m) => (
            <BarRow key={m.month} label={m.month} value={m.count} max={maxMonth} />
          ))}
        </Card>
        <Card title="Completion by programme">
          {data.completionByProgramme.map((p) => (
            <div key={p.code} className="space-y-1">
              <BarRow label={`${p.code} · enrolled`} value={p.enrolled} max={maxEnrol} />
              <p className="text-[11px] text-[#64748B]">
                {p.completed} completed · average progress {p.avgProgress}%
              </p>
            </div>
          ))}
        </Card>
        <Card title="Learners by country">
          {data.countryDistribution.map((c) => (
            <BarRow key={c.country} label={c.country} value={c.count} max={maxCountry} />
          ))}
        </Card>
        <Card title="Revenue & quiz performance">
          {data.revenueByProgramme.length === 0 && <p className="text-xs text-[#64748B]">No revenue recorded yet.</p>}
          {data.revenueByProgramme.map((r) => (
            <BarRow key={r.code} label={r.code} value={r.revenueUsd} max={maxRevenue} suffix=" USD" />
          ))}
          <div className="rounded-xl bg-[#F4F6F9] p-3 text-xs">
            Quiz pass rate: <strong className="text-[#090D16]">{data.quizPassRate.rate}%</strong> across{" "}
            {data.quizPassRate.attempts} attempts ({data.quizPassRate.passed} passed)
          </div>
        </Card>
      </div>
    </div>
  );
}

function ExportsSection() {
  const exports = [
    { type: "applications", label: "Applications", note: "Admissions pipeline with status" },
    { type: "enrolments", label: "Enrolments", note: "Learner progress per programme" },
    { type: "certificates", label: "Certificates", note: "Issued credentials and verification IDs" },
    { type: "payments", label: "Payments", note: "Tuition and voucher transactions" },
    { type: "users", label: "Users", note: "Accounts, roles and countries" },
  ];
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {exports.map((e) => (
        <a
          key={e.type}
          href={`/api/admin/export?type=${e.type}`}
          className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 hover:border-[#2457C5]"
        >
          <div>
            <p className="font-heading text-sm font-bold text-[#090D16]">{e.label}</p>
            <p className="mt-1 text-xs text-[#64748B]">{e.note}</p>
          </div>
          <Download className="h-4 w-4 shrink-0 text-[#2457C5]" />
        </a>
      ))}
    </div>
  );
}

interface OrgVoucher {
  id: number;
  code: string;
  seatsTotal: number;
  seatsUsed: number;
  status: string;
  programmeCode: string;
  programmeTitle: string;
}
interface OrgMember {
  id: number;
  email: string;
  status: string;
  progressPercent: number | null;
  enrolmentStatus: string | null;
}
interface OrgView {
  id: number;
  name: string;
  contactEmail: string;
  country: string | null;
  vouchers: OrgVoucher[];
  members: OrgMember[];
}

function EnterpriseSection() {
  const [orgs, setOrgs] = useState<OrgView[]>([]);
  const [programmes, setProgrammes] = useState<{ id: number; code: string; title: string }[]>([]);
  const [notice, setNotice] = useState("");
  const [orgName, setOrgName] = useState("");
  const [orgContact, setOrgContact] = useState("");
  const [orgCountry, setOrgCountry] = useState("");
  const [orgOwner, setOrgOwner] = useState("");
  const [voucherOrg, setVoucherOrg] = useState<number>(0);
  const [voucherProg, setVoucherProg] = useState<number>(0);
  const [voucherSeats, setVoucherSeats] = useState("10");

  const load = useCallback(async () => {
    const [e, p] = await Promise.all([
      fetch("/api/enterprise", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/programmes?all=true", { cache: "no-store" }).then((r) => r.json()),
    ]);
    setOrgs(e.organizations || []);
    setProgrammes(p.programmes || []);
    if (!voucherProg && p.programmes?.[0]) setVoucherProg(p.programmes[0].id);
  }, [voucherProg]);

  useEffect(() => {
    load();
  }, [load]);

  const post = async (body: Record<string, unknown>) => {
    const res = await fetch("/api/enterprise", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    setNotice(res.ok ? "Saved." : data.error || "Something went wrong.");
    if (res.ok) await load();
  };

  const inputClass = "w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3 py-2.5 text-xs focus:border-[#2457C5] focus:outline-none";

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            post({ action: "create_org", name: orgName, contactEmail: orgContact, country: orgCountry, ownerEmail: orgOwner });
          }}
          className="space-y-3 rounded-3xl border border-slate-200 bg-white p-6"
        >
          <h3 className="font-heading text-sm font-extrabold text-[#090D16]">Register sponsor organisation</h3>
          <input required placeholder="Organisation name" value={orgName} onChange={(e) => setOrgName(e.target.value)} className={inputClass} />
          <input required type="email" placeholder="Contact email" value={orgContact} onChange={(e) => setOrgContact(e.target.value)} className={inputClass} />
          <input placeholder="Country" value={orgCountry} onChange={(e) => setOrgCountry(e.target.value)} className={inputClass} />
          <input type="email" placeholder="Sponsor's AIEA account email (optional)" value={orgOwner} onChange={(e) => setOrgOwner(e.target.value)} className={inputClass} />
          <button type="submit" className="w-full rounded-xl bg-[#111827] py-2.5 text-xs font-semibold text-white hover:bg-[#2457C5]">Create organisation</button>
        </form>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            post({ action: "create_voucher", orgId: voucherOrg, programmeId: voucherProg, seats: Number(voucherSeats) });
          }}
          className="space-y-3 rounded-3xl border border-slate-200 bg-white p-6"
        >
          <h3 className="font-heading text-sm font-extrabold text-[#090D16]">Issue seat voucher</h3>
          <select value={voucherOrg} onChange={(e) => setVoucherOrg(Number(e.target.value))} className={inputClass}>
            <option value={0}>Select organisation…</option>
            {orgs.map((o) => (
              <option key={o.id} value={o.id}>{o.name}</option>
            ))}
          </select>
          <select value={voucherProg} onChange={(e) => setVoucherProg(Number(e.target.value))} className={inputClass}>
            {programmes.map((p) => (
              <option key={p.id} value={p.id}>{p.code} — {p.title}</option>
            ))}
          </select>
          <input type="number" min={1} max={500} value={voucherSeats} onChange={(e) => setVoucherSeats(e.target.value)} className={inputClass} />
          <button type="submit" className="w-full rounded-xl bg-[#2457C5] py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]">Issue voucher</button>
        </form>
        {notice && <p className="text-xs font-semibold text-[#2457C5]">{notice}</p>}
      </div>

      <div className="space-y-4 lg:col-span-8">
        {orgs.length === 0 && <p className="rounded-2xl border border-slate-200 bg-white p-6 text-xs text-[#64748B]">No sponsor organisations yet.</p>}
        {orgs.map((o) => (
          <div key={o.id} className="rounded-3xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-heading text-base font-extrabold text-[#090D16]">{o.name}</p>
                <p className="text-xs text-[#64748B]">{o.contactEmail} {o.country ? `· ${o.country}` : ""}</p>
              </div>
              <span className="rounded-full bg-[#EEF3FD] px-3 py-1 text-[11px] font-bold text-[#2457C5]">{o.members.length} members</span>
            </div>
            <div className="mt-4 space-y-3">
              {o.vouchers.map((v) => (
                <div key={v.id} className="rounded-xl bg-[#F4F6F9] p-3 text-xs">
                  <div className="flex justify-between">
                    <span className="font-mono font-bold text-[#2457C5]">{v.code}</span>
                    <span className="tabular-nums text-[#64748B]">{v.seatsUsed}/{v.seatsTotal} seats used</span>
                  </div>
                  <p className="mt-1 text-[#111827]">{v.programmeCode} — {v.programmeTitle}</p>
                </div>
              ))}
            </div>
            {o.members.length > 0 && (
              <div className="mt-4 divide-y divide-slate-100 text-xs">
                {o.members.map((m) => (
                  <div key={m.id} className="flex flex-wrap justify-between gap-2 py-2">
                    <span className="text-[#111827]">{m.email}</span>
                    <span className="text-[#64748B]">{m.status === "active" ? `Progress ${m.progressPercent ?? 0}%` : "Invitation pending"}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

interface AuditRow {
  id: number;
  actorEmail: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
}
interface OutboxRow {
  id: number;
  toEmail: string;
  subject: string;
  provider: string;
  status: string;
  createdAt: string;
}

function SystemSection() {
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [outbox, setOutbox] = useState<OutboxRow[]>([]);
  const [chunks, setChunks] = useState(0);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const data = await fetch("/api/admin/system", { cache: "no-store" }).then((r) => r.json());
    setAudit(data.audit || []);
    setOutbox(data.outbox || []);
    setChunks(data.knowledgeChunks || 0);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (action: string) => {
    setBusy(action);
    setNotice("");
    try {
      const res = await fetch("/api/admin/system", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      setNotice(
        res.ok
          ? action === "run-reminders"
            ? `Reminders sent for ${data.sessionsReminded} session(s), ${data.notificationsSent} learner(s) notified.`
            : `Knowledge index rebuilt with ${data.chunks} chunks.`
          : data.error || "Action failed."
      );
      await load();
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => run("run-reminders")} disabled={busy !== ""} className="inline-flex items-center gap-2 rounded-xl bg-[#2457C5] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50">
          {busy === "run-reminders" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
          Run live-class reminders now
        </button>
        <button type="button" onClick={() => run("rebuild-index")} disabled={busy !== ""} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#111827] hover:border-[#2457C5] disabled:opacity-50">
          <RefreshCw className="h-3.5 w-3.5" />
          Rebuild AI knowledge index ({chunks} chunks)
        </button>
      </div>
      {notice && <p className="text-xs font-semibold text-[#2457C5]">{notice}</p>}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-6">
          <h3 className="font-heading text-sm font-extrabold text-[#090D16]">Audit trail (latest 100)</h3>
          <div className="mt-4 max-h-[460px] divide-y divide-slate-100 overflow-y-auto text-xs">
            {audit.length === 0 && <p className="text-[#64748B]">No audited actions yet.</p>}
            {audit.map((a) => (
              <div key={a.id} className="py-2.5">
                <p className="font-semibold text-[#090D16]">{a.action}</p>
                <p className="text-[#64748B]">
                  {a.actorEmail || "system"} · {a.entityType}{a.entityId ? ` #${a.entityId}` : ""} · {new Date(a.createdAt).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6">
          <h3 className="font-heading text-sm font-extrabold text-[#090D16]">Email outbox (latest 50)</h3>
          <div className="mt-4 max-h-[460px] divide-y divide-slate-100 overflow-y-auto text-xs">
            {outbox.length === 0 && <p className="text-[#64748B]">No email has been sent yet.</p>}
            {outbox.map((m) => (
              <div key={m.id} className="flex justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[#090D16]">{m.subject}</p>
                  <p className="truncate text-[#64748B]">{m.toEmail} · {new Date(m.createdAt).toLocaleString()}</p>
                </div>
                <span className={`h-fit shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${m.status === "sent" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                  {m.provider}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
