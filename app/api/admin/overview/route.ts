import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  users,
  programmes,
  faculties,
  applications,
  enrollments,
  payments,
  certificates,
  supportMessages,
  cmsContent,
  analyticsEvents,
  communities,
  notifications,
} from "@/db/schema";
import { desc, eq, count } from "drizzle-orm";
import { getSessionUser, hashPassword } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { rebuildKnowledgeIndex } from "@/lib/rag";
import { logAudit, sanitizeDetails } from "@/lib/audit";

export async function GET() {
  try {
    await ensureSeeded();
    const session = await getSessionUser();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
    }

    const [
      allUsers,
      allFaculties,
      allProgrammes,
      allApplications,
      allPayments,
      allCertificates,
      allMessages,
      allCms,
      allCommunities,
      allAnalytics,
      [{ value: enrolmentCount }],
    ] = await Promise.all([
      db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
          country: users.country,
          title: users.title,
          isActive: users.isActive,
          createdAt: users.createdAt,
        })
        .from(users)
        .orderBy(desc(users.createdAt)),
      db.select().from(faculties),
      db.select().from(programmes).orderBy(desc(programmes.id)),
      db.select().from(applications).orderBy(desc(applications.createdAt)),
      db.select().from(payments).orderBy(desc(payments.paidAt)),
      db.select().from(certificates).orderBy(desc(certificates.issuedAt)),
      db.select().from(supportMessages).orderBy(desc(supportMessages.createdAt)),
      db.select().from(cmsContent).orderBy(desc(cmsContent.updatedAt)),
      db.select().from(communities),
      db.select().from(analyticsEvents).orderBy(desc(analyticsEvents.createdAt)).limit(50),
      db.select({ value: count() }).from(enrollments),
    ]);

    const totalRevenueUsd = allPayments
      .filter((p) => p.status === "completed")
      .reduce((acc, p) => acc + p.amountUsd, 0);

    return NextResponse.json({
      metrics: {
        totalUsers: allUsers.length,
        totalStudents: allUsers.filter((u) => u.role === "student").length,
        totalInstructors: allUsers.filter((u) => u.role === "instructor").length,
        totalEnrolments: Number(enrolmentCount),
        totalApplications: allApplications.length,
        totalRevenueUsd,
        openSupportTickets: allMessages.filter((m) => m.status !== "resolved").length,
        validCertificates: allCertificates.filter((c) => c.status === "valid").length,
      },
      users: allUsers,
      faculties: allFaculties,
      programmes: allProgrammes,
      applications: allApplications,
      payments: allPayments,
      certificates: allCertificates,
      supportMessages: allMessages,
      cmsContent: allCms,
      communities: allCommunities,
      analyticsEvents: allAnalytics,
    });
  } catch (err) {
    console.error("GET /api/admin/overview error:", err);
    return NextResponse.json({ error: "Failed to load admin overview" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
    }

    const body = await req.json();
    const entity = String(body.entity || "");

    await logAudit({
      actorId: session.id,
      actorEmail: session.email,
      action: `admin.${entity || "unknown"}`,
      entityType: entity || "unknown",
      entityId: String(body.userId ?? body.id ?? body.key ?? ""),
      details: sanitizeDetails(body as Record<string, unknown>),
    });

    if (entity === "user_role") {
      const userId = Number(body.userId);
      const role = String(body.role || "student");
      const isActive = typeof body.isActive === "boolean" ? body.isActive : true;
      const [updated] = await db
        .update(users)
        .set({ role, isActive })
        .where(eq(users.id, userId))
        .returning({
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
          isActive: users.isActive,
        });
      return NextResponse.json({ user: updated });
    }

    if (entity === "create_instructor") {
      const name = String(body.name || "").trim();
      const email = String(body.email || "").trim().toLowerCase();
      const title = String(body.title || "Visiting AI Faculty").trim();
      const country = String(body.country || "Global").trim();
      const password = String(body.password || "AieaTeach2026!");
      if (!name || !email) {
        return NextResponse.json({ error: "Name and email required" }, { status: 400 });
      }
      const [created] = await db
        .insert(users)
        .values({
          name,
          email,
          passwordHash: hashPassword(password),
          role: "instructor",
          title,
          country,
        })
        .returning();
      return NextResponse.json({ user: created }, { status: 201 });
    }

    if (entity === "application_status") {
      const id = Number(body.id);
      const status = String(body.status || "admitted");
      const [updated] = await db
        .update(applications)
        .set({ status })
        .where(eq(applications.id, id))
        .returning();

      if (updated?.userId) {
        await db.insert(notifications).values({
          userId: updated.userId,
          title: `Application Status Updated (${updated.referenceCode})`,
          body: `Your application status has been updated to: ${status.toUpperCase()}.`,
          linkUrl: "/dashboard",
        });
      }
      return NextResponse.json({ application: updated });
    }

    if (entity === "payment_status") {
      const id = Number(body.id);
      const status = String(body.status || "completed");
      const [updated] = await db
        .update(payments)
        .set({ status })
        .where(eq(payments.id, id))
        .returning();
      return NextResponse.json({ payment: updated });
    }

    if (entity === "cms_upsert") {
      const key = String(body.key || "").trim();
      const title = String(body.title || "").trim();
      const category = String(body.category || "faq").trim();
      const content = String(body.content || "").trim();
      if (!key || !title || !content) {
        return NextResponse.json(
          { error: "Key, title, and content are required." },
          { status: 400 }
        );
      }

      const [existing] = await db
        .select()
        .from(cmsContent)
        .where(eq(cmsContent.key, key))
        .limit(1);

      if (existing) {
        const [updated] = await db
          .update(cmsContent)
          .set({ title, category, content, updatedAt: new Date() })
          .where(eq(cmsContent.id, existing.id))
          .returning();
        await rebuildKnowledgeIndex().catch(() => {});
        return NextResponse.json({ cms: updated });
      } else {
        const [created] = await db
          .insert(cmsContent)
          .values({
            key,
            title,
            category,
            content,
            metadata: body.metadata || { section: "General" },
          })
          .returning();
        await rebuildKnowledgeIndex().catch(() => {});
        return NextResponse.json({ cms: created }, { status: 201 });
      }
    }

    return NextResponse.json({ error: "Unknown entity update" }, { status: 400 });
  } catch (err) {
    console.error("PATCH /api/admin/overview error:", err);
    return NextResponse.json({ error: "Admin update failed" }, { status: 500 });
  }
}
