import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSetIndex, thumbUrl } from "@/lib/cards/repository";
import { variantOptions } from "@/lib/collection/schema";
import type { CardLang, ScanStage } from "@/lib/domain";
import { findInSet, type SetIndexEntry } from "@/lib/tcgdex";
import type { ScanResolution } from "./resolve";

export const VISION_DAILY_LIMIT = 100;

/** Set index for matching; Japanese printed codes ARE the set ids (Spec 4.2). */
export async function matchIndex(
  supabase: SupabaseClient,
  lang: CardLang,
): Promise<SetIndexEntry[]> {
  const index = await getSetIndex(supabase, lang);
  return lang === "ja" ? index.map((s) => ({ ...s, code: s.id })) : index;
}

export function finder(lang: CardLang) {
  return (setId: string, number: string) => findInSet(lang, setId, number);
}

/** JSON shape sent to the scanner UI. */
export function toScanResponse(lang: CardLang, stage: ScanStage, r: ScanResolution) {
  return {
    stage,
    verdict: r.verdict,
    info: r.info,
    candidates: r.candidates.map((c) => ({
      lang,
      id: c.card.id,
      name: c.card.name,
      localId: c.card.localId,
      setId: c.card.set.id,
      setName: c.card.set.name,
      setTotal: c.card.set.cardCount?.official ?? null,
      releaseDate: null,
      imageUrl: thumbUrl(c.card.image),
      variants: variantOptions(c.card.variants),
      score: Math.round(c.score * 100) / 100,
      path: c.path,
    })),
  };
}

export async function logScan(supabase: SupabaseClient, stage: ScanStage) {
  const { error } = await supabase.from("scan_log").insert({ stage });
  // vision costs money: without a log entry the daily limit would not count this scan
  if (error && stage === "vision") throw error;
}

/** Vision scans of this user since midnight UTC. */
export async function visionScansToday(supabase: SupabaseClient, userId: string): Promise<number> {
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  const { count, error } = await supabase
    .from("scan_log")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("stage", "vision")
    .gte("created_at", since.toISOString());
  if (error) throw error;
  return count ?? 0;
}
