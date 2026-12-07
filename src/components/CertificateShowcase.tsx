"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Printer, Copy, ShieldAlert, ShieldCheck, FileDown } from "lucide-react";
import QRCode from "qrcode";

export interface CertificateRecord {
  verificationCode: string;
  recipientName: string;
  programmeTitle: string;
  distinction: string;
  instructorName: string;
  status: string;
  issuedAt: string;
  programme?: {
    code: string;
    level: string;
    durationWeeks: number;
  };
  tutor?: { name: string; title: string | null } | null;
  founderName?: string;
  founderTitle?: string;
  bodyStatement?: string;
  signatureImage?: string;
}

/**
 * A4 landscape certificate. Rendered as a scalable SVG-style block so it prints
 * as a single landscape page and matches the downloadable PDF.
 */
export function CertificateShowcase({ cert }: { cert: CertificateRecord }) {
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState("");

  const founderName = cert.founderName || "Sam-Olakunle Mobolaji";
  const founderTitle = cert.founderTitle || "Founder & Provost";
  const bodyStatement =
    cert.bodyStatement ||
    "in applied artificial intelligence, demonstrating the analytical rigour, engineering discipline and professional judgement required by the Academy.";

  useEffect(() => {
    const verifyUrl = `${window.location.origin}/verify/${cert.verificationCode}`;
    QRCode.toDataURL(verifyUrl, {
      width: 200,
      margin: 1,
      color: { dark: "#111827", light: "#FFFFFF" },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => {});
  }, [cert.verificationCode]);

  const handleCopy = () => {
    const url = `${window.location.origin}/verify/${cert.verificationCode}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isValid = cert.status === "valid";
  const issuedDate = new Date(cert.issuedAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const verifyPath = `${typeof window !== "undefined" ? window.location.origin : ""}/verify/${cert.verificationCode}`;

  return (
    <div className="space-y-6">
      {/* Status banner */}
      <div
        className={`no-print flex flex-col justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center ${
          isValid ? "border-emerald-200 bg-emerald-50 text-emerald-950" : "border-red-200 bg-red-50 text-red-900"
        }`}
      >
        <div className="flex items-start gap-3">
          {isValid ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          ) : (
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          )}
          <div>
            <p className="font-heading text-sm font-extrabold">
              {isValid
                ? `Verified Authentic AIEA Credential — ${cert.verificationCode}`
                : `Credential Revoked — ${cert.verificationCode}`}
            </p>
            <p className="mt-0.5 text-xs opacity-80">
              Issued to <strong>{cert.recipientName}</strong> for <strong>{cert.programmeTitle}</strong>.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] hover:bg-slate-50"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>{copied ? "Link Copied!" : "Copy Verification Link"}</span>
          </button>
          <a
            href={`https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=${encodeURIComponent(cert.programmeTitle)}&organizationName=${encodeURIComponent("Artificial Intelligence Excellence Academy (AIEA)")}&issueYear=${new Date(cert.issuedAt).getFullYear()}&issueMonth=${new Date(cert.issuedAt).getMonth() + 1}&certUrl=${encodeURIComponent(`${typeof window !== "undefined" ? window.location.origin : ""}/verify/${cert.verificationCode}`)}&certId=${encodeURIComponent(cert.verificationCode)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
          >
            <span>Add to LinkedIn</span>
          </a>
          <a
            href={`/api/certificates/${cert.verificationCode}/pdf`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2457C5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>Download Landscape PDF</span>
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#111827] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* A4 landscape certificate (297 x 210 mm, ratio 1.414) */}
      <div
        className="certificate-sheet relative mx-auto w-full max-w-[980px] bg-white shadow-2xl"
        style={{ aspectRatio: "297 / 210" }}
      >
        <div className="absolute inset-[8px] border-[5px] border-[#111827]" />
        <div className="absolute inset-[16px] border border-[#2457C5]" />
        {[0, 1, 2, 3].map((corner) => {
          const horiz = corner % 2 === 0 ? "left-[16px]" : "right-[16px]";
          const vert = corner < 2 ? "top-[16px]" : "bottom-[16px]";
          const bx = corner % 2 === 0 ? "border-l-2" : "border-r-2";
          const by = corner < 2 ? "border-t-2" : "border-b-2";
          return <div key={corner} className={`absolute h-5 w-5 border-[#2457C5] ${horiz} ${vert} ${bx} ${by}`} />;
        })}

        <div className="relative flex h-full flex-col justify-between px-[4%] py-[3%]">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center bg-[#111827] text-white">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 3L4 20h3.5l1.8-4h5.4l1.8 4H20L12 3z" />
                </svg>
              </div>
              <div>
                <p className="font-heading text-[8px] font-extrabold leading-tight tracking-tight text-[#090D16] sm:text-[10px] lg:text-[11px]">
                  ARTIFICIAL INTELLIGENCE EXCELLENCE ACADEMY
                </p>
                <p className="text-[6px] font-bold tracking-[0.2em] text-[#2457C5] sm:text-[7px] lg:text-[8px]">
                  LEARN. MASTER. EXCEL.
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[5.5px] font-bold uppercase tracking-widest text-[#64748B] sm:text-[6.5px]">
                Verification ID
              </p>
              <p className="font-mono text-[7px] font-bold text-[#111827] sm:text-[9px] lg:text-[10px]">
                {cert.verificationCode}
              </p>
              {!isValid && <p className="text-[6px] font-bold text-red-600">STATUS: REVOKED</p>}
            </div>
          </div>

          <div className="h-px w-full bg-slate-200" />

          {/* Title */}
          <div className="text-center">
            <p className="font-heading text-[10px] font-extrabold tracking-[0.22em] text-[#2457C5] sm:text-[13px] lg:text-[15px]">
              CERTIFICATE OF COMPLETION
            </p>
          </div>

          {/* Recipient */}
          <div className="text-center">
            <p className="text-[7px] text-[#64748B] sm:text-[9px] lg:text-[10px]">
              This certificate is proudly presented to
            </p>
            <p className="font-heading mt-0.5 text-lg font-extrabold leading-tight text-[#090D16] sm:text-2xl lg:text-[2rem]">
              {cert.recipientName}
            </p>
            <div className="mx-auto mt-1 h-px w-1/3 bg-slate-200" />
            <p className="mt-1.5 text-[6.5px] leading-relaxed text-[#64748B] sm:text-[8px] lg:text-[9px]">
              for successfully completing all curriculum modules, assessments and mastery requirements of
            </p>
          </div>

          {/* Programme + QR */}
          <div className="flex items-stretch gap-3">
            <div className="flex flex-1 flex-col justify-center bg-[#F4F6F9] px-4 py-2.5">
              <p className="font-heading text-center text-[10px] font-extrabold leading-snug text-[#111827] sm:text-sm lg:text-base">
                {cert.programmeTitle}
              </p>
              <p className="mt-1 text-center text-[6px] font-bold uppercase tracking-wider text-[#2457C5] sm:text-[7.5px] lg:text-[8px]">
                Standing: {cert.distinction}
                {cert.programme ? ` · Code: ${cert.programme.code} · ${cert.programme.durationWeeks} Weeks` : ""}
              </p>
            </div>
            {qrDataUrl && (
              <div className="flex flex-col items-center justify-center border border-slate-200 bg-white px-2 py-1.5">
                <img
                  src={qrDataUrl}
                  alt={`QR verification for ${cert.verificationCode}`}
                  className="h-12 w-12 sm:h-16 sm:w-16"
                />
                <p className="mt-0.5 text-[4.5px] font-bold uppercase tracking-wider text-[#64748B] sm:text-[6px]">
                  Scan to verify
                </p>
              </div>
            )}
          </div>

          <p className="text-center text-[6px] italic leading-relaxed text-[#64748B] sm:text-[7.5px] lg:text-[8.5px]">
            {bodyStatement}
          </p>

          <div className="h-px w-full bg-slate-200" />

          {/* Signatures: Tutor and Founder */}
          <div className="grid grid-cols-2 gap-[6%]">
            <div className="flex flex-col justify-end">
              <p className="font-heading text-[8px] font-bold text-[#090D16] sm:text-[10px] lg:text-[11px]">
                {cert.tutor?.name || cert.instructorName}
              </p>
              <p className="text-[6px] text-[#64748B] sm:text-[7px] lg:text-[8px]">Lead Programme Tutor</p>
              <div className="mt-1.5 h-px w-full bg-slate-200" />
            </div>
            <div className="flex flex-col justify-end">
              {cert.signatureImage ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={cert.signatureImage}
                  alt={`Signature of ${founderName}`}
                  className="mb-0.5 h-7 w-auto max-w-[70%] object-contain object-left sm:h-9 lg:h-10"
                />
              ) : (
                <p className="mb-1 font-heading text-base italic leading-none text-[#090D16]/80 sm:text-xl">
                  {founderName}
                </p>
              )}
              <p className="font-heading text-[8px] font-bold text-[#090D16] sm:text-[10px] lg:text-[11px]">
                {founderName}
              </p>
              <p className="text-[6px] font-semibold text-[#2457C5] sm:text-[7px] lg:text-[8px]">{founderTitle}</p>
              <div className="mt-1.5 h-px w-full bg-slate-200" />
            </div>
          </div>

          {/* Issue date */}
          <div className="flex items-end justify-between text-[6px] sm:text-[7.5px]">
            <div>
              <p className="font-bold uppercase tracking-wider text-[#64748B]">Date of Issue</p>
              <p className="font-heading text-[7.5px] font-bold text-[#090D16] sm:text-[9.5px]">{issuedDate}</p>
            </div>
            <p className="max-w-[55%] truncate text-right text-[5.5px] text-[#2457C5] sm:text-[6.5px]">{verifyPath}</p>
          </div>

          {/* Transparency notice */}
          <div className="bg-[#F4F6F9] px-2.5 py-1.5">
            <div className="flex items-start gap-1 text-[5px] leading-relaxed text-[#64748B] sm:text-[6px] lg:text-[6.5px]">
              <ShieldCheck className="mt-px h-2 w-2 shrink-0 text-[#2457C5] sm:h-2.5 sm:w-2.5" />
              <span>
                <strong>Credential Transparency Notice:</strong> This certificate verifies completion of an AIEA
                professional curriculum and can be authenticated publicly using the verification ID or QR code.
                Formal institutional accreditation pathways remain under active evaluation; this credential does not
                confer state-accredited degree status.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
