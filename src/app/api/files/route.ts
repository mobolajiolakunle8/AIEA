import { NextResponse } from "next/server";
import { db } from "@/db";
import { lessons, lessonFiles, programmes } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { randomUUID } from "crypto";
import { getSessionUser } from "@/lib/auth";
import { isStaffForProgramme, isEnrolled } from "@/lib/access";
import { isS3Configured, putObject } from "@/lib/storage";
import { compressFile, byteSizeKb } from "@/lib/compress";

// Larger allowance when object storage is configured, because compressed
// originals do not have to fit in PostgreSQL.
const MAX_BYTES_DB = 10 * 1024 * 1024;
const MAX_BYTES_S3 = 50 * 1024 * 1024;

const ALLOWED_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  txt: "text/plain; charset=utf-8",
  md: "text/markdown; charset=utf-8",
  csv: "text/csv; charset=utf-8",
  json: "application/json",
  py: "text/x-python; charset=utf-8",
  ipynb: "application/x-ipynb+json",
  zip: "application/zip",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  tif: "image/tiff",
  tiff: "image/tiff",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
};

export async function GET(req: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  const lessonId = Number(new URL(req.url).searchParams.get("lessonId"));
  const [lesson] = await db.select().from(lessons).where(eq(lessons.id, lessonId)).limit(1);
  if (!lesson) {
    return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
  }

  const staff = await isStaffForProgramme(session, lesson.programmeId);
  if (!staff && !(await isEnrolled(session.id, lesson.programmeId))) {
    return NextResponse.json({ error: "Enrolment required." }, { status: 403 });
  }

  const rows = await db
    .select({
      id: lessonFiles.id,
      fileName: lessonFiles.fileName,
      contentType: lessonFiles.contentType,
      sizeBytes: lessonFiles.sizeBytes,
      kind: lessonFiles.kind,
      uploadedBy: lessonFiles.uploadedBy,
      createdAt: lessonFiles.createdAt,
    })
    .from(lessonFiles)
    .where(eq(lessonFiles.lessonId, lessonId))
    .orderBy(desc(lessonFiles.createdAt));

  // Learners only see course materials and their own submissions.
  const visible = staff ? rows : rows.filter((r) => r.kind === "material" || r.uploadedBy === session.id);
  return NextResponse.json({ files: visible, canManage: staff });
}

export async function POST(req: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  const form = await req.formData();
  const file = form.get("file");
  const lessonId = Number(form.get("lessonId"));
  const kind = form.get("kind") === "submission" ? "submission" : "material";

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Choose a file to upload." }, { status: 400 });
  }

  const storageConfigured = isS3Configured();
  const maxBytes = storageConfigured ? MAX_BYTES_S3 : MAX_BYTES_DB;
  if (file.size === 0 || file.size > maxBytes) {
    return NextResponse.json(
      {
        error: `Files must be between 1 byte and ${byteSizeKb(maxBytes)}${
          storageConfigured ? "" : " (raise this by configuring object storage)"
        }.`,
      },
      { status: 400 }
    );
  }

  const extension = (file.name.split(".").pop() || "").toLowerCase();
  const detectedType = ALLOWED_TYPES[extension];
  if (!detectedType) {
    return NextResponse.json(
      {
        error:
          "File type not allowed. Use PDF, TXT, MD, CSV, JSON, PY, IPYNB, ZIP, PNG, JPG, WEBP, TIFF, MP4, WEBM or MOV.",
      },
      { status: 400 }
    );
  }

  const [lesson] = await db.select().from(lessons).where(eq(lessons.id, lessonId)).limit(1);
  if (!lesson) {
    return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
  }
  const [prog] = await db
    .select({ id: programmes.id })
    .from(programmes)
    .where(eq(programmes.id, lesson.programmeId))
    .limit(1);

  const staff = await isStaffForProgramme(session, lesson.programmeId);
  if (kind === "material") {
    if (!staff) {
      return NextResponse.json(
        { error: "Only the programme's tutor can add course materials." },
        { status: 403 }
      );
    }
  } else {
    if (lesson.lessonType !== "assignment") {
      return NextResponse.json(
        { error: "Submissions can only be attached to assignment lessons." },
        { status: 400 }
      );
    }
    if (!staff && !(await isEnrolled(session.id, lesson.programmeId))) {
      return NextResponse.json({ error: "Enrolment required." }, { status: 403 });
    }
  }

  const rawBuffer = Buffer.from(await file.arrayBuffer());

  // Automatic compression to the smallest sensible size without visible quality loss.
  const compressed = await compressFile(rawBuffer, file.name, detectedType);

  let storageKey: string | null = null;
  let content: Buffer | null = null;
  if (storageConfigured) {
    const safeKey = compressed.fileName.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 120);
    storageKey = `programmes/${lesson.programmeId}/lessons/${lesson.id}/${randomUUID()}-${safeKey}`;
    await putObject(storageKey, compressed.buffer, compressed.contentType);
  } else {
    content = compressed.buffer;
  }

  const [created] = await db
    .insert(lessonFiles)
    .values({
      programmeId: prog?.id ?? lesson.programmeId,
      lessonId: lesson.id,
      uploadedBy: session.id,
      kind,
      fileName: compressed.fileName,
      contentType: compressed.contentType,
      sizeBytes: compressed.buffer.length,
      storageKey,
      content,
    })
    .returning({
      id: lessonFiles.id,
      fileName: lessonFiles.fileName,
      contentType: lessonFiles.contentType,
      sizeBytes: lessonFiles.sizeBytes,
      kind: lessonFiles.kind,
      createdAt: lessonFiles.createdAt,
    });

  const savedBytes = compressed.originalBytes - compressed.finalBytes;
  return NextResponse.json(
    {
      file: created,
      storage: storageKey ? "s3" : "database",
      compression: {
        method: compressed.method,
        note: compressed.note,
        originalBytes: compressed.originalBytes,
        finalBytes: compressed.finalBytes,
        originalSize: byteSizeKb(compressed.originalBytes),
        finalSize: byteSizeKb(compressed.finalBytes),
        saved: savedBytes > 0 ? byteSizeKb(savedBytes) : "0 KB",
        savedPercent: compressed.originalBytes
          ? Math.round((savedBytes / compressed.originalBytes) * 100)
          : 0,
      },
    },
    { status: 201 }
  );
}
