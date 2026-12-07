import { db } from "@/db";
import { enrollments, organizations, programmes } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import type { SessionUser } from "./auth";

/** Admins and the programme's assigned instructor may manage its content. */
export async function isStaffForProgramme(session: SessionUser, programmeId: number): Promise<boolean> {
  if (session.role === "admin") return true;
  if (session.role !== "instructor") return false;
  const [prog] = await db
    .select({ instructorId: programmes.instructorId })
    .from(programmes)
    .where(eq(programmes.id, programmeId))
    .limit(1);
  return Boolean(prog && prog.instructorId === session.id);
}

export async function isEnrolled(userId: number, programmeId: number): Promise<boolean> {
  const [row] = await db
    .select({ id: enrollments.id })
    .from(enrollments)
    .where(and(eq(enrollments.userId, userId), eq(enrollments.programmeId, programmeId)))
    .limit(1);
  return Boolean(row);
}

/** Admins, or the organisation's sponsor (owner account), may manage its vouchers and invitations. */
export async function canSponsorOrg(session: SessionUser, orgId: number): Promise<boolean> {
  if (session.role === "admin") return true;
  const [org] = await db
    .select({ ownerUserId: organizations.ownerUserId })
    .from(organizations)
    .where(eq(organizations.id, orgId))
    .limit(1);
  return Boolean(org && org.ownerUserId === session.id);
}
