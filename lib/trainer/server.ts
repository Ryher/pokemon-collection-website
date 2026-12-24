import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { listCollection, type CollectionEntry } from "@/lib/collection/queries";
import { listSetProgress } from "@/lib/collection/sets";
import { snapshotDate } from "@/lib/prices/snapshot";
import { fetchAll } from "@/lib/supabase/fetchAll";
import { BADGES, busiestScanDay, computeTeamStats, newBadges, type Badge } from "./stats";

async function maxScansPerDay(supabase: SupabaseClient): Promise<number> {
  const since = new Date(Date.now() - 90 * 86_400_000).toISOString();
  const rows = await fetchAll<{ user_id: string; stage: string; created_at: string }>((from, to) =>
    supabase
      .from("scan_log")
      .select("user_id, stage, created_at")
      .gte("created_at", since)
      .order("id")
      .range(from, to),
  );
  return busiestScanDay(
    rows.map((r) => ({
      userId: r.user_id,
      stage: r.stage,
      day: snapshotDate(new Date(r.created_at)),
    })),
  );
}

export async function valueHistory(supabase: SupabaseClient, days: number) {
  const { data, error } = await supabase.rpc("collection_value_history", { days });
  if (error) throw error;
  return ((data ?? []) as { day: string; value: string }[]).map((r) => ({
    date: r.day,
    value: Number(r.value),
  }));
}

/** Everything the statistics page needs. */
export async function loadStats(supabase: SupabaseClient) {
  const [entries, history, badgeRes] = await Promise.all([
    listCollection(supabase),
    valueHistory(supabase, 90),
    supabase.from("achievements").select("key, unlocked_at"),
  ]);
  const unlocked = new Map(
    ((badgeRes.data ?? []) as { key: string; unlocked_at: string }[]).map((b) => [
      b.key,
      b.unlocked_at,
    ]),
  );
  return { entries, history, unlocked };
}

/**
 * Stores badges that are unlocked now but not yet saved; returns them for a "new badge!" note.
 * Never throws (must not break adding cards).
 */
export async function checkBadges(
  supabase: SupabaseClient,
  userId: string | null,
  entries: CollectionEntry[],
): Promise<Badge[]> {
  try {
    const [sets, scans, stored] = await Promise.all([
      listSetProgress(supabase),
      maxScansPerDay(supabase),
      supabase.from("achievements").select("key"),
    ]);
    const keys = newBadges(
      computeTeamStats(entries, sets, scans),
      ((stored.data ?? []) as { key: string }[]).map((r) => r.key),
    );
    if (keys.length === 0) return [];
    const { error } = await supabase.from("achievements").upsert(
      keys.map((key) => ({ key, unlocked_by: userId })),
      { onConflict: "key", ignoreDuplicates: true },
    );
    if (error) throw error;
    return BADGES.filter((b) => keys.includes(b.key));
  } catch (e) {
    console.error("badge check failed", e);
    return [];
  }
}
