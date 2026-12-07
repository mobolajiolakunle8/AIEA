import React from "react";
import Link from "next/link";
import { EnquiryForm } from "@/components/EnquiryForm";
import { ShieldCheck, MessageSquare, HelpCircle, Award } from "lucide-react";
import { getSiteContentMap } from "@/lib/site-content";

export const metadata = {
  title: "Contact & Institutional Support",
  description:
    "Reach AIEA Admissions, Student Support, Corporate Training, and Technical Assistance securely inside our centralized messaging portal.",
};

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const site = await getSiteContentMap();
  return (
    <div className="bg-[#F4F6F9] pb-20">
      <section className="border-b border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#2457C5]">
            Centralised Communications
          </p>
          <h1 className="font-heading mt-2 text-4xl font-extrabold text-[#090D16]">{site["contact.heroHeading"] || "AIEA Institutional Support Desk"}</h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#64748B]">{site["contact.heroBody"] || "To protect learner privacy and guarantee auditable response tracking, all communication with AIEA happens securely within the website and routes directly to our Admin &amp; Academic Operations Portal."}</p>
        </div>
      </section>

      <section className="mx-auto mt-12 grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-7">
          <EnquiryForm
            source="contact"
            heading="Send a Direct Message to AIEA"
            subheading="Every submission creates a tracked ticket in the AIEA Admin Portal. Signed-in learners can also follow replies inside Dashboard → Messages."
            defaultSubject="General Institutional Enquiry"
            submitLabel="Send Secure Internal Message"
          />
        </div>

        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-3xl border border-slate-200 bg-white p-7 space-y-4">
            <div className="flex items-center gap-2.5 text-sm font-bold text-[#090D16]">
              <ShieldCheck className="h-5 w-5 text-[#2457C5]" />
              <span>Why All Messaging Stays Inside AIEA</span>
            </div>
            <p className="text-xs leading-relaxed text-[#64748B]">
              AIEA does not expose personal faculty email addresses or unverified external
              channels publicly. Centralizing enquiries ensures every admissions question,
              billing query, and technical support ticket reaches the right desk cleanly.
            </p>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-7 space-y-3">
            <h3 className="font-heading text-base font-bold text-[#090D16]">
              Quick Self-Service Channels
            </h3>
            <div className="space-y-2 text-xs">
              <Link
                href="/faq"
                className="flex items-center justify-between rounded-xl bg-[#F4F6F9] px-4 py-3 font-semibold text-[#111827] hover:bg-[#EEF3FD] hover:text-[#2457C5]"
              >
                <span className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-[#2457C5]" />
                  Browse Frequently Asked Questions
                </span>
                <span>→</span>
              </Link>
              <Link
                href="/verify"
                className="flex items-center justify-between rounded-xl bg-[#F4F6F9] px-4 py-3 font-semibold text-[#111827] hover:bg-[#EEF3FD] hover:text-[#2457C5]"
              >
                <span className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-[#2457C5]" />
                  Verify a Completion Certificate
                </span>
                <span>→</span>
              </Link>
              <Link
                href="/dashboard?tab=messages"
                className="flex items-center justify-between rounded-xl bg-[#F4F6F9] px-4 py-3 font-semibold text-[#111827] hover:bg-[#EEF3FD] hover:text-[#2457C5]"
              >
                <span className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-[#2457C5]" />
                  Open My Portal Messages (Signed-In)
                </span>
                <span>→</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
