import { defineConfig } from "drizzle-kit";

// DATABASE_URL: Supabase Postgres connection string (Connect → Session pooler), from .env.local.
export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
  schemaFilter: ["public"],
  strict: true,
  verbose: true,
});
