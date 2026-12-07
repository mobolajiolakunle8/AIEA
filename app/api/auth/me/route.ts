import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, notifications } from "@/db/schema";
import { and, eq, desc } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  await ensureSeeded();
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ user: null, notifications: [] });
  }

  const userNotifications = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, session.id))
    .orderBy(desc(notifications.createdAt))
    .limit(15);

  return NextResponse.json({
    user: session,
    notifications: userNotifications,
  });
}

export async function PATCH(req: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const updates: Record<string, string> = {};
  if (typeof body.name === "string" && body.name.trim()) {
    updates.name = body.name.trim();
  }
  if (typeof body.country === "string") {
    updates.country = body.country.trim();
  }
  if (typeof body.title === "string") {
    updates.title = body.title.trim();
  }
  if (typeof body.bio === "string") {
    updates.bio = body.bio.trim();
  }
  if (typeof body.preferredLang === "string") {
    updates.preferredLang = body.preferredLang;
  }
  if (typeof body.preferredCurrency === "string") {
    updates.preferredCurrency = body.preferredCurrency;
  }

  if (Object.keys(updates).length > 0) {
    await db
      .update(users)
      .set(updates)
      .where(and(eq(users.id, session.id)));
  }

  const updated = await getSessionUser();
  return NextResponse.json({ user: updated });
}
