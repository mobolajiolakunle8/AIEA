import { db } from "@/db";
import { siteContent } from "@/db/schema";
import { asc } from "drizzle-orm";

export type SiteContentMap = Record<string, string>;

export async function getSiteContentMap(): Promise<SiteContentMap> {
  try {
    const rows = await db.select().from(siteContent).orderBy(asc(siteContent.sortOrder));
    const map: SiteContentMap = {};
    for (const row of rows) map[row.key] = row.value;
    return map;
  } catch {
    return {};
  }
}

export async function getSiteSections(): Promise<
  { section: string; items: { key: string; label: string; value: string; fieldType: string }[] }[]
> {
  try {
    const rows = await db.select().from(siteContent).orderBy(asc(siteContent.sortOrder));
    const grouped = new Map<string, { key: string; label: string; value: string; fieldType: string }[]>();
    for (const row of rows) {
      const list = grouped.get(row.section) || [];
      list.push({ key: row.key, label: row.label, value: row.value, fieldType: row.fieldType });
      grouped.set(row.section, list);
    }
    return [...grouped.entries()].map(([section, items]) => ({ section, items }));
  } catch {
    return [];
  }
}

/** Returns the stored value, falling back to the supplied default when an administrator has not set one. */
export function pick(map: SiteContentMap, key: string, fallback: string): string {
  const value = map[key];
  return value && value.trim().length > 0 ? value : fallback;
}
