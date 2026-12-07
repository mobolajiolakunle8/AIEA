import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import {
  communities,
  programmes,
  communityMemberships,
  communityPosts,
  communityReplies,
  users,
} from "@/db/schema";
import { and, asc, count, desc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { CommunityForumClient } from "@/components/CommunityForumClient";
import { Lock } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CommunitySlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await ensureSeeded();
  const { slug } = await params;
  const session = await getSessionUser();

  const [row] = await db
    .select({
      community: communities,
      programme: programmes,
    })
    .from(communities)
    .innerJoin(programmes, eq(communities.programmeId, programmes.id))
    .where(eq(communities.slug, slug))
    .limit(1);

  if (!row) notFound();

  const [{ value: memberCount }] = await db
    .select({ value: count() })
    .from(communityMemberships)
    .where(eq(communityMemberships.communityId, row.community.id));

  let hasAccess = false;
  let memberRole = "guest";

  if (session) {
    if (session.role === "admin") {
      hasAccess = true;
      memberRole = "admin";
    } else if (
      session.role === "instructor" &&
      row.programme.instructorId === session.id
    ) {
      hasAccess = true;
      memberRole = "instructor";
    } else {
      const [membership] = await db
        .select()
        .from(communityMemberships)
        .where(
          and(
            eq(communityMemberships.communityId, row.community.id),
            eq(communityMemberships.userId, session.id)
          )
        )
        .limit(1);
      if (membership) {
        hasAccess = true;
        memberRole = membership.memberRole;
      }
    }
  }

  if (!hasAccess || !session) {
    return (
      <div className="bg-[#F4F6F9] py-20">
        <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF3FD] text-[#2457C5]">
            <Lock className="h-6 w-6" />
          </div>
          <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#2457C5]">
            {row.programme.code} Private Cohort Community
          </p>
          <h1 className="font-heading mt-1 text-2xl font-extrabold text-[#090D16]">
            Access Restricted to Programme Members
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#64748B]">
            This community is reserved exclusively for admitted applicants, enrolled
            learners, and faculty of{" "}
            <strong className="text-[#090D16]">{row.programme.title}</strong>.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {!session && (
              <Link
                href={`/login?redirect=/communities/${slug}`}
                className="rounded-xl border border-slate-300 px-5 py-2.5 text-xs font-semibold text-[#111827] hover:bg-[#F4F6F9]"
              >
                Sign In to Account
              </Link>
            )}
            <Link
              href={`/admissions?programme=${row.programme.slug}`}
              className="rounded-xl bg-[#2457C5] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              Apply to Unlock Community
            </Link>
          </div>
        </div>
      </div>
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

  const postIdSet = new Set(posts.map((p) => p.post.id));
  const replyMap = new Map<number, typeof allReplies>();
  for (const r of allReplies) {
    if (!postIdSet.has(r.reply.postId)) continue;
    const list = replyMap.get(r.reply.postId) || [];
    list.push(r);
    replyMap.set(r.reply.postId, list);
  }

  return (
    <CommunityForumClient
      community={row.community}
      programme={{
        id: row.programme.id,
        slug: row.programme.slug,
        code: row.programme.code,
        title: row.programme.title,
      }}
      memberCount={Number(memberCount)}
      memberRole={memberRole}
      currentUserRole={session.role}
      initialPosts={posts.map((p) => ({
        ...p.post,
        createdAt: p.post.createdAt.toISOString(),
        author: p.author,
        replies: (replyMap.get(p.post.id) || []).map((r) => ({
          id: r.reply.id,
          body: r.reply.body,
          createdAt: r.reply.createdAt.toISOString(),
          author: r.author,
        })),
      }))}
    />
  );
}
