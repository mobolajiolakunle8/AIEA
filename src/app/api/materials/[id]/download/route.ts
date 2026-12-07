import { NextResponse } from "next/server";
import { db } from "@/db";
import { lessons, enrollments } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { verifyMediaToken } from "@/lib/media-token";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const lessonId = Number(id);
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token");

  const session = await getSessionUser();

  let authorized = false;

  if (token) {
    const payload = verifyMediaToken(token);
    if (payload && payload.lid === lessonId) {
      authorized = true;
    }
  }

  const [lesson] = await db
    .select()
    .from(lessons)
    .where(eq(lessons.id, lessonId))
    .limit(1);

  if (!lesson) {
    return NextResponse.json({ error: "Material not found" }, { status: 404 });
  }

  if (!authorized && session) {
    if (session.role === "admin" || session.role === "instructor") {
      authorized = true;
    } else {
      const [enrol] = await db
        .select({ id: enrollments.id })
        .from(enrollments)
        .where(
          and(
            eq(enrollments.userId, session.id),
            eq(enrollments.programmeId, lesson.programmeId)
          )
        )
        .limit(1);
      if (enrol) authorized = true;
    }
  }

  if (!authorized) {
    return NextResponse.json(
      { error: "Enrolment or valid signed media token required." },
      { status: session ? 403 : 401 }
    );
  }

  const filename = (lesson.downloadableTitle || `AIEA-Lesson-${lesson.id}.md`).replace(
    /[^a-zA-Z0-9._-]/g,
    "_"
  );
  const content =
    lesson.downloadableContent ||
    `# ${lesson.title}\n\n${lesson.content}\n\n---\nArtificial Intelligence Excellence Academy (AIEA) — LEARN. MASTER. EXCEL.`;

  return new NextResponse(content, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
