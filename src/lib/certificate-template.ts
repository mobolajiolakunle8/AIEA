import { db } from "@/db";
import { certificateTemplates } from "@/db/schema";
import { eq } from "drizzle-orm";

export const CERTIFICATE_TEMPLATE_KEY = "default";

export interface CertificateTemplateFields {
  academyName: string;
  tagline: string;
  certificateTitle: string;
  recipientIntro: string;
  programmeIntro: string;
  standingLabel: string;
  accreditationNotice: string;
  founderName: string;
  founderTitle: string;
  facultyLabel: string;
  issueLabel: string;
  verificationLabel: string;
  qrLabel: string;
  bodyStatement: string;
  borderColour: string;
  accentColour: string;
  showQr: string;
  signatureImageBase64: string;
}

export const DEFAULT_CERTIFICATE_FIELDS: CertificateTemplateFields = {
  academyName: "ARTIFICIAL INTELLIGENCE EXCELLENCE ACADEMY",
  tagline: "LEARN. MASTER. EXCEL.",
  certificateTitle: "CERTIFICATE OF COMPLETION",
  recipientIntro: "This certificate is proudly presented to",
  programmeIntro: "for successfully completing all curriculum modules, assessments and mastery requirements of",
  standingLabel: "Standing",
  accreditationNotice:
    "Credential Transparency Notice: This certificate verifies completion of an AIEA professional curriculum and can be authenticated publicly using the verification ID or QR code. Formal institutional accreditation pathways remain under active evaluation; this credential does not confer state-accredited degree status.",
  founderName: "Sam-Olakunle Mobolaji",
  founderTitle: "Founder & Provost",
  facultyLabel: "Lead Programme Tutor",
  issueLabel: "Date of Issue",
  verificationLabel: "Verification ID",
  qrLabel: "Scan to verify",
  bodyStatement:
    "in applied artificial intelligence, demonstrating the analytical rigour, engineering discipline and professional judgement required by the Academy.",
  borderColour: "#111827",
  accentColour: "#2457C5",
  showQr: "true",
  signatureImageBase64: "",
};

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = (hex || "").replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean.split("").map((c) => c + c).join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 17, g: 24, b: 39 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

export function normaliseTemplateFields(raw: Record<string, unknown> | null | undefined): CertificateTemplateFields {
  const merged = { ...DEFAULT_CERTIFICATE_FIELDS } as Record<string, string>;
  if (raw) {
    for (const key of Object.keys(DEFAULT_CERTIFICATE_FIELDS)) {
      const incoming = raw[key];
      if (typeof incoming === "string" && incoming.trim().length > 0) {
        merged[key] = incoming;
      }
    }
  }
  return merged as unknown as CertificateTemplateFields;
}

export async function getCertificateTemplate(): Promise<CertificateTemplateFields> {
  try {
    const [row] = await db
      .select()
      .from(certificateTemplates)
      .where(eq(certificateTemplates.key, CERTIFICATE_TEMPLATE_KEY))
      .limit(1);
    return normaliseTemplateFields(row?.fields ?? null);
  } catch {
    return { ...DEFAULT_CERTIFICATE_FIELDS };
  }
}

/** Absolute public URL used for certificate QR codes and verification links. */
export function publicSiteUrl(fallbackOrigin?: string): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  const base = configured && configured.trim() ? configured.trim() : fallbackOrigin || "https://aiea.academy";
  return base.replace(/\/$/, "");
}

export function templateRgb(hex: string) {
  const { r, g, b } = hexToRgb(hex);
  return { r: r / 255, g: g / 255, b: b / 255 };
}

const FALSY = new Set(["false", "no", "off", "0", "hide", "hidden"]);

export function templateShowQr(fields: CertificateTemplateFields): boolean {
  return !FALSY.has(String(fields.showQr).trim().toLowerCase());
}

/** The founder's signature: an administrator-supplied image, otherwise the bundled asset. */
export function founderSignatureSource(fields: CertificateTemplateFields): {
  kind: "base64" | "file";
  data?: string;
  path: string;
} {
  if (fields.signatureImageBase64) {
    const raw = fields.signatureImageBase64;
    const stripped = raw.replace(/^data:image\/(png|jpeg|jpg);base64,/, "");
    return { kind: "base64", data: stripped, path: "" };
  }
  return { kind: "file", path: "public/images/founder-signature.png" };
}
