import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  seatVouchers,
  programmes,
  organizations,
  orgMembers,
  enrollments,
  payments,
  communities,
  communityMemberships,
  notifications,
} from "@/db/schema";
import { and, eq, lt, sql } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { generateCode } from "@/lib/lms";

export async function POST(req: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Please sign in to redeem a voucher." }, { status: 401 });
  }

  const body = await req.json();
  const code = String(body.code || "").trim().toUpperCase();
  if (!code) {
    return NextResponse.json({ error: "Enter your sponsor voucher code." }, { status: 400 });
  }

  const [row] = await db
    .select({
      v: seatVouchers,
      orgName: organizations.name,
      prog: {
        id: programmes.id,
        slug: programmes.slug,
        code: programmes.code,
        title: programmes.title,
      },
    })
    .from(seatVouchers)
    .innerJoin(organizations, eq(seatVouchers.orgId, organizations.id))
    .innerJoin(programmes, eq(seatVouchers.programmeId, programmes.id))
    .where(eq(seatVouchers.code, code))
    .limit(1);

  if (!row || row.v.status !== "active") {
    return NextResponse.json({ error: "This voucher was not found or is no longer active." }, { status: 404 });
  }

  const invites = await db.select().from(orgMembers).where(eq(orgMembers.voucherId, row.v.id));
  const myEmail = session.email.toLowerCase();
  const mine = invites.find((i) => i.email === myEmail);

  if (invites.length > 0 && !mine) {
    return NextResponse.json(
      { error: "This voucher is reserved for invited team members. Ask your sponsor to confirm your email address." },
      { status: 403 }
    );
  }

  const [existing] = await db
    .select({ id: enrollments.id })
    .from(enrollments)
    .where(and(eq(enrollments.userId, session.id), eq(enrollments.programmeId, row.prog.id)))
    .limit(1);

  if (!existing) {
    const claimed = await db.transaction(async (tx) => {
      // Atomically claim one seat; fails if the voucher is exhausted.
      const [seat] = await tx
        .update(seatVouchers)
        .set({ seatsUsed: sql`${seatVouchers.seatsUsed} + 1` })
        .where(and(eq(seatVouchers.id, row.v.id), lt(seatVouchers.seatsUsed, seatVouchers.seatsTotal)))
        .returning({ id: seatVouchers.id });
      if (!seat) return false;

      await tx.insert(enrollments).values({
        userId: session.id,
        programmeId: row.prog.id,
        status: "active",
        progressPercent: 0,
      });
      await tx.insert(payments).values({
        userId: session.id,
        programmeId: row.prog.id,
        transactionRef: generateCode("AIEA-TXN"),
        amountUsd: 0,
        currency: "USD",
        paymentMethod: "Corporate Voucher",
        status: "completed",
      });
      return true;
    });

    if (!claimed) {
      return NextResponse.json(
        { error: "All sponsored seats for this voucher have been claimed." },
        { status: 409 }
      );
    }

    const [community] = await db
      .select({ id: communities.id })
      .from(communities)
      .where(eq(communities.programmeId, row.prog.id))
      .limit(1);
    if (community) {
      const [member] = await db
        .select({ id: communityMemberships.id })
        .from(communityMemberships)
        .where(and(eq(communityMemberships.communityId, community.id), eq(communityMemberships.userId, session.id)))
        .limit(1);
      if (member) {
        await db
          .update(communityMemberships)
          .set({ memberRole: "student" })
          .where(eq(communityMemberships.id, member.id));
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
      title: `Sponsored place confirmed: ${row.prog.code}`,
      body: `${row.orgName} has sponsored your place on ${row.prog.title}.`,
      linkUrl: `/learn/${row.prog.slug}`,
    });
  }

  if (mine) {
    await db
      .update(orgMembers)
      .set({ userId: session.id, status: "active", joinedAt: new Date() })
      .where(eq(orgMembers.id, mine.id));
  } else if (invites.length === 0) {
    await db
      .insert(orgMembers)
      .values({
        orgId: row.v.orgId,
        voucherId: row.v.id,
        email: myEmail,
        userId: session.id,
        status: "active",
        joinedAt: new Date(),
      })
      .onConflictDoNothing();
  }

  return NextResponse.json({
    ok: true,
    alreadyEnrolled: Boolean(existing),
    programmeSlug: row.prog.slug,
    programmeTitle: row.prog.title,
  });
}
