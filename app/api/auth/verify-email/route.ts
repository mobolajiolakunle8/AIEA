import { NextResponse } from "next/server";
import { db } from "@/db";
import { emailVerifications } from "@/db/schema";
import { and, desc, eq } from "drizzle-orm";
import {
  generateSixDigitOtp,
  hashOtp,
  signEmailVerificationToken,
} from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const body = await req.json();
    const action = String(body.action || "send");
    const email = String(body.email || "").trim().toLowerCase();
    const purpose = body.purpose === "admissions" ? "admissions" : "register";

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    if (action === "send") {
      const rl = checkRateLimit("verify-send", `${ip}:${email}`, 6, 10 * 60 * 1000);
      if (!rl.allowed) {
        return NextResponse.json(
          { error: `Too many verification attempts. Retry in ${rl.retryAfterSeconds}s.` },
          { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
        );
      }

      const otp = generateSixDigitOtp();
      await db.insert(emailVerifications).values({
        email,
        purpose,
        codeHash: hashOtp(email, otp),
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      });

      const sent = await sendEmail({
        to: email,
        subject: "Your AIEA verification code",
        text: `Your AIEA verification code is ${otp}. It expires in 15 minutes.`,
        logBody: false,
      });

      const sandboxPreview =
        process.env.EMAIL_SANDBOX_PREVIEW === "true" || process.env.NODE_ENV !== "production";

      if (sent.provider === "resend" && sent.status === "sent") {
        return NextResponse.json({
          sent: true,
          deliveryMode: "email",
          message: "A 6-digit verification code has been sent to your email address.",
        });
      }

      return NextResponse.json({
        sent: true,
        deliveryMode: "sandbox_preview",
        message: "Verification code generated (Sandbox Preview Outbox).",
        ...(sandboxPreview ? { sandboxOtpCode: otp } : {}),
      });
    }

    if (action === "verify") {
      const rl = checkRateLimit("verify-check", `${ip}:${email}`, 10, 10 * 60 * 1000);
      if (!rl.allowed) {
        return NextResponse.json(
          { error: `Too many checks. Retry in ${rl.retryAfterSeconds}s.` },
          { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
        );
      }

      const code = String(body.code || "").trim();
      if (!/^\d{6}$/.test(code)) {
        return NextResponse.json(
          { error: "Please enter the 6-digit numeric verification code." },
          { status: 400 }
        );
      }

      const [latest] = await db
        .select()
        .from(emailVerifications)
        .where(and(eq(emailVerifications.email, email), eq(emailVerifications.purpose, purpose)))
        .orderBy(desc(emailVerifications.createdAt))
        .limit(1);

      if (!latest) {
        return NextResponse.json(
          { error: "No active verification code found. Please request a new code." },
          { status: 404 }
        );
      }
      if (latest.expiresAt.getTime() < Date.now()) {
        return NextResponse.json(
          { error: "Verification code expired. Please request a fresh code." },
          { status: 400 }
        );
      }
      if (latest.attempts >= 5) {
        return NextResponse.json(
          { error: "Maximum verification attempts exceeded. Request a new code." },
          { status: 429 }
        );
      }
      if (hashOtp(email, code) !== latest.codeHash) {
        await db
          .update(emailVerifications)
          .set({ attempts: latest.attempts + 1 })
          .where(eq(emailVerifications.id, latest.id));
        return NextResponse.json(
          { error: "Incorrect verification code. Please check and try again." },
          { status: 400 }
        );
      }

      const token = signEmailVerificationToken(email, purpose);
      await db
        .update(emailVerifications)
        .set({ verifiedToken: token, verifiedAt: new Date() })
        .where(eq(emailVerifications.id, latest.id));

      return NextResponse.json({ verified: true, verificationToken: token });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err) {
    console.error("POST /api/auth/verify-email error:", err);
    return NextResponse.json(
      { error: "Email verification service failed." },
      { status: 500 }
    );
  }
}
