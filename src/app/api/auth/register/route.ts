import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, notifications, analyticsEvents } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  hashPassword,
  setSessionCookie,
  verifyEmailVerificationToken,
} from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import {
  checkRateLimit,
  getClientIp,
  isBotHoneypotTriggered,
} from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    await ensureSeeded();
    const ip = getClientIp(req);
    const rl = checkRateLimit("register", ip, 8, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Rate limit exceeded. Try again in ${rl.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await req.json();
    if (isBotHoneypotTriggered(body)) {
      return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
    }

    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const country = String(body.country || "Global").trim();
    const title = String(body.title || "AI Learner").trim();
    const verificationToken = String(body.verificationToken || "").trim();

    if (!name || !email || password.length < 6) {
      return NextResponse.json(
        {
          error:
            "Please provide your full name, a valid email, and a password of at least 6 characters.",
        },
        { status: 400 }
      );
    }

    if (
      !verificationToken ||
      !verifyEmailVerificationToken(verificationToken, email, "register")
    ) {
      return NextResponse.json(
        {
          error:
            "Email verification is required before activating your student account.",
        },
        { status: 400 }
      );
    }

    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in." },
        { status: 409 }
      );
    }

    const [created] = await db
      .insert(users)
      .values({
        name,
        email,
        passwordHash: hashPassword(password),
        role: "student",
        country,
        title,
        emailVerified: true,
      })
      .returning();

    await db.insert(notifications).values({
      userId: created.id,
      title: "Welcome to Artificial Intelligence Excellence Academy (AIEA)",
      body: "Your verified global learning portal is active. Explore our free introductory courses or apply for an instructor-led cohort.",
      linkUrl: "/programmes",
    });

    await db.insert(analyticsEvents).values({
      eventType: "student_register",
      path: "/register",
      userId: created.id,
      meta: { country },
    });

    await setSessionCookie(created.id, created.role);

    return NextResponse.json({
      user: {
        id: created.id,
        name: created.name,
        email: created.email,
        role: created.role,
        country: created.country,
        title: created.title,
        emailVerified: created.emailVerified,
      },
    });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Unable to create account." },
      { status: 500 }
    );
  }
}
