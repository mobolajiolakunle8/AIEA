import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { AdminPortalClient } from "@/components/AdminPortalClient";

export const dynamic = "force-dynamic";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await ensureSeeded();
  const session = await getSessionUser();
  if (!session) {
    redirect("/login?redirect=/admin");
  }
  if (session.role !== "admin") {
    redirect(session.role === "instructor" ? "/instructor" : "/dashboard");
  }

  const params = await searchParams;
  return <AdminPortalClient initialTab={params.tab || "overview"} />;
}
