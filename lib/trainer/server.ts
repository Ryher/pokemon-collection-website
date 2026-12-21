import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { listCollection, type CollectionEntry } from "@/lib/collection/queries";
import { listSetProgress } from "@/lib/collection/sets";
import { snapshotDate } from "@/lib/prices/snapshot";
import { fetchAll } from "@/lib/supabase/fetchAll";
import { BADGES, computeTeamStats, newBadges, type Badge } from "./stats";

export interface TeamMember {
  userId: string;
  name: string | null;
  avatar: string | null;
  createdAt: string;
}

async function maxScansPerDay(supabase: SupabaseClient): Promise<number> {
  const since = new Date(Date.now() - 90 * 86_400_000).toISOString();
  const rows = await fetchAll<{ created_at: string }>((from, to) =>
    supabase
      .from("scan_log")
      .select("created_at")
      .gte("created_at", since)
      .order("id")
      .range(from, to),
  );
  const perDay = new Map<string, number>();
  for (const r of rows) {
    const day = snapshotDate(new Date(r.created_at));
    perDay.set(day, (perDay.get(day) ?? 0) + 1);
  }
  return Math.max(0, ...perDay.values());
}

export async function valueHistory(supabase: SupabaseClient, days: number) {
  const { data, error } = await supabase.rpc("collection_value_history", { days });
  if (error) throw error;
  return ((data ?? []) as { day: string; value: string }[]).map((r) => ({
    date: r.day,
    value: Number(r.value),
  }));
}

/** Everything the team pass and the statistics page need. */
export async function loadTeam(supabase: SupabaseClient) {
  const [membersRes, teamRes, entries, sets, history, badgeRes, scans] = await Promise.all([
    supabase
      .from("members")
      .select("user_id, display_name, avatar, created_at")
      .order("created_at"),
    supabase.from("team").select("name, created_at").eq("id", 1).maybeSingle(),
    listCollection(supabase),
    listSetProgress(supabase),
    valueHistory(supabase, 90),
    supabase.from("achievements").select("key, unlocked_at"),
    maxScansPerDay(supabase),
  ]);
  if (membersRes.error) throw membersRes.error;
  const members: TeamMember[] = (membersRes.data ?? []).map((m) => ({
    userId: m.user_id,
    name: m.display_name,
    avatar: m.avatar,
    createdAt: m.created_at,
  }));
  const unlocked = new Map(
    ((badgeRes.data ?? []) as { key: string; unlocked_at: string }[]).map((b) => [
      b.key,
      b.unlocked_at,
    ]),
  );
  return {
    teamName: (teamRes.data?.name as string | undefined) ?? "Team PokéScan",
    since: (teamRes.data?.created_at as string | undefined) ?? members[0]?.createdAt ?? null,
    members,
    entries,
    sets,
    history,
    unlocked,
    stats: computeTeamStats(entries, sets, scans),
  };
}

/**
 * Stores badges that are unlocked now but not yet saved; returns them for a "new badge!" note.
 * Never throws (must not break adding cards).
 */
export async function checkBadges(
  supabase: SupabaseClient,
  userId: string | null,
  known?: { entries: CollectionEntry[] },
): Promise<Badge[]> {
  try {
    const [entries, sets, scans, stored] = await Promise.all([
      known?.entries ?? listCollection(supabase),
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
