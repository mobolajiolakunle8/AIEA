import { NextResponse } from "next/server";
import { db } from "@/db";
import { auditLogs, emailOutbox, knowledgeChunks } from "@/db/schema";
import { desc, count } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { runReminders } from "@/lib/reminders";
import { rebuildKnowledgeIndex } from "@/lib/rag";

async function requireAdmin() {
  const session = await getSessionUser();
  if (!session || session.role !== "admin") return null;
  return session;
}

export async function GET() {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  const [audit, outbox, [{ value: knowledgeCount }]] = await Promise.all([
    db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(100),
    db.select().from(emailOutbox).orderBy(desc(emailOutbox.createdAt)).limit(50),
    db.select({ value: count() }).from(knowledgeChunks),
  ]);

  return NextResponse.json({
    audit,
    outbox,
    knowledgeChunks: Number(knowledgeCount),
  });
}

export async function POST(req: Request) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  const body = await req.json();
  const action = String(body.action || "");

  if (action === "run-reminders") {
    const result = await runReminders();
    await logAudit({
      actorId: session.id,
      actorEmail: session.email,
      action: "system.run_reminders",
      entityType: "live_session",
      details: result,
    });
    return NextResponse.json({ ok: true, ...result });
  }

  if (action === "rebuild-index") {
    const chunks = await rebuildKnowledgeIndex();
    await logAudit({
      actorId: session.id,
      actorEmail: session.email,
      action: "system.rebuild_knowledge_index",
      entityType: "knowledge_index",
      details: { chunks },
    });
    return NextResponse.json({ ok: true, chunks });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
