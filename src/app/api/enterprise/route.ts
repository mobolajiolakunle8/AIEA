import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  organizations,
  seatVouchers,
  orgMembers,
  programmes,
  users,
  enrollments,
} from "@/db/schema";
import { and, eq, inArray } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { generateCode } from "@/lib/lms";
import { sendEmail } from "@/lib/email";
import { logAudit } from "@/lib/audit";
import { canSponsorOrg } from "@/lib/access";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_INVITES = 200;

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  const isAdmin = session.role === "admin";
  const orgs = await db
    .select()
    .from(organizations)
    .where(isAdmin ? undefined : eq(organizations.ownerUserId, session.id))
    .orderBy(organizations.id);

  if (orgs.length === 0) {
    return NextResponse.json({ canAdminister: isAdmin, organizations: [] });
  }

  const orgIds = orgs.map((o) => o.id);
  const vouchers = await db
    .select({
      v: seatVouchers,
      programmeCode: programmes.code,
      programmeTitle: programmes.title,
      programmeSlug: programmes.slug,
    })
    .from(seatVouchers)
    .innerJoin(programmes, eq(seatVouchers.programmeId, programmes.id))
    .where(inArray(seatVouchers.orgId, orgIds));
  const members = await db.select().from(orgMembers).where(inArray(orgMembers.orgId, orgIds));
  const enrols = await db.select().from(enrollments);

  return NextResponse.json({
    canAdminister: isAdmin,
    organizations: orgs.map((o) => ({
      ...o,
      vouchers: vouchers
        .filter((x) => x.v.orgId === o.id)
        .map((x) => ({
          ...x.v,
          programmeCode: x.programmeCode,
          programmeTitle: x.programmeTitle,
          programmeSlug: x.programmeSlug,
        })),
      members: members
        .filter((m) => m.orgId === o.id)
        .map((m) => {
          const voucher = vouchers.find((x) => x.v.id === m.voucherId);
          const enrol =
            m.userId && voucher
              ? enrols.find((e) => e.userId === m.userId && e.programmeId === voucher.v.programmeId)
              : undefined;
          return {
            ...m,
            progressPercent: enrol ? enrol.progressPercent : null,
            enrolmentStatus: enrol ? enrol.status : null,
          };
        }),
    })),
  });
}

export async function POST(req: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  const body = await req.json();
  const action = String(body.action || "");

  if (action === "create_org") {
    if (session.role !== "admin") {
      return NextResponse.json({ error: "Admin authorization required." }, { status: 403 });
    }
    const name = String(body.name || "").trim();
    const contactEmail = String(body.contactEmail || "").trim().toLowerCase();
    if (!name || !EMAIL_PATTERN.test(contactEmail)) {
      return NextResponse.json({ error: "Organisation name and a valid contact email are required." }, { status: 400 });
    }

    let ownerUserId: number | null = null;
    const ownerEmail = String(body.ownerEmail || "").trim().toLowerCase();
    if (ownerEmail) {
      const [owner] = await db.select({ id: users.id }).from(users).where(eq(users.email, ownerEmail)).limit(1);
      if (!owner) {
        return NextResponse.json({ error: "No AIEA account exists for the sponsor email." }, { status: 400 });
      }
      ownerUserId = owner.id;
    }

    const [created] = await db
      .insert(organizations)
      .values({
        name,
        contactEmail,
        country: String(body.country || "").trim() || null,
        ownerUserId,
      })
      .returning();

    await logAudit({
      actorId: session.id,
      actorEmail: session.email,
      action: "enterprise.org_created",
      entityType: "organization",
      entityId: created.id,
      details: { name },
    });
    return NextResponse.json({ organization: created }, { status: 201 });
  }

  if (action === "create_voucher") {
    if (session.role !== "admin") {
      return NextResponse.json({ error: "Admin authorization required." }, { status: 403 });
    }
    const orgId = Number(body.orgId);
    const programmeId = Number(body.programmeId);
    const seats = Math.floor(Number(body.seats));
    if (!orgId || !programmeId || !(seats >= 1 && seats <= 500)) {
      return NextResponse.json({ error: "Choose an organisation, a programme, and between 1 and 500 seats." }, { status: 400 });
    }

    const [created] = await db
      .insert(seatVouchers)
      .values({
        code: generateCode("AIEA-ORG"),
        orgId,
        programmeId,
        seatsTotal: seats,
      })
      .returning();

    await logAudit({
      actorId: session.id,
      actorEmail: session.email,
      action: "enterprise.voucher_created",
      entityType: "seat_voucher",
      entityId: created.id,
      details: { orgId, programmeId, seats },
    });
    return NextResponse.json({ voucher: created }, { status: 201 });
  }

  if (action === "invite") {
    const orgId = Number(body.orgId);
    const voucherId = Number(body.voucherId);
    if (!(await canSponsorOrg(session, orgId))) {
      return NextResponse.json({ error: "Only the organisation's sponsor can invite members." }, { status: 403 });
    }

    const [row] = await db
      .select({
        v: seatVouchers,
        orgName: organizations.name,
        programmeCode: programmes.code,
        programmeTitle: programmes.title,
      })
      .from(seatVouchers)
      .innerJoin(organizations, eq(seatVouchers.orgId, organizations.id))
      .innerJoin(programmes, eq(seatVouchers.programmeId, programmes.id))
      .where(and(eq(seatVouchers.id, voucherId), eq(seatVouchers.orgId, orgId)))
      .limit(1);

    if (!row) {
      return NextResponse.json({ error: "Voucher not found for this organisation." }, { status: 404 });
    }

    const raw: unknown[] = Array.isArray(body.emails) ? body.emails : [];
    const unique = [...new Set(raw.map((e) => String(e).trim().toLowerCase()).filter(Boolean))].slice(0, MAX_INVITES);

    let invited = 0;
    const skipped: string[] = [];

    for (const email of unique) {
      if (!EMAIL_PATTERN.test(email)) {
        skipped.push(email);
        continue;
      }
      const inserted = await db
        .insert(orgMembers)
        .values({ orgId, voucherId: row.v.id, email, status: "invited" })
        .onConflictDoNothing()
        .returning({ id: orgMembers.id });

      if (inserted.length === 0) {
        skipped.push(email);
        continue;
      }
      invited++;
      await sendEmail({
        to: email,
        subject: `${row.orgName} has sponsored your AIEA place`,
        text: `${row.orgName} has invited you to join ${row.programmeCode}: ${row.programmeTitle} at the Artificial Intelligence Excellence Academy at no cost.\n\nYour voucher code: ${row.v.code}\n\nSign in to your AIEA portal with this email address, open Dashboard and choose "Redeem a sponsor voucher". Seats are limited.\n\nLEARN. MASTER. EXCEL.`,
        logBody: false,
      });
    }

    await logAudit({
      actorId: session.id,
      actorEmail: session.email,
      action: "enterprise.members_invited",
      entityType: "organization",
      entityId: orgId,
      details: { invited, skipped: skipped.length },
    });
    return NextResponse.json({ ok: true, invited, skipped });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
