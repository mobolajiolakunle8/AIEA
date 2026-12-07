import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

type Db = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as typeof globalThis & {
  __aieaPgPool?: Pool;
  __aieaDb?: Db;
};

/**
 * Lazy database client.
 *
 * Previously this module threw at import time when DATABASE_URL was missing,
 * which broke `next build` (Next.js imports the layout to collect page data
 * for /_not-found). Now the pool is created on first use and the error is
 * only raised when a query is actually attempted.
 */
function createDb(): Db {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL is required. Add it to your environment variables (Vercel: Project → Settings → Environment Variables)."
    );
  }

  const pool =
    globalForDb.__aieaPgPool ??
    new Pool({
      connectionString: databaseUrl,
      // Hosted Postgres (Vercel, Neon, Supabase) requires SSL.
      ssl: databaseUrl.includes("sslmode=require") || databaseUrl.includes("neon.tech")
        ? { rejectUnauthorized: false }
        : undefined,
    });

  if (process.env.NODE_ENV !== "production") {
    globalForDb.__aieaPgPool = pool;
  }

  return drizzle(pool, { schema });
}

export const db: Db = new Proxy({} as Db, {
  get(_target, prop) {
    if (!globalForDb.__aieaDb) {
      globalForDb.__aieaDb = createDb();
    }
    const value = Reflect.get(globalForDb.__aieaDb, prop);
    return typeof value === "function" ? value.bind(globalForDb.__aieaDb) : value;
  },
});

export function getDb(): Db {
  if (!globalForDb.__aieaDb) {
    globalForDb.__aieaDb = createDb();
  }
  return globalForDb.__aieaDb;
}
