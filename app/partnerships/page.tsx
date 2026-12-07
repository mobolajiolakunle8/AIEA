import React from "react";
import { EnquiryForm } from "@/components/EnquiryForm";
import { Globe, Handshake, GraduationCap } from "lucide-react";
import { getSiteContentMap } from "@/lib/site-content";

export const metadata = {
  title: "Partnerships",
  description:
    "Partner with Artificial Intelligence Excellence Academy (AIEA) across university alliances, public-sector initiatives, and scholarship sponsorships.",
};

export const dynamic = "force-dynamic";

export default async function PartnershipsPage() {
  const site = await getSiteContentMap();
  return (
    <div className="bg-[#F4F6F9] pb-20">
      <section className="border-b border-slate-200 bg-white py-16">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-5 lg:col-span-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#2457C5]">
              Global Alliances
            </p>
            <h1 className="font-heading text-4xl font-extrabold text-[#090D16] sm:text-5xl">{site["partnerships.heroHeading"] || "Institutional &amp; Academic Partnerships"}</h1>
            <p className="text-base leading-relaxed text-[#64748B]">{site["partnerships.heroBody"] || "We collaborate with universities, research centers, technology ecosystems, and development institutions to expand high-rigour AI education and scholarship access worldwide."}</p>
          </div>
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-slate-200 shadow-xl">
              <img
                src="/images/campus-partnerships.jpg"
                alt="Senior African academic and industry leaders discussing partnership"
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-12 grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="space-y-5 lg:col-span-6">
          {[
            {
              icon: GraduationCap,
              title: "University & Polytechnic Curriculum Integration",
              body: "Integrate AIEA's applied machine learning, MLOps, and responsible AI modules as blended electives alongside campus instruction.",
            },
            {
              icon: Globe,
              title: "Public Sector & Policy Capacity Building",
              body: "Equip ministries, regulators, and municipal agencies with practical AI procurement, governance, and evaluation capability.",
            },
            {
              icon: Handshake,
              title: "Scholarship & Talent Fellowship Sponsorships",
              body: "Sponsor merit-based seats for emerging engineers, researchers, and female technologists across underrepresented regions.",
            },
          ].map((p) => (
            <div
              key={p.title}
              className="flex items-start gap-4 rounded-3xl border border-slate-200 bg-white p-6"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF3FD] text-[#2457C5]">
                <p.icon className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-heading text-lg font-bold text-[#090D16]">
                  {p.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">{p.body}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-6">
          <EnquiryForm
            source="partnership"
            heading="Propose an Institutional Partnership"
            subheading="All partnership proposals are reviewed directly by the AIEA Provost & Partnerships Office inside our centralized portal."
            defaultSubject="Institutional Partnership Proposal"
            subjectLabel="Institution / Alliance Focus"
            messagePlaceholder="Describe your university, public agency, or ecosystem organization and the partnership model you envision..."
            submitLabel="Send Partnership Proposal"
          />
        </div>
      </section>
    </div>
  );
}
