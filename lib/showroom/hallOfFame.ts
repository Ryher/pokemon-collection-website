import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { listCollection, type CollectionEntry } from "@/lib/collection/queries";
import { topTen, topTenChanged, totalValue, type FameEntry } from "./ranking";

export interface HallOfFameRecord {
  id: string;
  created_at: string;
  total_value: string;
  entries: FameEntry[];
}

export async function latestHallOfFame(supabase: SupabaseClient): Promise<HallOfFameRecord | null> {
  const { data, error } = await supabase
    .from("hall_of_fame")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle<HallOfFameRecord>();
  if (error) throw error;
  return data;
}

export async function hallOfFameCount(supabase: SupabaseClient): Promise<number> {
  const { count, error } = await supabase
    .from("hall_of_fame")
    .select("id", { count: "exact", head: true });
  if (error) throw error;
  return count ?? 0;
}

/** Current top 10 from the live collection. */
export async function currentTopTen(supabase: SupabaseClient): Promise<FameEntry[]> {
  return topTen(await listCollection(supabase));
}

/**
 * Writes a new hall-of-fame entry when the top 10 changed (Spec 2.4). Called after adding cards
 * (member session) and by the daily cron (service role). Never throws: the hall of fame must not
 * break adding cards.
 */
export async function recordHallOfFame(
  supabase: SupabaseClient,
  entries: CollectionEntry[],
): Promise<boolean> {
  try {
    const current = topTen(entries);
    const latest = await latestHallOfFame(supabase);
    if (!topTenChanged(latest?.entries, current)) return false;
    const { error } = await supabase
      .from("hall_of_fame")
      .insert({ entries: current, total_value: totalValue(current) });
    if (error) throw error;
    return true;
  } catch (e) {
    console.error("hall of fame update failed", e);
    return false;
  }
}

export async function listHallOfFame(supabase: SupabaseClient): Promise<HallOfFameRecord[]> {
  const { data, error } = await supabase
    .from("hall_of_fame")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []) as HallOfFameRecord[];
}

/** Older entries were stored without the types: take them from the cards (for the backdrop). */
async function withTypes(supabase: SupabaseClient, entries: FameEntry[]): Promise<FameEntry[]> {
  const missing = entries.filter((e) => e.types === undefined).map((e) => e.cardId);
  if (missing.length === 0) return entries;
  const { data, error } = await supabase
    .from("cards")
    .select("lang, id, types")
    .in("id", missing)
    .returns<{ lang: string; id: string; types: string[] | null }[]>();
  if (error) {
    // only the picture depends on it
    console.error("hall of fame types failed", error);
    return entries;
  }
  const types = new Map(data.map((c) => [`${c.lang}:${c.id}`, c.types]));
  return entries.map((e) =>
    e.types === undefined ? { ...e, types: types.get(`${e.cardLang}:${e.cardId}`) ?? null } : e,
  );
}

export async function getHallOfFame(supabase: SupabaseClient, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data, error } = await supabase
    .from("hall_of_fame")
    .select("*")
    .eq("id", id)
    .maybeSingle<HallOfFameRecord>();
  if (error) throw error;
  if (!data) return null;
  // entry number = how many entries existed up to this one
  const { count } = await supabase
    .from("hall_of_fame")
    .select("id", { count: "exact", head: true })
    .lte("created_at", data.created_at);
  return { ...data, entries: await withTypes(supabase, data.entries), number: count ?? 1 };
}
