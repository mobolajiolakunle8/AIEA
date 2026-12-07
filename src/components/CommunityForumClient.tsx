"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  MessageSquare,
  Pin,
  ThumbsUp,
  Send,
  FileText,
  Megaphone,
  HelpCircle,
  Loader2,
  ArrowLeft,
  Users,
  BookOpen,
} from "lucide-react";

export interface CommunityPostItem {
  id: number;
  category: string;
  title: string;
  body: string;
  resourceLabel: string | null;
  resourceUrl: string | null;
  isPinned: boolean;
  upvotes: number;
  createdAt: string;
  author: {
    id: number;
    name: string;
    role: string;
    title: string | null;
    country: string | null;
  };
  replies: {
    id: number;
    body: string;
    createdAt: string;
    author: {
      id: number;
      name: string;
      role: string;
      title: string | null;
    };
  }[];
}

export function CommunityForumClient({
  community,
  programme,
  memberCount,
  memberRole,
  currentUserRole,
  initialPosts,
}: {
  community: {
    id: number;
    slug: string;
    name: string;
    description: string;
    guidelines: string;
  };
  programme: {
    id: number;
    slug: string;
    code: string;
    title: string;
  };
  memberCount: number;
  memberRole: string;
  currentUserRole: string;
  initialPosts: CommunityPostItem[];
}) {
  const [posts, setPosts] = useState<CommunityPostItem[]>(initialPosts);
  const [filterCat, setFilterCat] = useState<string>("all");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState("discussion");
  const [resourceLabel, setResourceLabel] = useState("");
  const [resourceUrl, setResourceUrl] = useState("");
  const [isPinned, setIsPinned] = useState(false);

  // "Ask about this lesson" deep link pre-fills a question thread.
  React.useEffect(() => {
    const ask = new URLSearchParams(window.location.search).get("ask");
    if (ask) {
      setTitle(`Question about: ${ask}`);
      setCategory("question");
    }
  }, []);
  const [posting, setPosting] = useState(false);

  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [replyingTo, setReplyingTo] = useState<number | null>(null);

  const canAnnounce =
    currentUserRole === "admin" || currentUserRole === "instructor";

  const refreshCommunity = async () => {
    const res = await fetch(`/api/communities/${community.slug}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      setPosts(data.posts || []);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setPosting(true);
    try {
      const res = await fetch(`/api/communities/${community.slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          body,
          category,
          resourceLabel: category === "resource" ? resourceLabel : null,
          resourceUrl: category === "resource" ? resourceUrl : null,
          isPinned: canAnnounce ? isPinned : false,
        }),
      });
      if (res.ok) {
        setTitle("");
        setBody("");
        setResourceLabel("");
        setResourceUrl("");
        setIsPinned(false);
        await refreshCommunity();
      }
    } finally {
      setPosting(false);
    }
  };

  const handleReply = async (postId: number) => {
    const text = (replyDrafts[postId] || "").trim();
    if (!text) return;
    setReplyingTo(postId);
    try {
      const res = await fetch(`/api/communities/posts/${postId}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: text }),
      });
      if (res.ok) {
        setReplyDrafts((prev) => ({ ...prev, [postId]: "" }));
        await refreshCommunity();
      }
    } finally {
      setReplyingTo(null);
    }
  };

  const handleUpvote = async (postId: number) => {
    await fetch(`/api/communities/posts/${postId}/reply`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "upvote" }),
    });
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, upvotes: p.upvotes + 1 } : p))
    );
  };

  const visiblePosts =
    filterCat === "all"
      ? posts
      : posts.filter((p) => p.category.toLowerCase() === filterCat);

  const badgeStyle = (cat: string) => {
    if (cat === "announcement") return "bg-amber-50 text-amber-800 border-amber-200";
    if (cat === "question") return "bg-[#EEF3FD] text-[#2457C5] border-blue-200";
    if (cat === "resource") return "bg-emerald-50 text-emerald-800 border-emerald-200";
    return "bg-slate-100 text-[#111827] border-slate-200";
  };

  return (
    <div className="bg-[#F4F6F9] pb-20">
      {/* Header */}
      <section className="border-b border-slate-200 bg-[#111827] py-10 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/communities"
            className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>All Course Communities</span>
          </Link>

          <div className="mt-4 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-md bg-[#2457C5] px-2.5 py-0.5 font-bold">
                  {programme.code}
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-semibold text-blue-200">
                  Access: {memberRole.toUpperCase()}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-300">
                  <Users className="h-3.5 w-3.5" />
                  {memberCount} Members
                </span>
              </div>
              <h1 className="font-heading mt-2 text-2xl font-extrabold sm:text-3xl">
                {community.name}
              </h1>
              <p className="mt-2 max-w-2xl text-xs leading-relaxed text-slate-300 sm:text-sm">
                {community.description}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href={`/learn/${programme.slug}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2457C5] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Open Course Lessons</span>
              </Link>
              <Link
                href={`/programmes/${programme.slug}`}
                className="rounded-xl border border-white/20 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
              >
                Programme Details
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-10 grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left Feed */}
        <div className="space-y-6 lg:col-span-8">
          {/* New Post Composer */}
          <form
            onSubmit={handleCreatePost}
            className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-base font-extrabold text-[#090D16]">
                Start a Cohort Thread
              </h2>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-xl border border-slate-200 bg-[#F4F6F9] px-3 py-1.5 text-xs font-semibold text-[#111827]"
              >
                <option value="discussion">Discussion</option>
                <option value="question">Question</option>
                <option value="resource">Resource Share</option>
                {canAnnounce && <option value="announcement">Official Announcement</option>}
              </select>
            </div>

            <input
              type="text"
              required
              placeholder="Clear thread title..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-4 py-2.5 text-sm focus:border-[#2457C5] focus:bg-white focus:outline-none"
            />
            <textarea
              required
              rows={3}
              placeholder="Share your insight, question, or study resource with peers and faculty..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] p-4 text-sm focus:border-[#2457C5] focus:bg-white focus:outline-none"
            />

            {category === "resource" && (
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="Resource Title (e.g. RAG Evaluation Notes)"
                  value={resourceLabel}
                  onChange={(e) => setResourceLabel(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Internal Path or URL (e.g. /resources)"
                  value={resourceUrl}
                  onChange={(e) => setResourceUrl(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2 text-xs"
                />
              </div>
            )}

            <div className="flex items-center justify-between">
              {canAnnounce ? (
                <label className="flex items-center gap-2 text-xs font-medium text-[#64748B]">
                  <input
                    type="checkbox"
                    checked={isPinned}
                    onChange={(e) => setIsPinned(e.target.checked)}
                  />
                  <span>Pin to top of community</span>
                </label>
              ) : (
                <span className="text-[11px] text-[#64748B]">
                  Visible only to verified members of {programme.code}
                </span>
              )}

              <button
                type="submit"
                disabled={posting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2457C5] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
              >
                {posting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>Publish Post</span>
              </button>
            </div>
          </form>

          {/* Category Filters */}
          <div className="flex flex-wrap gap-2">
            {[
              { id: "all", label: "All Posts" },
              { id: "announcement", label: "Announcements" },
              { id: "discussion", label: "Discussions" },
              { id: "question", label: "Questions" },
              { id: "resource", label: "Shared Resources" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterCat(f.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  filterCat === f.id
                    ? "bg-[#111827] text-white"
                    : "border border-slate-200 bg-white text-[#64748B] hover:text-[#111827]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Posts Feed */}
          <div className="space-y-4">
            {visiblePosts.map((post) => (
              <div
                key={post.id}
                className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${badgeStyle(
                        post.category
                      )}`}
                    >
                      {post.category === "announcement" && (
                        <Megaphone className="h-3 w-3" />
                      )}
                      {post.category === "question" && (
                        <HelpCircle className="h-3 w-3" />
                      )}
                      {post.category === "resource" && (
                        <FileText className="h-3 w-3" />
                      )}
                      {post.category === "discussion" && (
                        <MessageSquare className="h-3 w-3" />
                      )}
                      <span>{post.category}</span>
                    </span>
                    {post.isPinned && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2457C5]">
                        <Pin className="h-3 w-3" />
                        Pinned
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-[#64748B]">
                    {new Date(post.createdAt).toLocaleDateString()}
                  </span>
                </div>

                <h3 className="font-heading mt-3 text-lg font-extrabold text-[#090D16]">
                  {post.title}
                </h3>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#64748B]">
                  {post.body}
                </p>

                {post.resourceLabel && (
                  <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs">
                    <span className="font-bold text-emerald-900">
                      Shared Material:{" "}
                    </span>
                    {post.resourceUrl ? (
                      <Link
                        href={post.resourceUrl}
                        className="font-semibold text-[#2457C5] hover:underline"
                      >
                        {post.resourceLabel} →
                      </Link>
                    ) : (
                      <span>{post.resourceLabel}</span>
                    )}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#090D16]">{post.author.name}</span>
                    {(post.author.role === "instructor" ||
                      post.author.role === "admin") && (
                      <span className="rounded-full bg-[#111827] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                        {post.author.role}
                      </span>
                    )}
                    {post.author.country && (
                      <span className="text-[#64748B]">· {post.author.country}</span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleUpvote(post.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-[#111827] hover:border-[#2457C5] hover:text-[#2457C5]"
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    <span className="tabular-nums">{post.upvotes}</span>
                  </button>
                </div>

                {/* Replies */}
                <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-4">
                  {post.replies.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-2xl bg-[#F4F6F9] px-4 py-3 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#090D16]">{r.author.name}</span>
                        {(r.author.role === "instructor" ||
                          r.author.role === "admin") && (
                          <span className="rounded bg-[#2457C5] px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                            {r.author.role}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 leading-relaxed text-[#111827]">{r.body}</p>
                    </div>
                  ))}

                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      placeholder="Write a helpful reply..."
                      value={replyDrafts[post.id] || ""}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({
                          ...prev,
                          [post.id]: e.target.value,
                        }))
                      }
                      className="flex-1 rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2 text-xs focus:border-[#2457C5] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={replyingTo === post.id}
                      onClick={() => handleReply(post.id)}
                      className="rounded-xl bg-[#111827] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2457C5]"
                    >
                      Reply
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Community Guidelines */}
        <aside className="space-y-5 lg:col-span-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-6">
            <h3 className="font-heading text-base font-extrabold text-[#090D16]">
              Community Guidelines
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
              {community.guidelines}
            </p>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6">
            <h3 className="font-heading text-base font-extrabold text-[#090D16]">
              Need Administrative Help?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
              For private billing, timetable, or technical enquiries, message our
              centralized AIEA Support Desk inside your portal.
            </p>
            <Link
              href="/dashboard?tab=messages"
              className="mt-4 inline-block rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F4F6F9]"
            >
              Open Internal Support Desk
            </Link>
          </div>
        </aside>
      </section>
    </div>
  );
}
