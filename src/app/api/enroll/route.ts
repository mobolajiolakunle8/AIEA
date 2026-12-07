import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  programmes,
  enrollments,
  payments,
  communities,
  communityMemberships,
  applications,
  notifications,
  analyticsEvents,
} from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { generateCode } from "@/lib/lms";
import { ensureSeeded } from "@/lib/seed";

export async function POST(req: Request) {
  try {
    await ensureSeeded();
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json(
        { error: "Please sign in or register to complete enrolment." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const programmeId = Number(body.programmeId);
    const paymentMethod = String(body.paymentMethod || "Card");
    const currency = String(body.currency || session.preferredCurrency || "USD");

    const [prog] = await db
      .select()
      .from(programmes)
      .where(eq(programmes.id, programmeId))
      .limit(1);

    if (!prog) {
      return NextResponse.json({ error: "Programme not found." }, { status: 404 });
    }

    const [existingEnrol] = await db
      .select()
      .from(enrollments)
      .where(
        and(
          eq(enrollments.userId, session.id),
          eq(enrollments.programmeId, prog.id)
        )
      )
      .limit(1);

    if (existingEnrol) {
      return NextResponse.json({
        enrollment: existingEnrol,
        programmeSlug: prog.slug,
        alreadyEnrolled: true,
      });
    }

    // Validate simulated payment details for paid programmes
    const isPaid = !prog.isFree && prog.priceUsd > 0;
    if (isPaid && paymentMethod === "Card") {
      const cardLast4 = String(body.cardNumber || "").replace(/\s+/g, "");
      if (cardLast4.length < 8) {
        return NextResponse.json(
          { error: "Please enter valid payment card details to proceed." },
          { status: 400 }
        );
      }
    }

    const txnRef = generateCode("AIEA-TXN");
    const [paymentRecord] = await db
      .insert(payments)
      .values({
        userId: session.id,
        programmeId: prog.id,
        transactionRef: txnRef,
        amountUsd: isPaid ? prog.priceUsd : 0,
        currency,
        paymentMethod: isPaid ? paymentMethod : "Free Access",
        status: "completed",
      })
      .returning();

    const [enrollment] = await db
      .insert(enrollments)
      .values({
        userId: session.id,
        programmeId: prog.id,
        status: "active",
        progressPercent: 0,
      })
      .returning();

    // Update any prior application to 'enrolled'
    await db
      .update(applications)
      .set({ status: "enrolled" })
      .where(
        and(
          eq(applications.userId, session.id),
          eq(applications.programmeId, prog.id)
        )
      );

    // Ensure or upgrade course community membership
    const [community] = await db
      .select()
      .from(communities)
      .where(eq(communities.programmeId, prog.id))
      .limit(1);

    if (community) {
      const [existingMember] = await db
        .select()
        .from(communityMemberships)
        .where(
          and(
            eq(communityMemberships.communityId, community.id),
            eq(communityMemberships.userId, session.id)
          )
        )
        .limit(1);

      if (existingMember) {
        await db
          .update(communityMemberships)
          .set({ memberRole: "student" })
          .where(eq(communityMemberships.id, existingMember.id));
      } else {
        await db.insert(communityMemberships).values({
          communityId: community.id,
          userId: session.id,
          memberRole: "student",
        });
      }
    }

    await db.insert(notifications).values({
      userId: session.id,
      title: `Enrolment Confirmed: ${prog.code}`,
      body: isPaid
        ? `Payment (${txnRef}) confirmed for ${prog.title}. Full course materials and cohort community access are now unlocked.`
        : `You are now enrolled in ${prog.title}. Start Lesson 1 anytime in your learning portal.`,
      linkUrl: `/learn/${prog.slug}`,
    });

    await db.insert(analyticsEvents).values({
      eventType: "enrolment",
      path: `/programmes/${prog.slug}`,
      userId: session.id,
      meta: { programmeCode: prog.code, amountUsd: isPaid ? prog.priceUsd : 0 },
    });

    return NextResponse.json(
      {
        enrollment,
        payment: paymentRecord,
        programmeSlug: prog.slug,
        communitySlug: community?.slug || prog.slug,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/enroll error:", err);
    return NextResponse.json(
      { error: "Enrolment could not be completed." },
      { status: 500 }
    );
  }
}
