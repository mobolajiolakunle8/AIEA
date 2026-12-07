"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Send, ShieldCheck } from "lucide-react";
import { useSite } from "./SiteProvider";

export function EnquiryForm({
  source,
  heading,
  subheading,
  defaultSubject = "",
  subjectLabel = "Subject",
  messagePlaceholder = "Share your institutional goals, questions, or cohort details...",
  submitLabel = "Send Message to AIEA Team",
}: {
  source: "contact" | "corporate_training" | "partnership" | "admissions_enquiry" | "student_support";
  heading: string;
  subheading: string;
  defaultSubject?: string;
  subjectLabel?: string;
  messagePlaceholder?: string;
  submitLabel?: string;
}) {
  const { user } = useSite();
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [subject, setSubject] = useState(defaultSubject);
  const [message, setMessage] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState(""); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [ticketCode, setTicketCode] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) {
      setSenderName((prev) => prev || user.name);
      setSenderEmail((prev) => prev || user.email);
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderName,
          senderEmail,
          source,
          subject,
          message,
          websiteUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to deliver your message.");
      } else {
        setTicketCode(data.ticketCode);
        setMessage("");
      }
    } catch {
      setError("Network error while sending message.");
    } finally {
      setSubmitting(false);
    }
  };

  if (ticketCode) {
    return (
      <div className="rounded-3xl border border-emerald-200 bg-white p-8 shadow-xs">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h3 className="font-heading mt-4 text-xl font-extrabold text-[#090D16]">
          Message Routed to AIEA Support Portal
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
          Thank you. Your enquiry has been logged securely inside the AIEA Admin Portal
          with reference{" "}
          <span className="font-bold tabular-nums text-[#090D16]">{ticketCode}</span>. Our
          team reviews all internal messages promptly.
        </p>
        <button
          type="button"
          onClick={() => setTicketCode(null)}
          className="mt-6 rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F4F6F9]"
        >
          Send Another Enquiry
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-3xl border border-slate-200 bg-white p-7 shadow-xs sm:p-8"
    >
      <div>
        <h2 className="font-heading text-xl font-extrabold text-[#090D16]">{heading}</h2>
        <p className="mt-1 text-xs leading-relaxed text-[#64748B]">{subheading}</p>
      </div>

      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        value={websiteUrl}
        onChange={(e) => setWebsiteUrl(e.target.value)}
        className="hidden"
        aria-hidden="true"
      />
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#111827]">
            Full Name
          </label>
          <input
            type="text"
            required
            value={senderName}
            onChange={(e) => setSenderName(e.target.value)}
            placeholder="Dr. / Ms. / Mr. Full Name"
            className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm focus:border-[#2457C5] focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#111827]">
            Portal / Institutional Email
          </label>
          <input
            type="email"
            required
            value={senderEmail}
            onChange={(e) => setSenderEmail(e.target.value)}
            placeholder="name@organization.org"
            className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm focus:border-[#2457C5] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-[#111827]">
          {subjectLabel}
        </label>
        <input
          type="text"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Concise summary of your enquiry"
          className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm focus:border-[#2457C5] focus:bg-white focus:outline-none"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-[#111827]">
          Details
        </label>
        <textarea
          required
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={messagePlaceholder}
          className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm focus:border-[#2457C5] focus:bg-white focus:outline-none"
        />
      </div>

      <div className="flex items-center gap-2 text-[11px] text-[#64748B]">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[#2457C5]" />
        <span>
          Internal AIEA Messaging: All submissions route directly into our verified Admin
          Portal without public email exposure.
        </span>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2457C5] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-60"
      >
        {submitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Send className="h-4 w-4" />
        )}
        <span>{submitLabel}</span>
      </button>
    </form>
  );
}
