/**
 * Applies the SQL migrations in drizzle/ to the Supabase database.
 * Run: npm run db:migrate   (needs DATABASE_URL in .env.local: Postgres connection string)
 */
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url || !/^postgres(ql)?:\/\//.test(url)) {
    throw new Error(
      "DATABASE_URL must be the Postgres connection string (postgresql://…), see Supabase → Connect",
    );
  }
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
  process.exit(1);
});
