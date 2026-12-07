import { NextResponse } from "next/server";
import { db } from "@/db";
import { lessonFiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { isStaffForProgramme, isEnrolled } from "@/lib/access";
import { deleteObject, isS3Configured, presignedDownloadUrl } from "@/lib/storage";

async function loadAuthorised(fileId: number, userId: number, role: "student" | "instructor" | "admin") {
  const [file] = await db.select().from(lessonFiles).where(eq(lessonFiles.id, fileId)).limit(1);
  if (!file) return { file: null, allowed: false, staff: false };
  const session = { id: userId, role } as Parameters<typeof isStaffForProgramme>[0];
  const staff = await isStaffForProgramme(session, file.programmeId);
  let allowed = staff;
  if (!allowed) {
    allowed =
      file.kind === "material"
        ? await isEnrolled(userId, file.programmeId)
        : file.uploadedBy === userId;
  }
  return { file, allowed, staff };
}

export async function GET(_req: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  const { id } = await context.params;
  const { file, allowed } = await loadAuthorised(Number(id), session.id, session.role);
  if (!file) return NextResponse.json({ error: "File not found." }, { status: 404 });
  if (!allowed) return NextResponse.json({ error: "Access denied." }, { status: 403 });

  const safeName = file.fileName.replace(/"/g, "");

  if (file.storageKey) {
    if (!isS3Configured()) {
      return NextResponse.json({ error: "File storage is not configured." }, { status: 503 });
    }
    // Short-lived pre-signed link; the file never passes through the app server.
    const url = await presignedDownloadUrl(file.storageKey, safeName, 300);
    return NextResponse.redirect(url, 302);
  }

  if (!file.content) {
    return NextResponse.json({ error: "File content is missing." }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(file.content), {
    status: 200,
    headers: {
      "Content-Type": file.contentType,
      "Content-Disposition": `attachment; filename="${safeName}"`,
      "Cache-Control": "private, no-store",
    },
  });
}

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  const { id } = await context.params;
  const { file, staff } = await loadAuthorised(Number(id), session.id, session.role);
  if (!file) return NextResponse.json({ error: "File not found." }, { status: 404 });
  if (!staff) return NextResponse.json({ error: "Only instructors can remove files." }, { status: 403 });

  if (file.storageKey && isS3Configured()) {
    await deleteObject(file.storageKey).catch(() => {});
  }
  await db.delete(lessonFiles).where(eq(lessonFiles.id, file.id));
  return NextResponse.json({ ok: true });
}
