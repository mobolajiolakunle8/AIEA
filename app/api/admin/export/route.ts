import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  applications,
  enrollments,
  users,
  programmes,
  payments,
  certificates,
} from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { toCsv } from "@/lib/csv";

type Column = { key: string; label: string };

export async function GET(req: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  const type = new URL(req.url).searchParams.get("type") || "";
  let rows: Record<string, unknown>[] = [];
  let columns: Column[] = [];

  if (type === "applications") {
    rows = await db
      .select({
        referenceCode: applications.referenceCode,
        applicantName: applications.applicantName,
        applicantEmail: applications.applicantEmail,
        country: applications.country,
        currentRole: applications.currentRole,
        preferredMode: applications.preferredMode,
        status: applications.status,
        createdAt: applications.createdAt,
      })
      .from(applications);
    columns = [
      { key: "referenceCode", label: "Reference" },
      { key: "applicantName", label: "Name" },
      { key: "applicantEmail", label: "Email" },
      { key: "country", label: "Country" },
      { key: "currentRole", label: "Role" },
      { key: "preferredMode", label: "Mode" },
      { key: "status", label: "Status" },
      { key: "createdAt", label: "Applied" },
    ];
  } else if (type === "enrolments") {
    rows = await db
      .select({
        learnerName: users.name,
        learnerEmail: users.email,
        programmeCode: programmes.code,
        programmeTitle: programmes.title,
        status: enrollments.status,
        progressPercent: enrollments.progressPercent,
        enrolledAt: enrollments.enrolledAt,
        completedAt: enrollments.completedAt,
      })
      .from(enrollments)
      .innerJoin(users, eq(enrollments.userId, users.id))
      .innerJoin(programmes, eq(enrollments.programmeId, programmes.id));
    columns = [
      { key: "learnerName", label: "Learner" },
      { key: "learnerEmail", label: "Email" },
      { key: "programmeCode", label: "Code" },
      { key: "programmeTitle", label: "Programme" },
      { key: "status", label: "Status" },
      { key: "progressPercent", label: "Progress %" },
      { key: "enrolledAt", label: "Enrolled" },
      { key: "completedAt", label: "Completed" },
    ];
  } else if (type === "certificates") {
    rows = await db
      .select({
        verificationCode: certificates.verificationCode,
        recipientName: certificates.recipientName,
        programmeTitle: certificates.programmeTitle,
        distinction: certificates.distinction,
        status: certificates.status,
        issuedAt: certificates.issuedAt,
      })
      .from(certificates);
    columns = [
      { key: "verificationCode", label: "Verification ID" },
      { key: "recipientName", label: "Recipient" },
      { key: "programmeTitle", label: "Programme" },
      { key: "distinction", label: "Standing" },
      { key: "status", label: "Status" },
      { key: "issuedAt", label: "Issued" },
    ];
  } else if (type === "payments") {
    rows = await db
      .select({
        transactionRef: payments.transactionRef,
        amountUsd: payments.amountUsd,
        currency: payments.currency,
        paymentMethod: payments.paymentMethod,
        status: payments.status,
        paidAt: payments.paidAt,
      })
      .from(payments);
    columns = [
      { key: "transactionRef", label: "Reference" },
      { key: "amountUsd", label: "Amount (USD)" },
      { key: "currency", label: "Currency" },
      { key: "paymentMethod", label: "Method" },
      { key: "status", label: "Status" },
      { key: "paidAt", label: "Paid" },
    ];
  } else if (type === "users") {
    rows = await db
      .select({
        name: users.name,
        email: users.email,
        role: users.role,
        country: users.country,
        title: users.title,
        isActive: users.isActive,
        createdAt: users.createdAt,
      })
      .from(users);
    columns = [
      { key: "name", label: "Name" },
      { key: "email", label: "Email" },
      { key: "role", label: "Role" },
      { key: "country", label: "Country" },
      { key: "title", label: "Title" },
      { key: "isActive", label: "Active" },
      { key: "createdAt", label: "Joined" },
    ];
  } else {
    return NextResponse.json({ error: "Unknown export type." }, { status: 400 });
  }

  const stamp = new Date().toISOString().slice(0, 10);
  // UTF-8 BOM so spreadsheet applications read accented names correctly.
  return new NextResponse("\ufeff" + toCsv(rows, columns), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="aiea-${type}-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
