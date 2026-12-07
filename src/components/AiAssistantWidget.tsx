"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Bot,
  X,
  Send,
  ArrowUpRight,
  Headphones,
  Loader2,
  Sparkles,
} from "lucide-react";
import { useSite } from "./SiteProvider";

interface ChatMessage {
  role: "assistant" | "user";
  text: string;
  suggestions?: { label: string; href: string }[];
  sources?: { title: string; sourceType: string; linkUrl: string }[];
}

export function AiAssistantWidget() {
  const { user } = useSite();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [escalateMode, setEscalateMode] = useState(false);
  const [escName, setEscName] = useState("");
  const [escEmail, setEscEmail] = useState("");
  const [escNote, setEscNote] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Hello — I am the AIEA Support Assistant. Ask me about our free and paid AI programmes, admissions, course communities, fees, learning modes, or certificate verification.",
      suggestions: [
        { label: "Free Introductory Courses", href: "/programmes?tier=free" },
        { label: "Apply for Admissions", href: "/admissions" },
      ],
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, escalateMode]);

  useEffect(() => {
    if (user) {
      setEscName(user.name);
      setEscEmail(user.email);
    }
  }, [user]);

  const quickPrompts = [
    "Which free courses can I start today?",
    "How do course communities work?",
    "Are AIEA certificates accredited?",
    "Compare self-paced vs instructor-led",
  ];

  const sendMessage = async (textToSend?: string) => {
    const query = (textToSend ?? input).trim();
    if (!query || loading) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: query }]);
    setLoading(true);

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: query }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text:
            data.reply ||
            "I could not retrieve that detail. You can escalate directly to our Admin Support Team below.",
          suggestions: data.suggestions || [],
          sources: data.sources || [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "Connection interrupted. Please try again or escalate directly to AIEA Academic Support.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const submitEscalation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!escNote.trim() || loading) return;
    setLoading(true);
    try {
      const transcript = [
        ...messages.slice(-4).map((m) => `${m.role.toUpperCase()}: ${m.text}`),
        `USER ESCALATION NOTE: ${escNote}`,
      ].join("\n\n");

      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "escalate",
          name: escName || "Website Visitor",
          email: escEmail || "portal-inquiry@aiea.internal",
          transcript,
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text:
            data.reply ||
            "Your enquiry has been escalated to the AIEA Support Team.",
          suggestions: [{ label: "View Contact Desk", href: "/contact" }],
        },
      ]);
      setEscNote("");
      setEscalateMode(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="no-print fixed bottom-5 right-5 z-50">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="group flex items-center gap-2.5 rounded-full bg-[#111827] px-4 py-3 text-sm font-semibold text-white shadow-2xl ring-1 ring-white/10 transition hover:bg-[#2457C5]"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2457C5] text-white group-hover:bg-white group-hover:text-[#2457C5]">
            <Sparkles className="h-4 w-4" />
          </span>
          <span>Ask AIEA Assistant</span>
        </button>
      ) : (
        <div className="flex h-[540px] w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between bg-[#111827] px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#2457C5]">
                <Bot className="h-4 w-4 text-white" />
              </div>
              <div>
                <p className="font-heading text-sm font-bold leading-tight">
                  AIEA Support Assistant
                </p>
                <p className="text-[11px] text-slate-300">
                  Grounded Institutional Guidance
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
              className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 space-y-3 overflow-y-auto bg-[#F4F6F9] p-4"
          >
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${
                  m.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.role === "user"
                      ? "bg-[#2457C5] text-white"
                      : "border border-slate-200 bg-white text-[#111827] shadow-xs"
                  }`}
                >
                  {m.text}
                </div>
                {m.sources && m.sources.length > 0 && (
                  <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px] text-[#64748B]">
                    <span className="font-semibold">Grounded Sources:</span>
                    {m.sources.map((src) => (
                      <Link
                        key={src.title}
                        href={src.linkUrl}
                        onClick={() => setOpen(false)}
                        className="rounded bg-white px-1.5 py-0.5 font-medium text-[#2457C5] border border-slate-200 hover:underline"
                      >
                        {src.title}
                      </Link>
                    ))}
                  </div>
                )}
                {m.suggestions && m.suggestions.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {m.suggestions.map((s) => (
                      <Link
                        key={s.href + s.label}
                        href={s.href}
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#2457C5]/30 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#2457C5] hover:bg-[#EEF3FD]"
                      >
                        <span>{s.label}</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-[#64748B]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2457C5]" />
                <span>Checking approved AIEA records...</span>
              </div>
            )}

            {/* Quick Prompts */}
            {messages.length <= 2 && !escalateMode && (
              <div className="pt-1">
                <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                  Common Questions
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {quickPrompts.map((qp) => (
                    <button
                      key={qp}
                      type="button"
                      onClick={() => sendMessage(qp)}
                      className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-left text-[11px] font-medium text-[#111827] hover:border-[#2457C5] hover:text-[#2457C5]"
                    >
                      {qp}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Escalation Form */}
            {escalateMode && (
              <form
                onSubmit={submitEscalation}
                className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#111827]">
                    Escalate to AIEA Support Team
                  </span>
                  <button
                    type="button"
                    onClick={() => setEscalateMode(false)}
                    className="text-[11px] text-[#64748B]"
                  >
                    Cancel
                  </button>
                </div>
                <input
                  type="text"
                  required
                  placeholder="Your full name"
                  value={escName}
                  onChange={(e) => setEscName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#2457C5] focus:outline-none"
                />
                <input
                  type="email"
                  required
                  placeholder="Your email for internal response tracking"
                  value={escEmail}
                  onChange={(e) => setEscEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#2457C5] focus:outline-none"
                />
                <textarea
                  required
                  rows={2}
                  placeholder="Describe your admissions, fee, or technical support question..."
                  value={escNote}
                  onChange={(e) => setEscNote(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#2457C5] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-[#111827] py-2 text-xs font-semibold text-white hover:bg-[#2457C5]"
                >
                  Send Directly to Admin Support
                </button>
              </form>
            )}
          </div>

          {/* Footer Bar */}
          <div className="border-t border-slate-200 bg-white p-3">
            {!escalateMode && (
              <div className="mb-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setEscalateMode(true)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#2457C5] hover:underline"
                >
                  <Headphones className="h-3.5 w-3.5" />
                  <span>Escalate to Admin Support Team</span>
                </button>
                <Link
                  href="/faq"
                  onClick={() => setOpen(false)}
                  className="text-[11px] font-medium text-[#64748B] hover:text-[#111827]"
                >
                  Browse FAQs
                </Link>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                placeholder="Ask about programmes, admissions, fees..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className="flex-1 rounded-xl border border-slate-200 bg-[#F4F6F9] px-3 py-2 text-xs text-[#090D16] focus:border-[#2457C5] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2457C5] text-white transition hover:bg-[#1D4ED8] disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
