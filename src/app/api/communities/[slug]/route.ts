import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  communities,
  communityMemberships,
  communityPosts,
  communityReplies,
  programmes,
  users,
} from "@/db/schema";
import { and, desc, eq, asc, count } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";

async function checkCommunityAccess(communityId: number, programmeInstructorId: number | null, userId: number, role: string) {
  if (role === "admin") return { allowed: true, memberRole: "admin" };
  if (role === "instructor" && programmeInstructorId === userId) {
    return { allowed: true, memberRole: "instructor" };
  }
  const [membership] = await db
    .select()
    .from(communityMemberships)
    .where(
      and(
        eq(communityMemberships.communityId, communityId),
        eq(communityMemberships.userId, userId)
      )
    )
    .limit(1);

  if (membership) {
    return { allowed: true, memberRole: membership.memberRole };
  }
  return { allowed: false, memberRole: null };
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    await ensureSeeded();
    const session = await getSessionUser();
    const { slug } = await context.params;

    const [row] = await db
      .select({
        community: communities,
        programme: programmes,
      })
      .from(communities)
      .innerJoin(programmes, eq(communities.programmeId, programmes.id))
      .where(eq(communities.slug, slug))
      .limit(1);

    if (!row) {
      return NextResponse.json({ error: "Community not found" }, { status: 404 });
    }

    const [{ value: memberCount }] = await db
      .select({ value: count() })
      .from(communityMemberships)
      .where(eq(communityMemberships.communityId, row.community.id));

    if (!session) {
      return NextResponse.json(
        {
          restricted: true,
          community: {
            id: row.community.id,
            slug: row.community.slug,
            name: row.community.name,
            description: row.community.description,
          },
          programme: {
            id: row.programme.id,
            slug: row.programme.slug,
            title: row.programme.title,
            code: row.programme.code,
          },
          memberCount: Number(memberCount),
        },
        { status: 403 }
      );
    }

    const access = await checkCommunityAccess(
      row.community.id,
      row.programme.instructorId,
      session.id,
      session.role
    );

    if (!access.allowed) {
      return NextResponse.json(
        {
          restricted: true,
          community: {
            id: row.community.id,
            slug: row.community.slug,
            name: row.community.name,
            description: row.community.description,
          },
          programme: {
            id: row.programme.id,
            slug: row.programme.slug,
            title: row.programme.title,
            code: row.programme.code,
          },
          memberCount: Number(memberCount),
        },
        { status: 403 }
      );
    }

    const posts = await db
      .select({
        post: communityPosts,
        author: {
          id: users.id,
          name: users.name,
          role: users.role,
          title: users.title,
          country: users.country,
        },
      })
      .from(communityPosts)
      .innerJoin(users, eq(communityPosts.authorId, users.id))
      .where(eq(communityPosts.communityId, row.community.id))
      .orderBy(desc(communityPosts.isPinned), desc(communityPosts.createdAt));

    const allReplies = await db
      .select({
        reply: communityReplies,
        author: {
          id: users.id,
          name: users.name,
          role: users.role,
          title: users.title,
        },
      })
      .from(communityReplies)
      .innerJoin(users, eq(communityReplies.authorId, users.id))
      .orderBy(asc(communityReplies.createdAt));

    const postIds = new Set(posts.map((p) => p.post.id));
    const repliesByPost = new Map<number, typeof allReplies>();
    for (const r of allReplies) {
      if (!postIds.has(r.reply.postId)) continue;
      const list = repliesByPost.get(r.reply.postId) || [];
      list.push(r);
      repliesByPost.set(r.reply.postId, list);
    }

    return NextResponse.json({
      restricted: false,
      memberRole: access.memberRole,
      memberCount: Number(memberCount),
      community: row.community,
      programme: row.programme,
      posts: posts.map((p) => ({
        ...p.post,
        author: p.author,
        replies: (repliesByPost.get(p.post.id) || []).map((r) => ({
          ...r.reply,
          author: r.author,
        })),
      })),
    });
  } catch (err) {
    console.error("GET /api/communities/[slug] error:", err);
    return NextResponse.json({ error: "Failed to load community" }, { status: 500 });
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { slug } = await context.params;
    const [row] = await db
      .select({
        community: communities,
        programme: programmes,
      })
      .from(communities)
      .innerJoin(programmes, eq(communities.programmeId, programmes.id))
      .where(eq(communities.slug, slug))
      .limit(1);

    if (!row) {
      return NextResponse.json({ error: "Community not found" }, { status: 404 });
    }

    const access = await checkCommunityAccess(
      row.community.id,
      row.programme.instructorId,
      session.id,
      session.role
    );

    if (!access.allowed) {
      return NextResponse.json(
        { error: "Access restricted to admitted applicants and enrolled learners of this programme." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const title = String(body.title || "").trim();
    const postBody = String(body.body || "").trim();
    let category = String(body.category || "discussion").toLowerCase();

    if (!["discussion", "question", "announcement", "resource"].includes(category)) {
      category = "discussion";
    }
    if (category === "announcement" && session.role === "student") {
      category = "discussion";
    }

    if (!title || !postBody) {
      return NextResponse.json(
        { error: "Post title and message body are required." },
        { status: 400 }
      );
    }

    const [created] = await db
      .insert(communityPosts)
      .values({
        communityId: row.community.id,
        authorId: session.id,
        category,
        title,
        body: postBody,
        resourceLabel: body.resourceLabel ? String(body.resourceLabel).trim() : null,
        resourceUrl: body.resourceUrl ? String(body.resourceUrl).trim() : null,
        isPinned:
          (session.role === "admin" || session.role === "instructor") &&
          Boolean(body.isPinned),
      })
      .returning();

    return NextResponse.json({ post: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/communities/[slug] error:", err);
    return NextResponse.json({ error: "Failed to publish post" }, { status: 500 });
  }
}
