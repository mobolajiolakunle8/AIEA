"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search, ChevronDown } from "lucide-react";

interface FaqItem {
  id: number;
  key: string;
  title: string;
  content: string;
  section: string;
}

export function FaqClient({ items }: { items: FaqItem[] }) {
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<number | null>(items[0]?.id ?? null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.content.toLowerCase().includes(q) ||
        i.section.toLowerCase().includes(q)
    );
  }, [items, search]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="relative mb-8">
        <Search className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-[#64748B]" />
        <input
          type="text"
          placeholder="Search answers about admissions, fees, communities, or accreditation..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 text-sm text-[#090D16] shadow-xs focus:border-[#2457C5] focus:outline-none"
        />
      </div>

      <div className="space-y-3">
        {filtered.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div
              key={item.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
            >
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : item.id)}
                className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
              >
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#2457C5]">
                    {item.section}
                  </span>
                  <h3 className="font-heading mt-0.5 text-base font-bold text-[#090D16]">
                    {item.title}
                  </h3>
                </div>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-[#64748B] transition ${
                    isOpen ? "rotate-180 text-[#2457C5]" : ""
                  }`}
                />
              </button>
              {isOpen && (
                <div className="border-t border-slate-100 px-6 py-4 text-sm leading-relaxed text-[#64748B]">
                  {item.content}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 text-center">
        <p className="text-sm font-semibold text-[#090D16]">
          Need more specific guidance?
        </p>
        <p className="mt-1 text-xs text-[#64748B]">
          Use our floating AI Support Assistant or message the AIEA Academic Support Desk.
        </p>
        <Link
          href="/contact"
          className="mt-4 inline-block rounded-xl bg-[#111827] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2457C5]"
        >
          Contact Support Desk
        </Link>
      </div>
    </div>
  );
}
