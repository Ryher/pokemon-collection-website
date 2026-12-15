/**
 * Makes every Supabase Auth user a team member (sign-up is disabled, so the users ARE the team).
 * Run after creating the three accounts in the Supabase dashboard:
 *   npm run setup:members
 * Prints counts only, no e-mail addresses.
 */
import { createClient } from "@supabase/supabase-js";

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase env vars missing in .env.local");
  const admin = createClient(url, key, { auth: { persistSession: false } });

  const { data, error } = await admin.auth.admin.listUsers({ perPage: 50 });
  if (error) throw error;
  const users = data.users;
  if (users.length > 3) {
    throw new Error(
      `${users.length} users found – expected at most 3. Check Authentication → Users.`,
    );
  }

  const { error: upsertError } = await admin.from("members").upsert(
    users.map((u) => ({ user_id: u.id })),
    { onConflict: "user_id", ignoreDuplicates: true },
  );
  if (upsertError) throw upsertError;

  const { count } = await admin.from("members").select("*", { count: "exact", head: true });
  console.log(`Auth users: ${users.length}, members: ${count}`);
  console.log("Each member picks name and color at the first login.");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
