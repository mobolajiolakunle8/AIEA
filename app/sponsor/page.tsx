import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { SponsorClient } from "@/components/SponsorClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Sponsor Portal",
  description: "Manage sponsored AIEA seats, invite team members and track their progress.",
};

export default async function SponsorPage() {
  await ensureSeeded();
  const session = await getSessionUser();
  if (!session) redirect("/login?redirect=/sponsor");

  return (
    <div className="bg-[#F4F6F9] pb-20">
      <section className="border-b border-slate-200 bg-white py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#2457C5]">Enterprise & Sponsorship</p>
          <h1 className="font-heading mt-2 text-4xl font-extrabold text-[#090D16]">Sponsor Portal</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#64748B]">
            Track sponsored seats, invite team members by email and follow how each learner progresses through the programme.
          </p>
        </div>
      </section>
      <section className="mx-auto mt-10 max-w-6xl px-4 sm:px-6 lg:px-8">
        <SponsorClient />
      </section>
    </div>
  );
}
