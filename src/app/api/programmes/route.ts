import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  programmes,
  faculties,
  users,
  communities,
  modules,
  lessons,
  communityMemberships,
  communityPosts,
} from "@/db/schema";
import { eq, asc, and } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { rebuildKnowledgeIndex } from "@/lib/rag";

export async function GET(req: Request) {
  try {
    await ensureSeeded();
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") || "").trim().toLowerCase();
    const facultySlug = searchParams.get("faculty") || "";
    const mode = searchParams.get("mode") || "";
    const tier = searchParams.get("tier") || "";
    const includeUnpublished = searchParams.get("all") === "true";

    const session = await getSessionUser();
    const canViewAll = includeUnpublished && session?.role === "admin";

    const rows = await db
      .select({
        programme: programmes,
        faculty: faculties,
        instructor: {
          id: users.id,
          name: users.name,
          title: users.title,
          avatarUrl: users.avatarUrl,
        },
      })
      .from(programmes)
      .innerJoin(faculties, eq(programmes.facultyId, faculties.id))
      .leftJoin(users, eq(programmes.instructorId, users.id))
      .where(canViewAll ? undefined : eq(programmes.published, true))
      .orderBy(asc(programmes.id));

    const filtered = rows.filter((row) => {
      if (facultySlug && row.faculty.slug !== facultySlug) return false;
      if (mode && row.programme.deliveryMode.toLowerCase() !== mode.toLowerCase()) {
        return false;
      }
      if (tier === "free" && !row.programme.isFree) return false;
      if (tier === "paid" && row.programme.isFree) return false;
      if (q) {
        const haystack =
          `${row.programme.title} ${row.programme.subtitle} ${row.programme.code} ${row.programme.level} ${row.faculty.name}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return NextResponse.json({
      programmes: filtered.map((r) => ({
        ...r.programme,
        faculty: r.faculty,
        instructor: r.instructor,
      })),
    });
  } catch (err) {
    console.error("GET /api/programmes error:", err);
    return NextResponse.json({ error: "Failed to load programmes" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
    }

    const body = await req.json();
    const title = String(body.title || "").trim();
    const subtitle = String(body.subtitle || "").trim();
    const code = String(body.code || "").trim().toUpperCase();
    const facultyId = Number(body.facultyId);
    const instructorId = body.instructorId ? Number(body.instructorId) : session.id;
    const level = String(body.level || "Professional Certificate");
    const deliveryMode = String(body.deliveryMode || "Instructor-Led");
    const durationWeeks = Number(body.durationWeeks) || 8;
    const weeklyHours = String(body.weeklyHours || "5–7 hrs/week");
    const priceUsd = Math.max(0, Number(body.priceUsd) || 0);
    const isFree = priceUsd === 0 || Boolean(body.isFree);
    const featured = Boolean(body.featured);
    const nextCohortDate = String(
      body.nextCohortDate || (isFree ? "Start Immediately (Self-Paced)" : "July 6, 2026")
    );
    const overview = String(
      body.overview ||
        "Rigorous AIEA applied programme equipping global professionals with practical technical and strategic mastery."
    );

    if (!title || !code || !facultyId) {
      return NextResponse.json(
        { error: "Title, programme code, and faculty are required." },
        { status: 400 }
      );
    }

    const slug = `${title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")}-${Date.now().toString().slice(-4)}`;

    const [created] = await db
      .insert(programmes)
      .values({
        slug,
        facultyId,
        instructorId,
        title,
        subtitle: subtitle || overview.slice(0, 120),
        code,
        level,
        deliveryMode,
        durationWeeks,
        weeklyHours,
        priceUsd: isFree ? 0 : priceUsd,
        isFree,
        featured,
        published: true,
        nextCohortDate,
        imageUrl: String(body.imageUrl || "/images/faculty-engineering.jpg"),
        overview,
        outcomes: Array.isArray(body.outcomes)
          ? body.outcomes
          : [
              "Master foundational principles and real-world system evaluation",
              "Complete an applied capstone reviewed against AIEA standards",
            ],
        prerequisites: String(body.prerequisites || "Analytical curiosity and commitment to weekly practice."),
        syllabusSummary: [
          {
            week: "Weeks 1–2",
            title: "Core Architecture & Foundations",
            topics: ["Institutional frameworks", "Evaluation baselines"],
          },
          {
            week: "Weeks 3–4",
            title: "Applied Systems & Capstone",
            topics: ["Practical implementation", "Final assessment"],
          },
        ],
      })
      .returning();

    // Auto-create starter module & lesson
    const [mod] = await db
      .insert(modules)
      .values({
        programmeId: created.id,
        title: `Module 1: Foundations — ${created.code}`,
        description: "Opening studio seminar and orientation.",
        sortOrder: 1,
      })
      .returning();

    await db.insert(lessons).values({
      moduleId: mod.id,
      programmeId: created.id,
      title: `1.1 Orientation Seminar: ${created.title}`,
      lessonType: "video",
      durationMinutes: 20,
      videoUrl: "studio-seminar-01",
      content: `### Welcome to ${created.title}\n\n${overview}`,
      sortOrder: 1,
    });

    // Auto-create dedicated student community for this programme
    const [comm] = await db
      .insert(communities)
      .values({
        programmeId: created.id,
        slug: created.slug,
        name: `${created.code} Cohort Community — ${created.title}`,
        description: `Private academic and peer community for applicants, enrolled learners, and faculty of ${created.title}.`,
        guidelines:
          "Engage constructively, cite evidence, and protect confidential workplace information.",
      })
      .returning();

    await db.insert(communityMemberships).values([
      {
        communityId: comm.id,
        userId: instructorId,
        memberRole: "instructor",
      },
      ...(instructorId !== session.id
        ? [{ communityId: comm.id, userId: session.id, memberRole: "admin" }]
        : []),
    ]);

    await db.insert(communityPosts).values({
      communityId: comm.id,
      authorId: instructorId,
      category: "announcement",
      title: `Welcome to ${created.code}`,
      body: `This dedicated community is open to all admitted applicants and enrolled students of ${created.title}.`,
      isPinned: true,
    });

    await rebuildKnowledgeIndex().catch(() => {});
    return NextResponse.json({ programme: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/programmes error:", err);
    return NextResponse.json({ error: "Failed to create programme" }, { status: 500 });
  }
}
