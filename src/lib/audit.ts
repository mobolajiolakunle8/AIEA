import { db } from "@/db";
import { auditLogs } from "@/db/schema";

export type AuditDetails = Record<string, string | number | boolean | null>;

const SENSITIVE_KEY = /password|secret|token|otp|code|hash/i;

/** Removes credentials and oversized values before a request body is written to the audit log. */
export function sanitizeDetails(body: Record<string, unknown>): AuditDetails {
  const out: AuditDetails = {};
  for (const [key, value] of Object.entries(body)) {
    if (SENSITIVE_KEY.test(key)) continue;
    if (value === null || typeof value === "number" || typeof value === "boolean") {
      out[key] = value;
    } else if (typeof value === "string") {
      out[key] = value.slice(0, 200);
    }
  }
  return out;
}

export async function logAudit(input: {
  actorId?: number | null;
  actorEmail?: string | null;
  action: string;
  entityType: string;
  entityId?: string | number | null;
  details?: AuditDetails;
  ipAddress?: string | null;
}): Promise<void> {
  try {
    await db.insert(auditLogs).values({
      actorId: input.actorId ?? null,
      actorEmail: input.actorEmail ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId == null ? null : String(input.entityId),
      details: input.details ?? null,
      ipAddress: input.ipAddress ?? null,
    });
  } catch {
    // Auditing must never break the request that triggered it.
  }
}
