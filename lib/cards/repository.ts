import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { candidateSets } from "@/lib/scan/match";
import {
  buildSetIndex,
  cardmarketValue,
  findInSet,
  getCard,
  getPocketSetIds,
  searchByName,
  setIdOfCard,
  withEnglishImages,
  type CardFull,
  type SetIndexEntry,
  type TcgdexLang,
} from "@/lib/tcgdex";
import { parseSearchQuery } from "./query";

/** Row of the `cards` cache table. */
export interface CardRow {
  lang: TcgdexLang;
  id: string;
  name: string;
  set_id: string;
  set_name: string;
  local_id: string;
  set_total: number | null;
  rarity: string | null;
  category: string | null;
  types: string[] | null;
  hp: number | null;
  image_url: string | null;
  variants: CardFull["variants"] | null;
  pricing: NonNullable<CardFull["pricing"]>["cardmarket"] | null;
  pricing_updated_at: string | null;
  updated_at: string;
}

export interface SearchHit {
  lang: TcgdexLang;
  id: string;
  name: string;
  localId: string;
  setId: string;
  setName: string;
  setTotal: number | null;
  releaseDate: string | null;
  imageUrl: string | null;
}

const SET_INDEX_MAX_AGE_MS = 7 * 24 * 3600 * 1000;
const CARD_MAX_AGE_MS = 12 * 3600 * 1000;
const MAX_HITS = 40;

/** TCGdex image base -> small WebP for lists */
export function thumbUrl(image: string | null | undefined): string | null {
  return image ? `${image}/low.webp` : null;
}

export function largeUrl(image: string | null | undefined): string | null {
  return image ? `${image}/high.webp` : null;
}

/** Set index from the DB cache; (re)builds it from TCGdex when empty or older than a week. */
export async function getSetIndex(
  supabase: SupabaseClient,
  lang: TcgdexLang,
): Promise<SetIndexEntry[]> {
  const { data, error } = await supabase
    .from("sets")
    .select("id, name, code, total_official, serie_id, release_date, updated_at")
    .eq("lang", lang);
  if (error) throw error;

  const cached = (data ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    code: r.code ?? undefined,
    official: r.total_official,
    serieId: r.serie_id,
    releaseDate: r.release_date ?? undefined,
  }));
  // Newest row = last rebuild. (The oldest would stay old forever once TCGdex drops a set,
  // and every scan would rebuild the whole index.)
  const rebuiltAt = Math.max(0, ...(data ?? []).map((r) => Date.parse(r.updated_at)));
  if (cached.length > 0 && Date.now() - rebuiltAt < SET_INDEX_MAX_AGE_MS) return cached;

  let index: SetIndexEntry[];
  try {
    index = await buildSetIndex(lang);
  } catch (e) {
    if (cached.length === 0) throw e;
    console.error("set index refresh failed, using the cached one", e);
    return cached;
  }
  const { error: upsertError } = await supabase.from("sets").upsert(
    index.map((s) => ({
      lang,
      id: s.id,
      name: s.name,
      code: s.code ?? null,
      total_official: s.official,
      serie_id: s.serieId,
      release_date: s.releaseDate ?? null,
      updated_at: new Date().toISOString(),
    })),
  );
  if (upsertError) throw upsertError;
  return index;
}

function toRow(lang: TcgdexLang, card: CardFull): Omit<CardRow, "updated_at"> {
  return {
    lang,
    id: card.id,
    name: card.name,
    set_id: card.set.id,
    set_name: card.set.name,
    local_id: card.localId,
    set_total: card.set.cardCount?.official ?? null,
    rarity: card.rarity ?? null,
    category: card.category ?? null,
    types: card.types ?? null,
    hp: card.hp ?? null,
    image_url: card.image ?? null,
    variants: card.variants ?? null,
    pricing: card.pricing?.cardmarket ?? null,
    pricing_updated_at: card.pricing?.cardmarket?.updated ?? null,
  };
}

/** Card from the cache, refreshed from TCGdex when older than 12 h. Null if unknown. */
export async function getCardCached(
  supabase: SupabaseClient,
  lang: TcgdexLang,
  id: string,
): Promise<CardRow | null> {
  const { data: cached } = await supabase
    .from("cards")
    .select("*")
    .eq("lang", lang)
    .eq("id", id)
    .maybeSingle<CardRow>();
  if (cached && Date.now() - Date.parse(cached.updated_at) < CARD_MAX_AGE_MS) return cached;

  let fresh: CardFull | null;
  try {
    fresh = await getCard(lang, id);
  } catch (e) {
    if (!cached) throw e;
    console.error("TCGdex not reachable, using the cached card", id, e);
    return cached;
  }
  if (!fresh) return cached ?? null;
  const row = { ...toRow(lang, fresh), updated_at: new Date().toISOString() };
  const { error } = await supabase.from("cards").upsert(row);
  if (error) throw error;
  return row;
}

/** Market values per variant for display (Spec 4.3). */
export function pricesFor(row: CardRow) {
  const card = { pricing: { cardmarket: row.pricing } } as CardFull;
  return {
    normal: cardmarketValue(card, "normal"),
    holo: cardmarketValue(card, "holo"),
    reverse: cardmarketValue(card, "reverse"),
    avg30: row.pricing?.avg30 || null,
    low: row.pricing?.low || null,
    reverseAvg30: row.pricing?.["avg30-holo"] || null,
    reverseLow: row.pricing?.["low-holo"] || null,
    updated: row.pricing?.updated ?? null,
  };
}

/** Manual search (Spec 2.2 stage 3): by printed code + number, number/total, or name. */
export async function searchCards(
  supabase: SupabaseClient,
  lang: TcgdexLang,
  raw: string,
): Promise<SearchHit[]> {
  const query = parseSearchQuery(raw);
  if (!query) return [];
  const index = await getSetIndex(supabase, lang);
  const byId = new Map(index.map((s) => [s.id, s]));

  const fromFull = (c: CardFull): SearchHit => ({
    lang,
    id: c.id,
    name: c.name,
    localId: c.localId,
    setId: c.set.id,
    setName: c.set.name,
    setTotal: c.set.cardCount?.official ?? null,
    releaseDate: byId.get(c.set.id)?.releaseDate ?? null,
    imageUrl: thumbUrl(c.image),
  });

  // Japanese: the printed code is the set id itself
  const matchable = lang === "ja" ? index.map((s) => ({ ...s, code: s.id })) : index;
  const lookUp = async (info: { setCode?: string; number: string; total?: string }) => {
    const sets = candidateSets(info, matchable).slice(0, 6);
    const found = await Promise.all(sets.map((s) => findInSet(lang, s.setId, info.number)));
    return found.filter((c): c is CardFull => c !== null).map(fromFull);
  };
  if (query.kind === "code") return lookUp({ setCode: query.code, number: query.number });
  if (query.kind === "numberTotal") return lookUp({ number: query.number, total: query.total });
  if (query.asCode) {
    // phones type lowercase: "paf 110" means the code if a set really uses it
    const hits = await lookUp({ setCode: query.asCode.code, number: query.asCode.number });
    if (hits.length > 0) return hits;
  }

  const pocket = await getPocketSetIds(lang);
  const hits = await searchByName(lang, query.name, pocket, { exact: false });
  const released = (h: { id: string }) => byId.get(setIdOfCard(h.id))?.releaseDate ?? "";
  const newest = hits.sort((a, b) => released(b).localeCompare(released(a))).slice(0, MAX_HITS);
  return (await withEnglishImages(lang, newest)).map((h): SearchHit => {
    const setId = setIdOfCard(h.id);
    const set = byId.get(setId);
    return {
      lang,
      id: h.id,
      name: h.name,
      localId: h.localId,
      setId,
      setName: set?.name ?? setId,
      setTotal: set?.official ?? null,
      releaseDate: set?.releaseDate ?? null,
      imageUrl: thumbUrl(h.image),
    };
  });
}
