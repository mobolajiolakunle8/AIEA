import "dotenv/config";
import type { Config } from "drizzle-kit";

/**
 * Drizzle configuration.
 *
 * Local development reads DATABASE_URL from .env / .env.local.
 * Against a hosted database (Vercel Postgres, Neon, Supabase) run:
 *   DATABASE_URL="postgresql://…" npx drizzle-kit push
 */
export default {
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url:
      process.env.DATABASE_URL ||
      "postgresql://postgres:postgres@127.0.0.1:5432/app_db",
  },
  verbose: true,
  strict: false,
} satisfies Config;
