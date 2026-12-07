import React from "react";
import Link from "next/link";
import { ShieldCheck, Globe, BookOpen, Award, ArrowRight } from "lucide-react";
import { getSiteContentMap } from "@/lib/site-content";

export const metadata = {
  title: "About AIEA",
  description:
    "Learn about Artificial Intelligence Excellence Academy (AIEA), our global online-first academic ethos, leadership, and credential transparency.",
};

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const site = await getSiteContentMap();
  return (
    <div className="bg-[#F4F6F9]">
      {/* Hero */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-5 lg:col-span-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#2457C5]">
              About Artificial Intelligence Excellence Academy
            </p>
            <h1 className="font-heading text-4xl font-extrabold text-[#090D16] sm:text-5xl">{site["about.heroHeading"] || "LEARN. MASTER. EXCEL."}</h1>
            <p className="text-base leading-relaxed text-[#64748B]">
              Founded as a global, online-first institution, Artificial Intelligence
              Excellence Academy (AIEA) exists to bridge the divide between rapid AI
              innovation and disciplined, accessible professional education.
            </p>
            <p className="text-sm leading-relaxed text-[#64748B]">
              From free open-access introductory courses to intensive applied engineering
              diplomas and executive strategy tracks, AIEA serves ambitious learners across
              Africa, Europe, the Americas, and Asia with uncompromising clarity and
              academic rigour.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/programmes"
                className="inline-flex items-center gap-2 rounded-xl bg-[#2457C5] px-5 py-3 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                <span>Explore Programmes</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/faculties"
                className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-xs font-semibold text-[#111827] hover:bg-[#F4F6F9]"
              >
                Meet Our Faculties
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
              <img
                src="/images/about-founders.jpg"
                alt="AIEA Academic Governance and Faculty Leadership Team"
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Core Institutional Values */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Globe,
              title: "Online-First Global Reach",
              body: "Built from the ground up for seamless remote learning across time zones, bandwidth profiles, and international currencies.",
            },
            {
              icon: BookOpen,
              title: "Substance Over Hype",
              body: "Curricula emphasize verifiable engineering baselines, mathematical intuition, governance discipline, and real workplace outputs.",
            },
            {
              icon: ShieldCheck,
              title: "Transparent Credentials",
              body: "Every completed certificate carries a unique public verification ID. Formal accreditation pathways remain under active evaluation.",
            },
            {
              icon: Award,
              title: "Private Cohort Communities",
              body: "Peer mentorship and direct faculty interaction inside structured programme communities unlocked upon admission.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-6"
            >
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF3FD] text-[#2457C5]">
                <item.icon className="h-5 w-5" />
              </div>
              <h3 className="font-heading text-base font-bold text-[#090D16]">
                {item.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#64748B]">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Academic Leadership & Accreditation Disclosure */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 sm:p-12">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-bold uppercase tracking-widest text-[#2457C5]">
                Governance &amp; Credential Integrity
              </p>
              <h2 className="font-heading text-2xl font-extrabold text-[#090D16] sm:text-3xl">
                Our Commitment to Transparent Academic Standards
              </h2>
              <p className="text-sm leading-relaxed text-[#64748B]">
                Artificial Intelligence Excellence Academy issues transparent, verifiable
                Certificates of Completion and Applied Diplomas recognizing mastery of
                assessed coursework, quizzes, and capstone projects.
              </p>
              <p className="text-sm leading-relaxed text-[#64748B]">
                <strong>Accreditation Posture:</strong> AIEA operates with strict honesty
                toward students and employers. While our curriculum design and faculty
                review follow rigorous international higher-education practices,{" "}
                <span className="font-semibold text-[#111827]">
                  AIEA does not claim formal state or university accreditation at this stage;
                  formal institutional accreditation pathways remain under active evaluation.
                </span>
              </p>
            </div>
            <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-slate-200 bg-[#F4F6F9] p-6">
              <div className="space-y-3">
                <h3 className="font-heading text-base font-bold text-[#090D16]">
                  Verify Any AIEA Credential
                </h3>
                <p className="text-xs leading-relaxed text-[#64748B]">
                  Employers, admissions committees, and institutions can verify any issued
                  AIEA Certificate instantaneously using its unique verification ID.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-2">
                <Link
                  href="/verify"
                  className="rounded-xl bg-[#111827] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2457C5]"
                >
                  Open Verification Registry
                </Link>
                <Link
                  href="/contact"
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#111827] hover:bg-slate-50"
                >
                  Message Academic Office
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
