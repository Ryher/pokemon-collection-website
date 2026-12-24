import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSetIndex, thumbUrl } from "@/lib/cards/repository";
import type { CardLang, ScanStage } from "@/lib/domain";
import { listCards, setIdOfCard, type SetIndexEntry } from "@/lib/tcgdex";
import { buildCatalog, looksEnglish, rankCatalog, type Catalog, type CardTexts } from "./catalog";
import type { ScanHit } from "./types";

export const VISION_DAILY_LIMIT = 100;

/** New sets appear a few times a year: reading the list again twice a day is plenty. */
const CATALOG_MAX_AGE_MS = 12 * 3600 * 1000;

interface LoadedCatalog {
  catalog: Catalog;
  sets: Map<string, SetIndexEntry>;
}

const loaded = new Map<CardLang, { at: number; value: Promise<LoadedCatalog> }>();

async function loadCatalog(supabase: SupabaseClient, lang: CardLang): Promise<LoadedCatalog> {
  // a quarter of the German cards has no picture, but the English card shows the same artwork
  const [index, cards, english] = await Promise.all([
    getSetIndex(supabase, lang),
    listCards(lang),
    lang === "de" ? listCards("en").catch(() => []) : [],
  ]);
  const images = new Map(english.flatMap((c) => (c.image ? [[c.id, c.image] as const] : [])));
  // Japanese printed codes ARE the set ids (Spec 4.2)
  const sets = lang === "ja" ? index.map((s) => ({ ...s, code: s.id })) : index;
  const catalog = buildCatalog(
    cards.map((c) => ({ ...c, setId: setIdOfCard(c.id), image: c.image ?? images.get(c.id) })),
    sets,
  );
  return { catalog, sets: new Map(sets.map((s) => [s.id, s])) };
}

/** All cards of a language, kept in the memory of the server between scans. */
function getCatalog(supabase: SupabaseClient, lang: CardLang): Promise<LoadedCatalog> {
  const known = loaded.get(lang);
  if (known && Date.now() - known.at < CATALOG_MAX_AGE_MS) return known.value;
  const value = loadCatalog(supabase, lang);
  loaded.set(lang, { at: Date.now(), value });
  value.catch(() => loaded.delete(lang));
  return value;
}

/** Below this the texts do not really describe any card of the chosen language. */
const CONVINCING = 8;
/** Weak hits behind a good one only cost download time in the picture comparison. */
const MAX_BEHIND = 6;

/**
 * Cards that explain the read texts, best first. The browser compares them with the photo and
 * decides (lib/scan/decide.ts).
 */
export async function findHits(
  supabase: SupabaseClient,
  lang: CardLang,
  texts: CardTexts,
): Promise<ScanHit[]> {
  const run = async (l: CardLang) => {
    const { catalog, sets } = await getCatalog(supabase, l);
    return { lang: l, sets, codes: catalog.codes, matches: rankCatalog(catalog, texts, 150) };
  };
  let best = await run(lang);
  if (lang !== "ja") {
    const other = lang === "de" ? "en" : "de";
    const top = best.matches[0]?.score ?? 0;
    if (lang === "de" && looksEnglish(texts.numbers, best.codes)) best = await run("en");
    else if (top < CONVINCING) {
      const second = await run(other);
      if ((second.matches[0]?.score ?? 0) > top + 1.5) best = second;
    }
  }
  const { matches, sets } = best;
  return matches
    .filter((m) => m.score >= matches[0].score - MAX_BEHIND)
    .map(({ card, score }) => {
      const set = sets.get(card.setId);
      return {
        lang: best.lang,
        id: card.id,
        name: card.name,
        localId: card.localId,
        setId: card.setId,
        setName: set?.name ?? card.setId,
        setTotal: set?.official || null,
        releaseDate: set?.releaseDate ?? null,
        imageUrl: thumbUrl(card.image),
        score: Math.round(score * 100) / 100,
      };
    });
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
