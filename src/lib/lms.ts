import { db } from "@/db";
import {
  lessons,
  lessonProgress,
  enrollments,
  certificates,
  programmes,
  users,
  notifications,
} from "@/db/schema";
import { and, eq, count } from "drizzle-orm";
import { randomBytes } from "crypto";

export function generateCode(prefix: string): string {
  const yr = new Date().getFullYear();
  const rnd = randomBytes(2).toString("hex").toUpperCase();
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${yr}-${rnd}-${num}`;
}

export async function recalculateProgrammeProgress(
  userId: number,
  programmeId: number
): Promise<{ progressPercent: number; certificateCode: string | null }> {
  const [{ value: totalLessonsCount }] = await db
    .select({ value: count() })
    .from(lessons)
    .where(eq(lessons.programmeId, programmeId));

  const [{ value: completedCount }] = await db
    .select({ value: count() })
    .from(lessonProgress)
    .where(
      and(
        eq(lessonProgress.userId, userId),
        eq(lessonProgress.programmeId, programmeId),
        eq(lessonProgress.completed, true)
      )
    );

  const total = Number(totalLessonsCount) || 1;
  const done = Number(completedCount) || 0;
  const progressPercent = Math.min(100, Math.round((done / total) * 100));
  const isComplete = progressPercent >= 100;

  await db
    .update(enrollments)
    .set({
      progressPercent,
      status: isComplete ? "completed" : "active",
      completedAt: isComplete ? new Date() : null,
    })
    .where(
      and(
        eq(enrollments.userId, userId),
        eq(enrollments.programmeId, programmeId)
      )
    );

  let certificateCode: string | null = null;

  if (isComplete) {
    const [existingCert] = await db
      .select()
      .from(certificates)
      .where(
        and(
          eq(certificates.userId, userId),
          eq(certificates.programmeId, programmeId)
        )
      )
      .limit(1);

    if (existingCert) {
      certificateCode = existingCert.verificationCode;
    } else {
      const [prog] = await db
        .select()
        .from(programmes)
        .where(eq(programmes.id, programmeId))
        .limit(1);
      const [student] = await db
        .select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      let instructorName = "AIEA Academic Board";
      if (prog?.instructorId) {
        const [inst] = await db
          .select({ name: users.name })
          .from(users)
          .where(eq(users.id, prog.instructorId))
          .limit(1);
        if (inst) instructorName = inst.name;
      }

      if (prog && student) {
        const code = generateCode("AIEA");
        await db.insert(certificates).values({
          verificationCode: code,
          userId,
          programmeId,
          recipientName: student.name,
          programmeTitle: prog.title,
          distinction: "Completed with Merit",
          instructorName,
          status: "valid",
        });

        await db.insert(notifications).values({
          userId,
          title: `Certificate Issued: ${code}`,
          body: `Congratulations on completing ${prog.title}. Your verifiable AIEA Certificate is now active.`,
          linkUrl: `/verify/${code}`,
        });

        certificateCode = code;
      }
    }
  }

  return { progressPercent, certificateCode };
}
