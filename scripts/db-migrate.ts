/**
 * Applies the SQL migrations in drizzle/ to the Supabase database.
 * Run: npm run db:migrate   (needs DATABASE_URL in .env.local: Postgres connection string)
 */
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

/**
 * Special characters in the password break the URL, and the driver would then print a part of the
 * password as "host not found". Names the kind of mistake, never a value.
 */
function urlProblem(url: string): string | null {
  const rest = url.slice(url.indexOf("://") + 3);
  if (rest.split(/[/?]/)[0].includes("@")) return null;
  if (rest.includes("@")) return "the password contains a raw / (write %2F) or ? (write %3F)";
  if (/[/?]/.test(rest)) return "the @ between password and server is missing";
  return "everything after the password is missing: raw # in the password (write %23)";
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url || !/^postgres(ql)?:\/\//.test(url)) {
    throw new Error(
      "DATABASE_URL must be the Postgres connection string (postgresql://…), see Supabase → Connect",
    );
  }
  const problem = urlProblem(url);
  if (problem) throw new Error(`DATABASE_URL is broken: ${problem}`);
  const client = postgres(url, { max: 1, prepare: false, onnotice: () => {} });
  try {
    await migrate(drizzle(client), { migrationsFolder: "drizzle" });
    const tables = await client<{ table_name: string; rls: boolean }[]>`
      select c.relname as table_name, c.relrowsecurity as rls
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' order by 1`;
    console.log("Migrations applied. Tables in public:");
    for (const t of tables)
      console.log(`  ${t.table_name.padEnd(22)} RLS ${t.rls ? "on" : "OFF!"}`);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  // drizzle wraps the database error; the cause says what is really wrong
  const cause = err instanceof Error ? (err.cause as { code?: string; message?: string }) : null;
  if (cause) console.error(`Cause: ${cause.code ?? "?"} ${cause.message ?? ""}`);
  if (cause?.code === "28P01") {
    console.error(
      "Wrong database password. Special characters must be URL-encoded in DATABASE_URL (# = %23).",
    );
  }
  process.exit(1);
});
