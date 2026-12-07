import React from "react";
import { EnquiryForm } from "@/components/EnquiryForm";
import { CheckCircle2, Building2, Users, Layers } from "lucide-react";
import { getSiteContentMap } from "@/lib/site-content";

export const metadata = {
  title: "Corporate Training",
  description:
    "Enterprise AI upskilling, custom technical cohorts, and executive board briefings by Artificial Intelligence Excellence Academy (AIEA).",
};

export const dynamic = "force-dynamic";

export default async function CorporateTrainingPage() {
  const site = await getSiteContentMap();
  return (
    <div className="bg-[#F4F6F9] pb-20">
      <section className="border-b border-slate-200 bg-white py-16">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-5 lg:col-span-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#2457C5]">
              Enterprise Solutions
            </p>
            <h1 className="font-heading text-4xl font-extrabold text-[#090D16] sm:text-5xl">{site["corporate.heroHeading"] || "Workforce AI Capability Built Around Measurable ROI."}</h1>
            <p className="text-base leading-relaxed text-[#64748B]">{site["corporate.heroBody"] || "AIEA partners with financial institutions, telecommunications operators, healthcare groups, and technology enterprises to deliver structured private cohorts tailored to your domain, stack, and regulatory posture."}</p>
          </div>
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-slate-200 shadow-xl">
              <img
                src="/images/corporate-training.jpg"
                alt="African enterprise professionals in an executive AI workshop"
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-12 grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="space-y-6 lg:col-span-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-8">
            <h2 className="font-heading text-2xl font-extrabold text-[#090D16]">
              Enterprise Delivery Tracks
            </h2>
            <div className="mt-6 space-y-5">
              {[
                {
                  icon: Building2,
                  title: "Executive & Board Briefings (1–2 Days)",
                  desc: "Build-vs-buy capital allocation, risk governance, and operational productivity frameworks for C-suite and board committees.",
                },
                {
                  icon: Layers,
                  title: "Applied Engineering & MLOps Cohorts (6–12 Weeks)",
                  desc: "Private team cohorts in Python, grounded RAG systems, evaluation harnesses, and production deployment tailored to internal datasets.",
                },
                {
                  icon: Users,
                  title: "Organization-Wide Responsible AI Literacy",
                  desc: "Scalable self-paced + live clinic licensing for 50 to 5,000+ staff with completion analytics and verified certificates.",
                },
              ].map((track) => (
                <div
                  key={track.title}
                  className="flex items-start gap-4 rounded-2xl border border-slate-100 bg-[#F4F6F9] p-4"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF3FD] text-[#2457C5]">
                    <track.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-heading text-sm font-bold text-[#090D16]">
                      {track.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                      {track.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <ul className="mt-6 space-y-2 border-t border-slate-100 pt-5 text-xs text-[#111827]">
              {[
                "Dedicated private cohort community isolated to your organization",
                "Custom capstone projects aligned to active internal business initiatives",
                "Cohort progress reporting and verifiable team completion credentials",
              ].map((b) => (
                <li key={b} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#2457C5]" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="lg:col-span-6">
          <EnquiryForm
            source="corporate_training"
            heading="Request a Corporate Training Proposal"
            subheading="Share your team size, functional roles, and target timeline. Your request routes directly into the AIEA Admin Operations Portal."
            defaultSubject="Corporate Cohort Training Proposal"
            subjectLabel="Organization & Proposal Title"
            messagePlaceholder="Include approximate headcount, technical vs. leadership roles, preferred start quarter, and key objectives..."
            submitLabel="Submit Corporate Enquiry"
          />
        </div>
      </section>
    </div>
  );
}
