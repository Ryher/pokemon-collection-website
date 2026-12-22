import type { CardBrief, CardFull, SetBrief, SetFull, TcgdexLang } from "./types";

const BASE_URL = "https://api.tcgdex.net/v2";

/** Serie of the digital "TCG Pocket" game – never a physical card (Spec 4.2). */
const POCKET_SERIE_ID = "tcgp";

export class TcgdexError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "TcgdexError";
  }
}

async function fetchJson<T>(lang: TcgdexLang, path: string): Promise<T | null> {
  const res = await fetch(`${BASE_URL}/${lang}${path}`, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(10_000),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new TcgdexError(`TCGdex ${res.status} for ${lang}${path}`, res.status);
  return (await res.json()) as T;
}

export function getCard(lang: TcgdexLang, id: string): Promise<CardFull | null> {
  return fetchJson<CardFull>(lang, `/cards/${encodeURIComponent(id)}`);
}

export function getSet(lang: TcgdexLang, setId: string): Promise<SetFull | null> {
  return fetchJson<SetFull>(lang, `/sets/${encodeURIComponent(setId)}`);
}

export async function listSets(lang: TcgdexLang): Promise<SetBrief[]> {
  return (await fetchJson<SetBrief[]>(lang, "/sets")) ?? [];
}

/** Set ids of the digital TCG Pocket serie, used to filter search results. */
export async function getPocketSetIds(lang: TcgdexLang): Promise<Set<string>> {
  const serie = await fetchJson<{ sets: { id: string }[] }>(lang, `/series/${POCKET_SERIE_ID}`);
  return new Set(serie?.sets.map((s) => s.id) ?? []);
}

/** "sv02-001" -> "sv02". Set ids may contain "-", local ids do not. */
export function setIdOfCard(cardId: string): string {
  return cardId.slice(0, cardId.lastIndexOf("-"));
}

/**
 * Name search without TCG Pocket cards. Exact by default; `exact: false` finds every card
 * whose name contains the text (case-insensitive), e.g. "glurak" -> "Glurak-ex", "Dunkles Glurak".
 */
export async function searchByName(
  lang: TcgdexLang,
  name: string,
  pocketSetIds?: Set<string>,
  { exact = true }: { exact?: boolean } = {},
): Promise<CardBrief[]> {
  const pocket = pocketSetIds ?? (await getPocketSetIds(lang));
  const filter = exact ? `eq:${name}` : name;
  const hits =
    (await fetchJson<CardBrief[]>(lang, `/cards?name=${encodeURIComponent(filter)}`)) ?? [];
  return hits.filter((c) => !pocket.has(setIdOfCard(c.id)));
}

/** "007" -> "7", "TG07" -> "TG7"; used to compare printed numbers with localIds. */
export function normalizeLocalId(value: string): string {
  return value
    .trim()
    .toUpperCase()
    .replace(/^([A-Z]*)0+(\d)/, "$1$2");
}

/** Finds the card with the printed number inside a set (handles zero padding). */
export async function findInSet(
  lang: TcgdexLang,
  setId: string,
  number: string,
): Promise<CardFull | null> {
  const set = await getSet(lang, setId);
  if (!set) return null;
  const wanted = normalizeLocalId(number);
  const brief = set.cards.find((c) => normalizeLocalId(c.localId) === wanted);
  return brief ? getCard(lang, brief.id) : null;
}

/** Compact info per physical set, used to resolve scans (cached in DB table `sets`). */
export interface SetIndexEntry {
  id: string;
  name: string;
  /** Printed set code, e.g. "PAL" (Scarlet & Violet era and later only). */
  code?: string;
  /** Printed total after the slash, e.g. 193 in "001/193". */
  official: number;
  serieId: string;
  releaseDate?: string;
}

/**
 * Builds the set index for one language (printed code + official total per set).
 * Needs one request per set, so callers cache the result. TCG Pocket sets are skipped.
 */
export async function buildSetIndex(lang: TcgdexLang, concurrency = 8): Promise<SetIndexEntry[]> {
  const sets = await listSets(lang);
  const index: SetIndexEntry[] = [];
  let next = 0;
  async function worker() {
    while (next < sets.length) {
      const brief = sets[next++];
      const full = await getSet(lang, brief.id);
      if (!full || full.serie.id === POCKET_SERIE_ID) continue;
      index.push({
        id: full.id,
        name: full.name,
        code: full.abbreviation?.official?.toUpperCase(),
        official: full.cardCount.official,
        serieId: full.serie.id,
        releaseDate: full.releaseDate,
      });
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  return index.sort((a, b) => a.id.localeCompare(b.id));
}
