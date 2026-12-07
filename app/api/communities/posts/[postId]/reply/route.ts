import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  communityPosts,
  communityReplies,
  communities,
  communityMemberships,
  programmes,
} from "@/db/schema";
import { and, eq, sql } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";

async function verifyPostMembership(postId: number, userId: number, role: string) {
  const [postRow] = await db
    .select({
      post: communityPosts,
      community: communities,
      programme: programmes,
    })
    .from(communityPosts)
    .innerJoin(communities, eq(communityPosts.communityId, communities.id))
    .innerJoin(programmes, eq(communities.programmeId, programmes.id))
    .where(eq(communityPosts.id, postId))
    .limit(1);

  if (!postRow) return null;
  if (role === "admin") return postRow;
  if (role === "instructor" && postRow.programme.instructorId === userId) return postRow;

  const [member] = await db
    .select()
    .from(communityMemberships)
    .where(
      and(
        eq(communityMemberships.communityId, postRow.community.id),
        eq(communityMemberships.userId, userId)
      )
    )
    .limit(1);

  return member ? postRow : null;
}

export async function POST(
  req: Request,
  context: { params: Promise<{ postId: string }> }
) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { postId } = await context.params;
    const id = Number(postId);
    const verified = await verifyPostMembership(id, session.id, session.role);

    if (!verified) {
      return NextResponse.json(
        { error: "Not authorized for this course community." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const replyBody = String(body.body || "").trim();
    if (!replyBody) {
      return NextResponse.json({ error: "Reply text is required." }, { status: 400 });
    }

    const [reply] = await db
      .insert(communityReplies)
      .values({
        postId: id,
        authorId: session.id,
        body: replyBody,
      })
      .returning();

    return NextResponse.json({ reply }, { status: 201 });
  } catch (err) {
    console.error("POST reply error:", err);
    return NextResponse.json({ error: "Failed to add reply" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ postId: string }> }
) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { postId } = await context.params;
    const id = Number(postId);
    const verified = await verifyPostMembership(id, session.id, session.role);
    if (!verified) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    if (body.action === "upvote") {
      const [updated] = await db
        .update(communityPosts)
        .set({ upvotes: sql`${communityPosts.upvotes} + 1` })
        .where(eq(communityPosts.id, id))
        .returning();
      return NextResponse.json({ post: updated });
    }

    if (
      body.action === "toggle_pin" &&
      (session.role === "admin" || session.role === "instructor")
    ) {
      const [updated] = await db
        .update(communityPosts)
        .set({ isPinned: !verified.post.isPinned })
        .where(eq(communityPosts.id, id))
        .returning();
      return NextResponse.json({ post: updated });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (err) {
    console.error("PATCH post error:", err);
    return NextResponse.json({ error: "Failed to update post" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ postId: string }> }
) {
  const session = await getSessionUser();
  if (!session || (session.role !== "admin" && session.role !== "instructor")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { postId } = await context.params;
  await db.delete(communityPosts).where(eq(communityPosts.id, Number(postId)));
  return NextResponse.json({ ok: true });
}
