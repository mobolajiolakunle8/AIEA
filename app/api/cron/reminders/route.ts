import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { runReminders } from "@/lib/reminders";

/**
 * Scheduled job endpoint. Call every 15 minutes from your scheduler, for example:
 *   curl -H "Authorization: Bearer $CRON_SECRET" https://your-domain/api/cron/reminders
 * Administrators may also trigger it from the Operations Console.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const authorization = req.headers.get("authorization") || "";
  const schedulerAuthorised = Boolean(secret) && authorization === `Bearer ${secret}`;

  if (!schedulerAuthorised) {
    const session = await getSessionUser();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const result = await runReminders();
  return NextResponse.json({ ok: true, ...result, ranAt: new Date().toISOString() });
}
