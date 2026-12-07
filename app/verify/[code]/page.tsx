import React from "react";
import Link from "next/link";
import { db } from "@/db";
import { certificates, programmes, tutors } from "@/db/schema";
import { eq } from "drizzle-orm";
import { ensureSeeded } from "@/lib/seed";
import { getCertificateTemplate } from "@/lib/certificate-template";
import { CertificateShowcase } from "@/components/CertificateShowcase";
import { ShieldAlert, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Verify Certificate",
};

export default async function VerifyCodePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  await ensureSeeded();
  const { code } = await params;
  const normalized = decodeURIComponent(code).trim().toUpperCase();

  const [row] = await db
    .select({
      cert: certificates,
      programme: {
        code: programmes.code,
        level: programmes.level,
        durationWeeks: programmes.durationWeeks,
      },
      tutor: {
        name: tutors.name,
        title: tutors.title,
      },
    })
    .from(certificates)
    .innerJoin(programmes, eq(certificates.programmeId, programmes.id))
    .leftJoin(tutors, eq(programmes.tutorId, tutors.id))
    .where(eq(certificates.verificationCode, normalized))
    .limit(1);

  const tpl = await getCertificateTemplate();

  return (
    <div className="bg-[#F4F6F9] py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="no-print mb-6">
          <Link
            href="/verify"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2457C5] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Search Another Verification ID</span>
          </Link>
        </div>

        {!row ? (
          <div className="rounded-3xl border border-red-200 bg-white p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h1 className="font-heading mt-4 text-2xl font-extrabold text-[#090D16]">
              Certificate Not Found
            </h1>
            <p className="mt-2 text-sm text-[#64748B]">
              No active or historical AIEA credential matches ID{" "}
              <span className="font-mono font-bold text-[#090D16]">{normalized}</span>.
            </p>
            <Link
              href="/verify"
              className="mt-6 inline-block rounded-xl bg-[#111827] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2457C5]"
            >
              Return to Verification Registry
            </Link>
          </div>
        ) : (
          <CertificateShowcase
            cert={{
              verificationCode: row.cert.verificationCode,
              recipientName: row.cert.recipientName,
              programmeTitle: row.cert.programmeTitle,
              distinction: row.cert.distinction,
              instructorName: row.cert.instructorName,
              status: row.cert.status,
              issuedAt: row.cert.issuedAt.toISOString(),
              programme: row.programme,
              tutor: row.tutor?.name ? row.tutor : null,
              founderName: tpl.founderName,
              founderTitle: tpl.founderTitle,
              bodyStatement: tpl.bodyStatement,
              signatureImage: tpl.signatureImageBase64 || "/images/founder-signature.png",
            }}
          />
        )}
      </div>
    </div>
  );
}
