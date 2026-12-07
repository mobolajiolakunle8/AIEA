import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { AdminContentPanels } from "@/components/AdminContentPanels";

export const dynamic = "force-dynamic";

export default async function AdminContentPage() {
  await ensureSeeded();
  const session = await getSessionUser();
  if (!session) redirect("/login?redirect=/admin/content");
  if (session.role !== "admin") redirect("/dashboard");

  return (
    <div className="bg-[#F4F6F9] pb-20">
      <section className="border-b border-slate-200 bg-[#090D16] py-10 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-400">AIEA Content Management</p>
          <h1 className="font-heading mt-1 text-3xl font-extrabold">Tutors, Certificates &amp; Website</h1>
          <Link href="/admin" className="mt-4 inline-block text-xs font-semibold text-slate-300 hover:text-white">
            ← Back to Admin Portal
          </Link>
        </div>
      </section>
      <section className="mx-auto mt-8 max-w-7xl px-4 sm:px-6 lg:px-8">
        <AdminContentPanels />
      </section>
    </div>
  );
}
