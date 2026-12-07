import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  applications,
  programmes,
  communities,
  communityMemberships,
  users,
  notifications,
  supportMessages,
  analyticsEvents,
} from "@/db/schema";
import { and, eq } from "drizzle-orm";
import {
  getSessionUser,
  hashPassword,
  setSessionCookie,
  verifyEmailVerificationToken,
} from "@/lib/auth";
import { generateCode } from "@/lib/lms";
import { ensureSeeded } from "@/lib/seed";
import {
  checkRateLimit,
  getClientIp,
  isBotHoneypotTriggered,
} from "@/lib/rate-limit";
import { randomBytes } from "crypto";

export async function POST(req: Request) {
  try {
    await ensureSeeded();
    const ip = getClientIp(req);
    const rl = checkRateLimit("applications", ip, 8, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many applications from this IP. Retry in ${rl.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const session = await getSessionUser();
    const body = await req.json();

    if (isBotHoneypotTriggered(body)) {
      return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
    }

    const programmeId = Number(body.programmeId);
    const applicantName = String(body.applicantName || session?.name || "").trim();
    const applicantEmail = String(
      body.applicantEmail || session?.email || ""
    )
      .trim()
      .toLowerCase();
    const country = String(body.country || session?.country || "Global").trim();
    const currentRole = String(body.currentRole || "").trim();
    const motivation = String(body.motivation || "").trim();
    const preferredMode = String(body.preferredMode || "Instructor-Led").trim();
    const password = String(body.password || "");
    const verificationToken = String(body.verificationToken || "").trim();

    if (!programmeId || !applicantName || !applicantEmail || !currentRole || !motivation) {
      return NextResponse.json(
        {
          error:
            "Please complete all required application fields (programme, name, email, current role, and motivation).",
        },
        { status: 400 }
      );
    }

    // Require OTP email verification when submitting unauthenticated
    if (!session) {
      if (
        !verificationToken ||
        !verifyEmailVerificationToken(verificationToken, applicantEmail, "admissions")
      ) {
        return NextResponse.json(
          {
            error:
              "Please verify your email address with the 6-digit code before submitting your application.",
          },
          { status: 400 }
        );
      }
    }

    const [prog] = await db
      .select()
      .from(programmes)
      .where(eq(programmes.id, programmeId))
      .limit(1);

    if (!prog) {
      return NextResponse.json({ error: "Selected programme not found." }, { status: 404 });
    }

    let resolvedUserId: number | null = session?.id ?? null;
    let newlySignedIn = false;

    if (!resolvedUserId) {
      const [existingUser] = await db
        .select()
        .from(users)
        .where(eq(users.email, applicantEmail))
        .limit(1);

      if (existingUser) {
        if (existingUser.role !== "student") {
          return NextResponse.json(
            {
              error:
                "This email belongs to a staff/faculty account. Please sign in first.",
            },
            { status: 403 }
          );
        }
        resolvedUserId = existingUser.id;
        await db
          .update(users)
          .set({ emailVerified: true })
          .where(eq(users.id, existingUser.id));
      } else {
        const tempOrChosenPwd =
          password.length >= 6 ? password : randomBytes(12).toString("hex");
        const [newUser] = await db
          .insert(users)
          .values({
            name: applicantName,
            email: applicantEmail,
            passwordHash: hashPassword(tempOrChosenPwd),
            role: "student",
            country,
            title: currentRole,
            emailVerified: true,
          })
          .returning();
        resolvedUserId = newUser.id;
        await setSessionCookie(newUser.id, newUser.role);
        newlySignedIn = true;
      }
    }

    const referenceCode = generateCode("AIEA-APP");

    const [appRecord] = await db
      .insert(applications)
      .values({
        referenceCode,
        userId: resolvedUserId,
        programmeId: prog.id,
        applicantName,
        applicantEmail,
        country,
        currentRole,
        motivation,
        preferredMode,
        status: "admitted",
      })
      .returning();

    // Immediately add applicant to the programme's dedicated course community
    const [community] = await db
      .select()
      .from(communities)
      .where(eq(communities.programmeId, prog.id))
      .limit(1);

    if (community && resolvedUserId) {
      const [existingMember] = await db
        .select()
        .from(communityMemberships)
        .where(
          and(
            eq(communityMemberships.communityId, community.id),
            eq(communityMemberships.userId, resolvedUserId)
          )
        )
        .limit(1);

      if (!existingMember) {
        await db.insert(communityMemberships).values({
          communityId: community.id,
          userId: resolvedUserId,
          memberRole: "applicant",
        });
      }
    }

    if (resolvedUserId) {
      await db.insert(notifications).values({
        userId: resolvedUserId,
        title: `Application Received & Community Unlocked (${prog.code})`,
        body: `Your application (${referenceCode}) for ${prog.title} has been admitted. You now have immediate access to the dedicated ${prog.code} Student Community.`,
        linkUrl: community ? `/communities/${community.slug}` : "/communities",
      });
    }

    // Route admissions submission notice into centralized admin support/admissions inbox
    await db.insert(supportMessages).values({
      ticketCode: generateCode("AIEA-ADM"),
      userId: resolvedUserId,
      senderName: applicantName,
      senderEmail: applicantEmail,
      source: "admissions_enquiry",
      subject: `New Application ${referenceCode}: ${prog.code} (${prog.title})`,
      message: `Country: ${country} | Current Role: ${currentRole} | Preferred Mode: ${preferredMode}\n\nStatement of Motivation:\n${motivation}`,
      status: "new",
    });

    await db.insert(analyticsEvents).values({
      eventType: "application_submit",
      path: "/admissions",
      userId: resolvedUserId,
      meta: { programmeCode: prog.code, country },
    });

    return NextResponse.json(
      {
        application: appRecord,
        communitySlug: community?.slug || prog.slug,
        communityName: community?.name || `${prog.code} Community`,
        signedIn: Boolean(session) || newlySignedIn,
        needsSignInToViewCommunity: !session && !newlySignedIn,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/applications error:", err);
    return NextResponse.json(
      { error: "Unable to submit application at this time." },
      { status: 500 }
    );
  }
}
