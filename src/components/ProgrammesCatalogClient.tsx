"use client";

import React, { useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { ProgrammeCard, ProgrammeCardItem } from "./ProgrammeCard";

interface FacultyOption {
  slug: string;
  shortName: string;
}

export function ProgrammesCatalogClient({
  initialProgrammes,
  faculties,
  initialFaculty = "",
  initialTier = "",
}: {
  initialProgrammes: ProgrammeCardItem[];
  faculties: FacultyOption[];
  initialFaculty?: string;
  initialTier?: string;
}) {
  const [search, setSearch] = useState("");
  const [facultyFilter, setFacultyFilter] = useState(initialFaculty);
  const [modeFilter, setModeFilter] = useState("");
  const [tierFilter, setTierFilter] = useState(initialTier);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialProgrammes.filter((p) => {
      if (facultyFilter && p.faculty?.slug !== facultyFilter) return false;
      if (modeFilter && p.deliveryMode.toLowerCase() !== modeFilter.toLowerCase()) {
        return false;
      }
      if (tierFilter === "free" && !p.isFree) return false;
      if (tierFilter === "paid" && p.isFree) return false;
      if (q) {
        const hay =
          `${p.title} ${p.subtitle} ${p.code} ${p.level} ${p.faculty?.shortName || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [initialProgrammes, search, facultyFilter, modeFilter, tierFilter]);

  const clearAll = () => {
    setSearch("");
    setFacultyFilter("");
    setModeFilter("");
    setTierFilter("");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Search & Filters Bar */}
      <div className="mb-10 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#64748B]" />
            <input
              type="text"
              placeholder="Search programmes, codes (e.g. AIEA-301), or topics..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] py-2.5 pl-10 pr-4 text-sm text-[#090D16] focus:border-[#2457C5] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by faculty"
              value={facultyFilter}
              onChange={(e) => setFacultyFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm font-medium text-[#111827] focus:border-[#2457C5] focus:bg-white focus:outline-none"
            >
              <option value="">All Faculties</option>
              {faculties.map((f) => (
                <option key={f.slug} value={f.slug}>
                  {f.shortName}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by delivery mode"
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm font-medium text-[#111827] focus:border-[#2457C5] focus:bg-white focus:outline-none"
            >
              <option value="">All Modes</option>
              <option value="Self-Paced">Self-Paced</option>
              <option value="Instructor-Led">Instructor-Led</option>
              <option value="Hybrid">Hybrid</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by pricing tier"
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm font-medium text-[#111827] focus:border-[#2457C5] focus:bg-white focus:outline-none"
            >
              <option value="">Free &amp; Paid</option>
              <option value="free">Free Introductory</option>
              <option value="paid">Paid Professional</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-[#64748B]">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#2457C5]" />
            <span>
              Showing <strong className="text-[#090D16]">{filtered.length}</strong> of{" "}
              {initialProgrammes.length} programmes
            </span>
          </div>

          {(search || facultyFilter || modeFilter || tierFilter) && (
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex items-center gap-1 font-semibold text-[#2457C5] hover:underline"
            >
              <X className="h-3.5 w-3.5" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <p className="font-heading text-lg font-bold text-[#090D16]">
            No programmes match your selected filters
          </p>
          <p className="mt-2 text-sm text-[#64748B]">
            Try clearing your search keyword or switching delivery mode filters.
          </p>
          <button
            type="button"
            onClick={clearAll}
            className="mt-5 rounded-xl bg-[#111827] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2457C5]"
          >
            View All Programmes
          </button>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((prog) => (
            <ProgrammeCard key={prog.id} programme={prog} />
          ))}
        </div>
      )}
    </div>
  );
}
