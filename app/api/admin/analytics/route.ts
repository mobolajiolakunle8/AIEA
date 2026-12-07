import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  enrollments,
  programmes,
  users,
  payments,
  quizAttempts,
  applications,
} from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const session = await getSessionUser();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  const [enrols, progs, people, pays, quiz, apps] = await Promise.all([
    db.select().from(enrollments),
    db.select({ id: programmes.id, code: programmes.code, title: programmes.title }).from(programmes),
    db.select({ country: users.country, role: users.role }).from(users),
    db.select().from(payments),
    db.select({ passed: quizAttempts.passed }).from(quizAttempts),
    db.select({ status: applications.status }).from(applications),
  ]);

  const monthMap = new Map<string, number>();
  for (const e of enrols) {
    const month = e.enrolledAt.toISOString().slice(0, 7);
    monthMap.set(month, (monthMap.get(month) ?? 0) + 1);
  }
  const enrolmentsByMonth = [...monthMap.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, count]) => ({ month, count }));

  const completionByProgramme = progs.map((p) => {
    const rows = enrols.filter((e) => e.programmeId === p.id);
    return {
      code: p.code,
      title: p.title,
      enrolled: rows.length,
      completed: rows.filter((e) => e.status === "completed").length,
      avgProgress: rows.length
        ? Math.round(rows.reduce((sum, e) => sum + e.progressPercent, 0) / rows.length)
        : 0,
    };
  });

  const countryMap = new Map<string, number>();
  for (const person of people) {
    if (person.role !== "student") continue;
    const country = (person.country || "Unspecified").split("/")[0].trim();
    countryMap.set(country, (countryMap.get(country) ?? 0) + 1);
  }
  const countryDistribution = [...countryMap.entries()]
    .map(([country, count]) => ({ country, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const passed = quiz.filter((q) => q.passed).length;
  const quizPassRate = {
    attempts: quiz.length,
    passed,
    rate: quiz.length ? Math.round((passed / quiz.length) * 100) : 0,
  };

  const revenueByProgramme = progs
    .map((p) => ({
      code: p.code,
      revenueUsd: pays
        .filter((x) => x.programmeId === p.id && x.status === "completed")
        .reduce((sum, x) => sum + x.amountUsd, 0),
    }))
    .filter((r) => r.revenueUsd > 0);

  const statusMap = new Map<string, number>();
  for (const a of apps) statusMap.set(a.status, (statusMap.get(a.status) ?? 0) + 1);
  const applicationsByStatus = [...statusMap.entries()].map(([status, count]) => ({ status, count }));

  return NextResponse.json({
    totals: {
      students: people.filter((p) => p.role === "student").length,
      enrolments: enrols.length,
      completions: enrols.filter((e) => e.status === "completed").length,
      revenueUsd: pays.filter((p) => p.status === "completed").reduce((s, p) => s + p.amountUsd, 0),
    },
    enrolmentsByMonth,
    completionByProgramme,
    countryDistribution,
    quizPassRate,
    revenueByProgramme,
    applicationsByStatus,
  });
}
