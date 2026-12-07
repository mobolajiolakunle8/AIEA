import { NextResponse } from "next/server";
import { db } from "@/db";
import { siteContent } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { logAudit, sanitizeDetails } from "@/lib/audit";
import { getSiteSections } from "@/lib/site-content";
import { rebuildKnowledgeIndex } from "@/lib/rag";

export async function GET() {
  const session = await getSessionUser();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }
  const sections = await getSiteSections();
  return NextResponse.json({ sections });
}

export async function PUT(req: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  const body = await req.json();
  const updates = (body.updates ?? {}) as Record<string, string>;
  const keys = Object.keys(updates);
  if (keys.length === 0) {
    return NextResponse.json({ error: "No content changes were supplied." }, { status: 400 });
  }

  let applied = 0;
  for (const key of keys.slice(0, 200)) {
    const value = String(updates[key] ?? "");
    const [existing] = await db
      .select({ id: siteContent.id, section: siteContent.section, label: siteContent.label })
      .from(siteContent)
      .where(eq(siteContent.key, key))
      .limit(1);

    if (existing) {
      await db
        .update(siteContent)
        .set({ value, updatedAt: new Date() })
        .where(eq(siteContent.id, existing.id));
      applied++;
    }
  }

  await logAudit({
    actorId: session.id,
    actorEmail: session.email,
    action: "site_content.updated",
    entityType: "site_content",
    details: { ...sanitizeDetails(updates), fieldCount: applied },
  });

  // Website copy feeds the AI assistant, so refresh the grounded knowledge index.
  await rebuildKnowledgeIndex().catch(() => {});

  const sections = await getSiteSections();
  return NextResponse.json({ applied, sections });
}
