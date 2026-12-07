import { NextResponse } from "next/server";
import { db } from "@/db";
import { lessons, enrollments } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { signMediaToken } from "@/lib/media-token";
import { signMuxPlaybackUrl } from "@/lib/mux";

export async function POST(req: Request) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const lessonId = Number(body.lessonId);
    const kind = body.kind === "material" ? "material" : "video";

    const [lesson] = await db.select().from(lessons).where(eq(lessons.id, lessonId)).limit(1);
    if (!lesson) {
      return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
    }

    if (session.role !== "admin" && session.role !== "instructor") {
      const [enrolment] = await db
        .select({ id: enrollments.id })
        .from(enrollments)
        .where(and(eq(enrollments.userId, session.id), eq(enrollments.programmeId, lesson.programmeId)))
        .limit(1);
      if (!enrolment) {
        return NextResponse.json({ error: "Enrolment required to access protected media." }, { status: 403 });
      }
    }

    const token = signMediaToken(session.id, lesson.id, lesson.programmeId, kind, 900);
    // Real HLS stream via Mux when a playback ID is configured; otherwise the studio fallback is used.
    const playbackUrl =
      kind === "video" && lesson.muxPlaybackId ? signMuxPlaybackUrl(lesson.muxPlaybackId, 900) : null;

    return NextResponse.json({
      token,
      expiresInSeconds: 900,
      playbackUrl,
      downloadUrl: `/api/materials/${lesson.id}/download?token=${encodeURIComponent(token)}`,
      streamMetadata: {
        lessonId: lesson.id,
        videoRef: lesson.videoUrl || "studio-seminar-01",
        durationMinutes: lesson.durationMinutes,
        chapters: [
          { time: "00:00", label: "Institutional Framing & Objectives" },
          { time: "06:30", label: "Systems Architecture Walkthrough" },
          { time: "14:15", label: "Evaluation Metrics & Failure Modes" },
          { time: "20:00", label: "Applied Takeaways & Checklist" },
        ],
      },
    });
  } catch (err) {
    console.error("POST /api/lms/media-token error:", err);
    return NextResponse.json({ error: "Failed to issue media token" }, { status: 500 });
  }
}
