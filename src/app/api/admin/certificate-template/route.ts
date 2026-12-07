import { NextResponse } from "next/server";
import { db } from "@/db";
import { certificateTemplates } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { logAudit, sanitizeDetails } from "@/lib/audit";
import {
  getCertificateTemplate,
  normaliseTemplateFields,
  CERTIFICATE_TEMPLATE_KEY,
  CertificateTemplateFields,
} from "@/lib/certificate-template";

export async function GET() {
  const session = await getSessionUser();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }
  const fields = await getCertificateTemplate();
  return NextResponse.json({ fields });
}

export async function PUT(req: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  const body = await req.json();
  const incoming = (body.fields ?? {}) as Record<string, unknown>;

  const hexFields = ["borderColour", "accentColour"];
  for (const field of hexFields) {
    const value = incoming[field];
    if (typeof value === "string" && value.trim() && !/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value.trim())) {
      return NextResponse.json(
        { error: `${field} must be a hex colour such as #111827.` },
        { status: 400 }
      );
    }
  }

  // Validate an uploaded signature image without persisting anything broken.
  if (typeof incoming.signatureImageBase64 === "string" && incoming.signatureImageBase64.trim()) {
    const raw = incoming.signatureImageBase64.trim();
    if (!/^data:image\/(png|jpe?g);base64,/.test(raw) || raw.length > 2_500_000) {
      return NextResponse.json(
        { error: "The signature must be a PNG or JPEG data URL under 2 MB." },
        { status: 400 }
      );
    }
  }

  const merged = normaliseTemplateFields(incoming as Record<string, string>);

  const [existing] = await db
    .select({ id: certificateTemplates.id })
    .from(certificateTemplates)
    .where(eq(certificateTemplates.key, CERTIFICATE_TEMPLATE_KEY))
    .limit(1);

  if (existing) {
    await db
      .update(certificateTemplates)
      .set({ fields: merged as unknown as Record<string, string>, updatedBy: session.id, updatedAt: new Date() })
      .where(eq(certificateTemplates.id, existing.id));
  } else {
    await db.insert(certificateTemplates).values({
      key: CERTIFICATE_TEMPLATE_KEY,
      fields: merged as unknown as Record<string, string>,
      updatedBy: session.id,
    });
  }

  await logAudit({
    actorId: session.id,
    actorEmail: session.email,
    action: "certificate_template.updated",
    entityType: "certificate_template",
    entityId: CERTIFICATE_TEMPLATE_KEY,
    details: sanitizeDetails({ ...incoming, signatureImageBase64: incoming.signatureImageBase64 ? "[image]" : "" }),
  });

  const fields = await getCertificateTemplate();
  return NextResponse.json({ fields: fields as CertificateTemplateFields });
}
