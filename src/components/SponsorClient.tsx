"use client";

import React, { useEffect, useState } from "react";
import { Loader2, Mail, Users, Ticket } from "lucide-react";

interface Voucher {
  id: number;
  code: string;
  seatsTotal: number;
  seatsUsed: number;
  status: string;
  programmeCode: string;
  programmeTitle: string;
}
interface Member {
  id: number;
  email: string;
  status: string;
  progressPercent: number | null;
  enrolmentStatus: string | null;
}
interface Org {
  id: number;
  name: string;
  country: string | null;
  vouchers: Voucher[];
  members: Member[];
}

const EMAIL_PATTERN = /[^\s,;]+@[^\s,;]+\.[^\s,;]+/g;

export function SponsorClient() {
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [loading, setLoading] = useState(true);
  const [voucherId, setVoucherId] = useState<number>(0);
  const [emailText, setEmailText] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const res = await fetch("/api/enterprise", { cache: "no-store" });
    const data = await res.json();
    const list: Org[] = data.organizations || [];
    setOrgs(list);
    if (!voucherId && list[0]?.vouchers[0]) setVoucherId(list[0].vouchers[0].id);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const importFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setEmailText((prev) => (prev ? `${prev}\n${text}` : text));
    e.target.value = "";
  };

  const invite = async (e: React.FormEvent) => {
    e.preventDefault();
    const emails = Array.from(new Set((emailText.match(EMAIL_PATTERN) || []).map((x) => x.toLowerCase())));
    if (emails.length === 0) {
      setNotice("Add at least one valid email address.");
      return;
    }
    const org = orgs.find((o) => o.vouchers.some((v) => v.id === voucherId));
    if (!org) return;
    setBusy(true);
    setNotice("");
    try {
      const res = await fetch("/api/enterprise", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "invite", orgId: org.id, voucherId, emails }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(data.error || "Invitations could not be sent.");
      } else {
        setNotice(`${data.invited} invitation(s) sent.${data.skipped?.length ? ` Skipped ${data.skipped.length} (duplicate or invalid).` : ""}`);
        setEmailText("");
        await load();
      }
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-[#64748B]">
        <Loader2 className="h-4 w-4 animate-spin text-[#2457C5]" /> Loading sponsor dashboard…
      </div>
    );
  }

  if (orgs.length === 0) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center">
        <p className="font-heading text-lg font-bold text-[#090D16]">No sponsor organisation is linked to this account</p>
        <p className="mt-2 text-sm text-[#64748B]">Ask AIEA admissions to register your organisation and link your account as its sponsor.</p>
      </div>
    );
  }

  const allVouchers = orgs.flatMap((o) => o.vouchers);

  return (
    <div className="space-y-8">
      {orgs.map((org) => (
        <div key={org.id} className="space-y-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#2457C5]">Sponsor organisation</p>
            <h2 className="font-heading text-2xl font-extrabold text-[#090D16]">{org.name}</h2>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {org.vouchers.map((v) => {
              const pct = v.seatsTotal ? Math.round((v.seatsUsed / v.seatsTotal) * 100) : 0;
              return (
                <div key={v.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#2457C5]">
                    <Ticket className="h-3.5 w-3.5" />
                    <span className="font-mono">{v.code}</span>
                  </div>
                  <p className="mt-2 text-sm font-bold text-[#090D16]">{v.programmeCode} — {v.programmeTitle}</p>
                  <div className="mt-3 h-2 rounded-full bg-slate-100">
                    <div className="h-2 rounded-full bg-[#2457C5]" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-1 text-[11px] text-[#64748B]">{v.seatsUsed} of {v.seatsTotal} seats claimed</p>
                </div>
              );
            })}
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2 text-sm font-bold text-[#090D16]">
              <Users className="h-4 w-4 text-[#2457C5]" />
              <span>Team members ({org.members.length})</span>
            </div>
            {org.members.length === 0 ? (
              <p className="mt-3 text-xs text-[#64748B]">No invitations yet.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[#64748B]">
                    <tr>
                      <th className="py-2 font-semibold">Email</th>
                      <th className="py-2 font-semibold">Status</th>
                      <th className="py-2 font-semibold">Course progress</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {org.members.map((m) => (
                      <tr key={m.id}>
                        <td className="py-2.5 text-[#111827]">{m.email}</td>
                        <td className="py-2.5">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${m.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>
                            {m.status === "active" ? "Joined" : "Invited"}
                          </span>
                        </td>
                        <td className="py-2.5 tabular-nums text-[#111827]">
                          {m.progressPercent !== null ? `${m.progressPercent}%${m.enrolmentStatus === "completed" ? " · completed" : ""}` : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ))}

      {allVouchers.length > 0 && (
        <form onSubmit={invite} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2 text-sm font-bold text-[#090D16]">
            <Mail className="h-4 w-4 text-[#2457C5]" />
            <span>Invite team members</span>
          </div>
          <select value={voucherId} onChange={(e) => setVoucherId(Number(e.target.value))} className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm">
            {allVouchers.map((v) => (
              <option key={v.id} value={v.id}>{v.programmeCode} — {v.code} ({v.seatsTotal - v.seatsUsed} seats left)</option>
            ))}
          </select>
          <textarea
            rows={4}
            value={emailText}
            onChange={(e) => setEmailText(e.target.value)}
            placeholder="Paste email addresses separated by commas, semicolons or new lines"
            className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] p-3.5 text-sm focus:border-[#2457C5] focus:bg-white focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="cursor-pointer text-xs font-semibold text-[#2457C5] hover:underline">
              Import a CSV or text file
              <input type="file" accept=".csv,.txt" className="hidden" onChange={importFile} />
            </label>
            <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-[#2457C5] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50">
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Send voucher invitations
            </button>
          </div>
          {notice && <p className="text-xs font-semibold text-[#2457C5]">{notice}</p>}
        </form>
      )}
    </div>
  );
}
