import React from "react";
import { db } from "@/db";
import { cmsContent } from "@/db/schema";
import { eq } from "drizzle-orm";
import { ensureSeeded } from "@/lib/seed";
import { FaqClient } from "@/components/FaqClient";
import { getSiteContentMap } from "@/lib/site-content";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "FAQ",
  description:
    "Answers to common questions about AIEA admissions, self-paced & instructor-led programmes, fees, course communities, and credential transparency.",
};

export default async function FaqPage() {
  await ensureSeeded();
  const site = await getSiteContentMap();
  const rows = await db
    .select()
    .from(cmsContent)
    .where(eq(cmsContent.category, "faq"));

  const items = rows.map((r) => ({
    id: r.id,
    key: r.key,
    title: r.title,
    content: r.content,
    section: ((r.metadata || {}) as Record<string, string>).section || "General",
  }));

  return (
    <div className="bg-[#F4F6F9] pb-16">
      <section className="border-b border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#2457C5]">
            Institutional Help Center
          </p>
          <h1 className="font-heading mt-2 text-4xl font-extrabold text-[#090D16]">{site["faq.heroHeading"] || "Frequently Asked Questions"}</h1>
          <p className="mt-3 text-base text-[#64748B]">{site["faq.heroBody"] || "Clear, transparent answers managed directly by the AIEA Academic Administration."}</p>
        </div>
      </section>

      <FaqClient items={items} />
    </div>
  );
}
