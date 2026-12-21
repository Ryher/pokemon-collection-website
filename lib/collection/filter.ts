import type { CardLang, Variant } from "@/lib/domain";

/** Fields of a collection entry used for filtering/sorting (subset of CollectionEntry). */
export interface FilterableEntry {
  id: string;
  quantity: number;
  variant: Variant;
  createdAt: string;
  valueEur: number | null;
  trendPct?: number | null;
  addedBy: { name: string | null } | null;
  card: {
    lang: string;
    name: string;
    setName: string;
    number: string;
    rarity: string | null;
    types?: string[] | null;
  };
}

export const SORTS = {
  value: "Wert",
  name: "Name",
  number: "Nummer",
  newest: "Zuletzt hinzugefügt",
  change: "Preisänderung",
} as const;
export type SortKey = keyof typeof SORTS;

export interface CollectionQuery {
  q?: string;
  set?: string;
  type?: string;
  rarity?: string;
  lang?: CardLang;
  variant?: Variant;
  min?: number;
  max?: number;
  dupes?: boolean;
  by?: string;
  sort: SortKey;
  view: "list" | "grid";
}

type Params = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
const num = (v: string | undefined) => {
  if (!v) return undefined;
  const n = Number(v.replace(",", "."));
  return Number.isFinite(n) ? n : undefined;
};

/** Reads the filter state from the URL (Spec 2.3: filters live in the URL). */
export function parseCollectionQuery(params: Params): CollectionQuery {
  const sort = one(params.sort);
  const lang = one(params.lang);
  const variant = one(params.variant);
  return {
    q: one(params.q),
    set: one(params.set),
    type: one(params.type),
    rarity: one(params.rarity),
    lang: lang === "de" || lang === "en" || lang === "ja" ? lang : undefined,
    variant:
      variant === "normal" || variant === "holo" || variant === "reverse" ? variant : undefined,
    min: num(one(params.min)),
    max: num(one(params.max)),
    dupes: one(params.dupes) === "1",
    by: one(params.by),
    sort: sort && sort in SORTS ? (sort as SortKey) : "value",
    view: one(params.view) === "grid" ? "grid" : "list",
  };
}

/** "110/091" -> [110, ""], "TG07/TG30" -> [7, "TG"] for natural number sorting */
function numberKey(n: string): [number, string] {
  const m = /^([A-Za-z]*)(\d+)/.exec(n);
  return m ? [Number(m[2]), m[1]] : [Number.MAX_SAFE_INTEGER, n];
}

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

export function filterAndSort<T extends FilterableEntry>(entries: T[], q: CollectionQuery): T[] {
  const text = q.q ? normalize(q.q) : null;
  const filtered = entries.filter((e) => {
    if (text && !normalize(`${e.card.name} ${e.card.setName} ${e.card.number}`).includes(text))
      return false;
    if (q.set && e.card.setName !== q.set) return false;
    if (q.type && !(e.card.types ?? []).includes(q.type)) return false;
    if (q.rarity && e.card.rarity !== q.rarity) return false;
    if (q.lang && e.card.lang !== q.lang) return false;
    if (q.variant && e.variant !== q.variant) return false;
    if (q.min !== undefined && (e.valueEur ?? -1) < q.min) return false;
    if (q.max !== undefined && (e.valueEur === null || e.valueEur > q.max)) return false;
    if (q.dupes && e.quantity < 2) return false;
    if (q.by && e.addedBy?.name !== q.by) return false;
    return true;
  });

  const byName = (a: T, b: T) => a.card.name.localeCompare(b.card.name, "de");
  const sorters: Record<SortKey, (a: T, b: T) => number> = {
    value: (a, b) => (b.valueEur ?? -1) - (a.valueEur ?? -1) || byName(a, b),
    name: (a, b) => byName(a, b) || a.card.setName.localeCompare(b.card.setName),
    number: (a, b) => {
      const s = a.card.setName.localeCompare(b.card.setName);
      if (s) return s;
      const [an, ap] = numberKey(a.card.number);
      const [bn, bp] = numberKey(b.card.number);
      return ap.localeCompare(bp) || an - bn;
    },
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
    change: (a, b) => (b.trendPct ?? -Infinity) - (a.trendPct ?? -Infinity) || byName(a, b),
  };
  return [...filtered].sort(sorters[q.sort]);
}

/** Distinct values for the filter dropdowns. */
export function filterOptions(entries: FilterableEntry[]) {
  const uniq = (xs: (string | null | undefined)[]) =>
    [...new Set(xs.filter((x): x is string => !!x))].sort((a, b) => a.localeCompare(b, "de"));
  return {
    sets: uniq(entries.map((e) => e.card.setName)),
    types: uniq(entries.flatMap((e) => e.card.types ?? [])),
    rarities: uniq(entries.map((e) => e.card.rarity)),
    adders: uniq(entries.map((e) => e.addedBy?.name)),
  };
}

/** Totals for the header line. */
export function collectionTotals(entries: FilterableEntry[]) {
  return {
    copies: entries.reduce((n, e) => n + e.quantity, 0),
    unique: entries.length,
    valueEur: entries.reduce((sum, e) => sum + (e.valueEur ?? 0) * e.quantity, 0),
  };
}
