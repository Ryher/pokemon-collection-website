/** Hall of fame ranking (Spec 2.4). Pure functions, unit tested. */

export interface RankableEntry {
  id: string;
  variant: string;
  valueEur: number | null;
  card: {
    lang: string;
    id: string;
    name: string;
    setName: string;
    number: string;
    imageUrl: string | null;
    types?: string[] | null;
  };
}

/** One place in the hall of fame (stored as JSON in hall_of_fame.entries). */
export interface FameEntry {
  rank: number;
  cardLang: string;
  cardId: string;
  variant: string;
  name: string;
  setName: string;
  number: string;
  imageUrl: string | null;
  /** Energy types; missing in entries stored before 2026-12-23 */
  types?: string[] | null;
  valueEur: number;
}

export const TOP = 10;

/** The 10 most valuable cards; cards without price never rank (Spec 4.3). One place per card+variant. */
export function topTen(entries: RankableEntry[]): FameEntry[] {
  const seen = new Set<string>();
  return entries
    .filter((e): e is RankableEntry & { valueEur: number } => e.valueEur !== null && e.valueEur > 0)
    .sort((a, b) => b.valueEur - a.valueEur || a.card.name.localeCompare(b.card.name, "de"))
    .filter((e) => {
      const key = `${e.card.lang}:${e.card.id}:${e.variant}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, TOP)
    .map((e, i) => ({
      rank: i + 1,
      cardLang: e.card.lang,
      cardId: e.card.id,
      variant: e.variant,
      name: e.card.name,
      setName: e.card.setName,
      number: e.card.number,
      imageUrl: e.card.imageUrl,
      types: e.card.types ?? null,
      valueEur: Math.round(e.valueEur * 100) / 100,
    }));
}

/** A new hall-of-fame entry is written only when the set or order of cards changed. */
export function topTenChanged(
  previous: FameEntry[] | null | undefined,
  current: FameEntry[],
): boolean {
  if (!previous) return current.length > 0;
  const key = (xs: FameEntry[]) =>
    xs.map((e) => `${e.cardLang}:${e.cardId}:${e.variant}`).join("|");
  return key(previous) !== key(current);
}

export function totalValue(entries: FameEntry[]): number {
  return Math.round(entries.reduce((sum, e) => sum + e.valueEur, 0) * 100) / 100;
}

/** Presentation order: place 10 first, the champ (place 1) last, then the group photo. */
export function showOrder(entries: FameEntry[]): FameEntry[] {
  return [...entries].sort((a, b) => b.rank - a.rank);
}
