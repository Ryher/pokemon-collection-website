/**
 * Phase 2 security test (plan.md): with only the PUBLIC key and no login, nothing in the
 * database may be readable or writable.
 * Run: npm run check:rls
 */
import { createClient } from "@supabase/supabase-js";

const TABLES = [
  "members",
  "team",
  "sets",
  "cards",
  "collection_items",
  "wishlist_items",
  "price_snapshots",
  "hall_of_fame",
  "expenses",
  "achievements",
  "tricount_connection",
  "scan_log",
  "card_photos",
  "profile_favorites",
];

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) throw new Error("Supabase env vars missing in .env.local");
  const anon = createClient(url, anonKey, { auth: { persistSession: false } });

  let failures = 0;
  for (const table of TABLES) {
    const { data, error } = await anon.from(table).select("*").limit(1);
    const blocked = error !== null || (data ?? []).length === 0;
    if (!blocked) failures++;
    console.log(
      `read  ${table.padEnd(20)} ${blocked ? "blocked ✓" : "READABLE ✗"}${error ? ` (${error.code})` : ""}`,
    );
  }

  const insert = await anon.from("collection_items").insert({
    card_lang: "de",
    card_id: "sv04.5-110",
    added_by: "00000000-0000-0000-0000-000000000000",
  });
  const insertBlocked = insert.error !== null;
  if (!insertBlocked) failures++;
  console.log(`write collection_items     ${insertBlocked ? "blocked ✓" : "WRITABLE ✗"}`);

  const rpc = await anon.rpc("is_member");
  const rpcBlocked = rpc.error !== null || rpc.data === false;
  if (!rpcBlocked) failures++;
  console.log(`rpc   is_member            ${rpcBlocked ? "blocked ✓" : "CALLABLE ✗"}`);

  console.log(
    failures === 0 ? "\nOK: nothing reachable without login." : `\n${failures} PROBLEM(S)!`,
  );
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
