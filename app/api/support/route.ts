import { NextResponse } from "next/server";
import { db } from "@/db";
import { supportMessages, notifications, users } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { generateCode } from "@/lib/lms";
import { ensureSeeded } from "@/lib/seed";
import {
  checkRateLimit,
  getClientIp,
  isBotHoneypotTriggered,
} from "@/lib/rate-limit";

export async function GET() {
  try {
    await ensureSeeded();
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (session.role === "admin") {
      const all = await db
        .select()
        .from(supportMessages)
        .orderBy(desc(supportMessages.createdAt));
      return NextResponse.json({ messages: all });
    }

    const mine = await db
      .select()
      .from(supportMessages)
      .where(eq(supportMessages.userId, session.id))
      .orderBy(desc(supportMessages.createdAt));

    return NextResponse.json({ messages: mine });
  } catch (err) {
    console.error("GET /api/support error:", err);
    return NextResponse.json({ error: "Failed to load messages" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await ensureSeeded();
    const ip = getClientIp(req);
    const rl = checkRateLimit("support", ip, 8, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Rate limit reached. Please wait ${rl.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const session = await getSessionUser();
    const body = await req.json();

    if (isBotHoneypotTriggered(body)) {
      return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
    }

    const senderName = String(body.senderName || session?.name || "").trim();
    const senderEmail = String(body.senderEmail || session?.email || "")
      .trim()
      .toLowerCase();
    const source = String(body.source || "contact");
    const subject = String(body.subject || "").trim();
    const message = String(body.message || "").trim();

    if (!senderName || !senderEmail || !subject || !message) {
      return NextResponse.json(
        { error: "Name, email, subject, and message are all required." },
        { status: 400 }
      );
    }

    const ticketCode = generateCode("AIEA-MSG");

    const [created] = await db
      .insert(supportMessages)
      .values({
        ticketCode,
        userId: session?.id ?? null,
        senderName,
        senderEmail,
        source,
        subject,
        message,
        status: "new",
      })
      .returning();

    // Notify all admin accounts inside the portal
    const admins = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.role, "admin"));

    for (const adm of admins) {
      await db.insert(notifications).values({
        userId: adm.id,
        title: `New ${source.replace("_", " ")} (${ticketCode})`,
        body: `${senderName}: ${subject}`,
        linkUrl: "/admin?tab=inbox",
      });
    }

    return NextResponse.json(
      {
        ticketCode,
        messageRecord: created,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/support error:", err);
    return NextResponse.json(
      { error: "Unable to send message right now." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
    }

    const body = await req.json();
    const id = Number(body.id);
    const status = String(body.status || "resolved");
    const adminReply = String(body.adminReply || "").trim();

    const [existing] = await db
      .select()
      .from(supportMessages)
      .where(eq(supportMessages.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Message ticket not found" }, { status: 404 });
    }

    const [updated] = await db
      .update(supportMessages)
      .set({
        status,
        adminReply: adminReply || existing.adminReply,
        repliedBy: session.id,
        repliedAt: adminReply ? new Date() : existing.repliedAt,
      })
      .where(eq(supportMessages.id, id))
      .returning();

    if (existing.userId && adminReply) {
      await db.insert(notifications).values({
        userId: existing.userId,
        title: `Support Response (${existing.ticketCode})`,
        body: adminReply.slice(0, 140),
        linkUrl: "/dashboard?tab=messages",
      });
    }

    return NextResponse.json({ messageRecord: updated });
  } catch (err) {
    console.error("PATCH /api/support error:", err);
    return NextResponse.json({ error: "Failed to update message" }, { status: 500 });
  }
}
