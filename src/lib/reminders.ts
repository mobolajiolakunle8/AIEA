import { db } from "@/db";
import { liveSessions, programmes, enrollments, users, notifications } from "@/db/schema";
import { eq, isNull } from "drizzle-orm";
import { sendEmail } from "./email";

const HORIZON_MS = 24 * 60 * 60 * 1000;

/**
 * Sends a portal notification and email to every enrolled learner for live
 * sessions starting within the next 24 hours. Each session is reminded once.
 */
export async function runReminders(): Promise<{ sessionsReminded: number; notificationsSent: number }> {
  const now = Date.now();
  const sessions = await db
    .select({ ls: liveSessions, prog: programmes })
    .from(liveSessions)
    .innerJoin(programmes, eq(liveSessions.programmeId, programmes.id))
    .where(isNull(liveSessions.reminderSentAt));

  let sessionsReminded = 0;
  let notificationsSent = 0;

  for (const { ls, prog } of sessions) {
    const startsAt = new Date(ls.scheduledAt).getTime();
    if (Number.isNaN(startsAt) || startsAt < now || startsAt > now + HORIZON_MS) continue;

    const when = new Date(startsAt).toUTCString();
    const learners = await db
      .select({ userId: enrollments.userId, email: users.email, name: users.name })
      .from(enrollments)
      .innerJoin(users, eq(enrollments.userId, users.id))
      .where(eq(enrollments.programmeId, prog.id));

    for (const learner of learners) {
      await db.insert(notifications).values({
        userId: learner.userId,
        title: `Live class in 24 hours: ${prog.code}`,
        body: `${ls.title} starts at ${when}.`,
        linkUrl: `/learn/${prog.slug}?view=live`,
      });
      await sendEmail({
        to: learner.email,
        subject: `Reminder: ${ls.title} (${prog.code})`,
        text: `Hello ${learner.name},\n\n${ls.title} starts at ${when} and runs for ${ls.durationMinutes} minutes.\n\nJoin from your AIEA Learning Portal: /learn/${prog.slug}?view=live\n\nLEARN. MASTER. EXCEL.`,
      });
      notificationsSent++;
    }

    await db
      .update(liveSessions)
      .set({ reminderSentAt: new Date() })
      .where(eq(liveSessions.id, ls.id));
    sessionsReminded++;
  }

  return { sessionsReminded, notificationsSent };
}
