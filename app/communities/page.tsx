import React from "react";
import Link from "next/link";
import { db } from "@/db";
import { communities, programmes, communityMemberships } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { Users, Lock, Unlock, ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Student Communities",
  description:
    "Private programme-specific student communities at AIEA for discussions, instructor Q&A, announcements, and peer resource sharing.",
};

export default async function CommunitiesDirectoryPage() {
  await ensureSeeded();
  const session = await getSessionUser();

  const allComms = await db
    .select({
      community: communities,
      programme: programmes,
    })
    .from(communities)
    .innerJoin(programmes, eq(communities.programmeId, programmes.id))
    .orderBy(asc(programmes.id));

  let memberCommIds = new Set<number>();
  if (session) {
    const memberships = await db
      .select({ communityId: communityMemberships.communityId })
      .from(communityMemberships)
      .where(eq(communityMemberships.userId, session.id));
    memberCommIds = new Set(memberships.map((m) => m.communityId));
  }

  return (
    <div className="bg-[#F4F6F9] pb-20">
      <section className="border-b border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#EEF3FD] px-3 py-1 text-xs font-bold text-[#2457C5]">
            <Users className="h-3.5 w-3.5" />
            <span>Cohort &amp; Faculty Collaboration</span>
          </div>
          <h1 className="font-heading mt-3 text-4xl font-extrabold text-[#090D16]">
            AIEA Dedicated Student Communities
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#64748B]">
            Every AIEA programme hosts its own private community for announcements,
            instructor Q&amp;A, peer discussions, and shared study guides. Access is
            restricted exclusively to admitted applicants, enrolled students, and assigned
            faculty.
          </p>
        </div>
      </section>

      <section className="mx-auto mt-12 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {allComms.map(({ community, programme }) => {
            const hasAccess =
              session?.role === "admin" ||
              (session?.role === "instructor" &&
                programme.instructorId === session.id) ||
              memberCommIds.has(community.id);

            return (
              <div
                key={community.id}
                className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-7 shadow-xs"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-[#111827] px-2.5 py-0.5 text-[11px] font-bold text-white">
                      {programme.code}
                    </span>
                    {hasAccess ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                        <Unlock className="h-3 w-3" />
                        Unlocked
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-[#64748B]">
                        <Lock className="h-3 w-3" />
                        Cohort Restricted
                      </span>
                    )}
                  </div>

                  <h2 className="font-heading mt-4 text-lg font-extrabold text-[#090D16]">
                    {community.name}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
                    {community.description}
                  </p>
                </div>

                <div className="mt-6 border-t border-slate-100 pt-4">
                  {hasAccess ? (
                    <Link
                      href={`/communities/${community.slug}`}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2457C5] py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                    >
                      <span>Enter Course Community</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : (
                    <div className="flex gap-2">
                      <Link
                        href={`/admissions?programme=${programme.slug}`}
                        className="flex-1 rounded-xl bg-[#111827] py-2.5 text-center text-xs font-semibold text-white hover:bg-[#2457C5]"
                      >
                        Apply to Unlock
                      </Link>
                      <Link
                        href={`/communities/${community.slug}`}
                        className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-[#64748B] hover:text-[#111827]"
                      >
                        Preview Gate
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
