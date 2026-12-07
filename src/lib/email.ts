import { db } from "@/db";
import { emailOutbox } from "@/db/schema";

export interface EmailInput {
  to: string;
  subject: string;
  text: string;
  /** Set false for one-time codes so they are never stored in the outbox. */
  logBody?: boolean;
}

/**
 * Sends transactional email through Resend when RESEND_API_KEY is configured.
 * Every message is recorded in email_outbox so administrators can audit delivery.
 * Without a provider key, messages are held in the outbox (sandbox mode).
 */
export async function sendEmail(input: EmailInput): Promise<{ provider: string; status: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM || "AIEA Academy <no-reply@aiea.academy>";
  let provider = "sandbox";
  let status = "sent";
  let error: string | null = null;

  if (apiKey) {
    provider = "resend";
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [input.to],
          subject: input.subject,
          text: input.text,
        }),
      });
      if (!res.ok) {
        status = "failed";
        error = `Resend responded with HTTP ${res.status}`;
      }
    } catch (err) {
      status = "failed";
      error = err instanceof Error ? err.message : "Unknown email error";
    }
  }

  await db
    .insert(emailOutbox)
    .values({
      toEmail: input.to,
      subject: input.subject,
      bodyText: input.logBody === false ? "[redacted]" : input.text,
      provider,
      status,
      error,
    })
    .catch(() => {});

  return { provider, status };
}
