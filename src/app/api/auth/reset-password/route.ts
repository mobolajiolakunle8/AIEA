import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, emailVerifications, notifications } from "@/db/schema";
import { and, desc, eq, sql } from "drizzle-orm";
import { generateSixDigitOtp, hashOtp, hashPassword } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { logAudit } from "@/lib/audit";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { ensureSeeded } from "@/lib/seed";

const GENERIC_SENT =
  "If an account exists for this email, a 6-digit reset code has been sent.";

export async function POST(req: Request) {
  try {
    await ensureSeeded();
    const ip = getClientIp(req);
    const body = await req.json();
    const action = String(body.action || "send");
    const email = String(body.email || "").trim().toLowerCase();

    if (!email.includes("@")) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    if (action === "send") {
      const rl = checkRateLimit("reset-send", `${ip}:${email}`, 5, 15 * 60 * 1000);
      if (!rl.allowed) {
        return NextResponse.json(
          { error: `Too many reset requests. Retry in ${rl.retryAfterSeconds}s.` },
          { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
        );
      }

      const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
      let sandboxOtpCode: string | undefined;

      // Respond identically whether or not the account exists, to avoid account enumeration.
      if (user && user.isActive) {
        const otp = generateSixDigitOtp();
        await db.insert(emailVerifications).values({
          email,
          purpose: "reset",
          codeHash: hashOtp(email, otp),
          expiresAt: new Date(Date.now() + 15 * 60 * 1000),
        });
        const sent = await sendEmail({
          to: email,
          subject: "AIEA password reset code",
          text: `Your AIEA password reset code is ${otp}. It expires in 15 minutes. If you did not request this, you can ignore this message.`,
          logBody: false,
        });
        if (sent.provider !== "resend" && process.env.EMAIL_SANDBOX_PREVIEW === "true") {
          sandboxOtpCode = otp;
        }
      }

      return NextResponse.json({
        sent: true,
        message: GENERIC_SENT,
        ...(sandboxOtpCode ? { sandboxOtpCode } : {}),
      });
    }

    if (action === "confirm") {
      const rl = checkRateLimit("reset-confirm", `${ip}:${email}`, 10, 15 * 60 * 1000);
      if (!rl.allowed) {
        return NextResponse.json(
          { error: `Too many attempts. Retry in ${rl.retryAfterSeconds}s.` },
          { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
        );
      }

      const code = String(body.code || "").trim();
      const newPassword = String(body.newPassword || "");
      if (!/^\d{6}$/.test(code)) {
        return NextResponse.json({ error: "Enter the 6-digit reset code." }, { status: 400 });
      }
      if (newPassword.length < 8) {
        return NextResponse.json(
          { error: "Your new password must be at least 8 characters." },
          { status: 400 }
        );
      }

      const invalid = () =>
        NextResponse.json(
          { error: "This reset code is invalid or has expired. Request a new code." },
          { status: 400 }
        );

      const [record] = await db
        .select()
        .from(emailVerifications)
        .where(and(eq(emailVerifications.email, email), eq(emailVerifications.purpose, "reset")))
        .orderBy(desc(emailVerifications.createdAt))
        .limit(1);

      if (!record || record.expiresAt.getTime() < Date.now() || record.attempts >= 5) {
        return invalid();
      }
      if (hashOtp(email, code) !== record.codeHash) {
        await db
          .update(emailVerifications)
          .set({ attempts: record.attempts + 1 })
          .where(eq(emailVerifications.id, record.id));
        return invalid();
      }

      const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
      if (!user || !user.isActive) return invalid();

      // Single use: expire the code and invalidate every existing session for this account.
      await db
        .update(emailVerifications)
        .set({ expiresAt: new Date(), verifiedAt: new Date() })
        .where(eq(emailVerifications.id, record.id));
      await db
        .update(users)
        .set({
          passwordHash: hashPassword(newPassword),
          sessionVersion: sql`${users.sessionVersion} + 1`,
        })
        .where(eq(users.id, user.id));

      await db.insert(notifications).values({
        userId: user.id,
        title: "Your AIEA password was changed",
        body: "If this was not you, contact AIEA support immediately from the Contact page.",
        linkUrl: "/settings",
      });
      await logAudit({
        actorId: user.id,
        actorEmail: user.email,
        action: "auth.password_reset",
        entityType: "user",
        entityId: user.id,
        ipAddress: ip,
      });

      return NextResponse.json({ ok: true, message: "Your password has been reset. You can now sign in." });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err) {
    console.error("POST /api/auth/reset-password error:", err);
    return NextResponse.json({ error: "Password reset is unavailable right now." }, { status: 500 });
  }
}
