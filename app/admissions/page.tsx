import React from "react";
import { db } from "@/db";
import { programmes } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { ensureSeeded } from "@/lib/seed";
import { AdmissionsClient } from "@/components/AdmissionsClient";
import { EnquiryForm } from "@/components/EnquiryForm";
import { Calendar, CheckCircle2, Users } from "lucide-react";
import { getSiteContentMap } from "@/lib/site-content";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admissions",
  description:
    "Apply to AIEA programmes globally. Submitting your application automatically unlocks your dedicated programme student community.",
};

export default async function AdmissionsPage({
  searchParams,
}: {
  searchParams: Promise<{ programme?: string }>;
}) {
  await ensureSeeded();
  const site = await getSiteContentMap();
  const params = await searchParams;
  const allProgrammes = await db
    .select({
      id: programmes.id,
      slug: programmes.slug,
      code: programmes.code,
      title: programmes.title,
      deliveryMode: programmes.deliveryMode,
      priceUsd: programmes.priceUsd,
      isFree: programmes.isFree,
      nextCohortDate: programmes.nextCohortDate,
    })
    .from(programmes)
    .where(eq(programmes.published, true))
    .orderBy(asc(programmes.id));

  return (
    <div className="bg-[#F4F6F9] pb-20">
      <section className="border-b border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#2457C5]">
            Global Admissions
          </p>
          <h1 className="font-heading mt-2 text-4xl font-extrabold text-[#090D16]">{site["admissions.heroHeading"] || "Admissions &amp; Cohort Entry"}</h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#64748B]">{site["admissions.heroBody"] || "AIEA welcomes ambitious learners worldwide. Apply online in minutes—every accepted applicant gains immediate membership in their programme&apos;s private course community."}</p>
        </div>
      </section>

      <section className="mx-auto mt-12 grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="space-y-8 lg:col-span-7">
          <AdmissionsClient
            programmes={allProgrammes}
            initialSlug={params.programme || ""}
          />
        </div>

        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-3xl border border-slate-200 bg-white p-7">
            <h3 className="font-heading text-lg font-extrabold text-[#090D16]">
              How AIEA Admissions Works
            </h3>
            <ul className="mt-4 space-y-4 text-xs leading-relaxed text-[#64748B]">
              <li className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2457C5]" />
                <div>
                  <strong className="block text-[#090D16]">1. Submit Application</strong>
                  Select your target programme, preferred delivery mode, and learning goals.
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#2457C5]" />
                <div>
                  <strong className="block text-[#090D16]">
                    2. Automatic Course Community Access
                  </strong>
                  Immediately after submission, you enter your cohort&apos;s private discussion
                  and announcement space.
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#2457C5]" />
                <div>
                  <strong className="block text-[#090D16]">
                    3. Enrol &amp; Start Learning
                  </strong>
                  Free courses open immediately; paid cohorts confirm instantly upon card or
                  corporate invoice checkout.
                </div>
              </li>
            </ul>
          </div>

          <EnquiryForm
            source="admissions_enquiry"
            heading="Admissions Enquiry"
            subheading="Have a question about prerequisites, cohort schedules, or employer sponsorship? Send an internal enquiry to our Admissions Office."
            defaultSubject="Admissions Guidance Enquiry"
            submitLabel="Send Admissions Enquiry"
          />
        </div>
      </section>
    </div>
  );
}
