import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { getSessionUser, hashPassword, setSessionCookie, verifyPassword } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

/** Signed-in password change. Rotates the session so other devices are signed out. */
export async function PATCH(req: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Please sign in to change your password." }, { status: 401 });
  }

  const body = await req.json();
  const currentPassword = String(body.currentPassword || "");
  const newPassword = String(body.newPassword || "");

  if (newPassword.length < 8) {
    return NextResponse.json(
      { error: "Your new password must be at least 8 characters." },
      { status: 400 }
    );
  }

  const [user] = await db.select().from(users).where(eq(users.id, session.id)).limit(1);
  if (!user || !verifyPassword(currentPassword, user.passwordHash)) {
    return NextResponse.json({ error: "Your current password is incorrect." }, { status: 400 });
  }

  await db
    .update(users)
    .set({
      passwordHash: hashPassword(newPassword),
      sessionVersion: sql`${users.sessionVersion} + 1`,
    })
    .where(eq(users.id, user.id));

  await setSessionCookie(user.id, user.role);
  await logAudit({
    actorId: user.id,
    actorEmail: user.email,
    action: "auth.password_changed",
    entityType: "user",
    entityId: user.id,
  });

  return NextResponse.json({ ok: true, message: "Password updated. Other devices have been signed out." });
}
