/**
 * "Gesehen / Gefangen" per set (Spec 2.3): caught = in the collection, seen = on the wishlist.
 * Pure functions, unit tested.
 */

export interface OwnedRow {
  lang: string;
  setId: string;
  setName: string;
  setTotal: number | null;
  localId: string;
  kind: "caught" | "seen";
}

export interface SetProgress {
  lang: string;
  setId: string;
  setName: string;
  /** Printed total ("/091"); secret rares above it count as bonus */
  official: number | null;
  caught: number;
  /** Caught cards outside 1..official (secret rares, galleries) */
  bonus: number;
  seen: number;
}

/** Number part of a local id ("007" -> 7, "TG07" -> null) */
export function localNumber(localId: string): number | null {
  return /^\d+$/.test(localId) ? Number(localId) : null;
}

/**
 * Splits caught cards into regular ones (1..official) and bonus cards, so secret rares can
 * never "complete" a set. Sets without usable numbers count every card.
 */
export function countCaught(localIds: Iterable<string>, official: number | null) {
  const ids = [...new Set(localIds)];
  if (!official || ids.every((id) => localNumber(id) === null)) {
    return { regular: ids.length, bonus: 0 };
  }
  const regular = ids.filter((id) => isRegular(id, official)).length;
  return { regular, bonus: ids.length - regular };
}

function isRegular(localId: string, official: number): boolean {
  const n = localNumber(localId);
  return n !== null && n >= 1 && n <= official;
}

export function groupSetProgress(rows: OwnedRow[]): SetProgress[] {
  const sets = new Map<string, SetProgress & { caughtIds: Set<string>; seenIds: Set<string> }>();
  for (const r of rows) {
    const key = `${r.lang}:${r.setId}`;
    let s = sets.get(key);
    if (!s) {
      s = {
        lang: r.lang,
        setId: r.setId,
        setName: r.setName,
        official: r.setTotal,
        caught: 0,
        bonus: 0,
        seen: 0,
        caughtIds: new Set(),
        seenIds: new Set(),
      };
      sets.set(key, s);
    }
    (r.kind === "caught" ? s.caughtIds : s.seenIds).add(r.localId);
  }
  return [...sets.values()]
    .map(({ caughtIds, seenIds, ...s }) => {
      const { regular, bonus } = countCaught(caughtIds, s.official);
      return {
        ...s,
        caught: regular,
        bonus,
        // a wished card that is already caught is no longer "only seen"
        seen: [...seenIds].filter((id) => !caughtIds.has(id)).length,
      };
    })
    .sort(
      (a, b) => progressRatio(b) - progressRatio(a) || a.setName.localeCompare(b.setName, "de"),
    );
}

export function progressRatio(s: Pick<SetProgress, "caught" | "official">): number {
  return s.official ? Math.min(1, s.caught / s.official) : 0;
}

export interface SetCard {
  id: string;
  localId: string;
  name: string;
  image?: string;
}

export type CardState = "caught" | "seen" | "missing";

/** State of every card of a set + how many of the regular numbers (1..official) are missing. */
export function setCardStates(
  cards: SetCard[],
  caughtIds: Set<string>,
  seenIds: Set<string>,
  official: number | null,
) {
  const list = cards.map((c) => ({
    ...c,
    state: (caughtIds.has(c.id) ? "caught" : seenIds.has(c.id) ? "seen" : "missing") as CardState,
  }));
  const numbered = official ? list.filter((c) => isRegular(c.localId, official)) : [];
  const regular = numbered.length ? numbered : list;
  return {
    cards: list,
    caught: regular.filter((c) => c.state === "caught").length,
    missing: regular.filter((c) => c.state !== "caught").length,
    bonus: list.filter((c) => c.state === "caught" && !regular.includes(c)).length,
  };
}
