/**
 * Invented example data for the dev styleguide (visual checks without a database).
 * Card images come from TCGdex; names of people are made up.
 */
import type { CollectionEntry } from "@/lib/collection/queries";
import type { SetProgress } from "@/lib/collection/setProgress";

const img = (set: string, n: string) => `https://assets.tcgdex.net/de/sv/${set}/${n}`;

/** Energy types as printed (all others: Feuer). */
const TYPES: Record<string, string> = {
  "Mew-ex": "Psycho",
  "UHaFnir-ex": "Drache",
  Delfinator: "Wasser",
  Schligdri: "Wasser",
  Raichu: "Elektro",
  Hoppspross: "Pflanze",
};

function entry(
  id: string,
  set: string,
  setName: string,
  localId: string,
  total: number,
  name: string,
  value: number | null,
  extra: Partial<CollectionEntry> = {},
): CollectionEntry {
  return {
    id: `00000000-0000-4000-8000-${id.padStart(12, "0")}`,
    quantity: 1,
    condition: "NM",
    variant: "holo",
    purchasePriceEur: null,
    notes: null,
    createdAt: `2026-12-${String(10 + Number(id)).padStart(2, "0")}T12:00:00Z`,
    addedBy: {
      id: `member-${Number(id) % 3}`,
      name: ["Ash", "Misty", "Rocko"][Number(id) % 3],
      avatar: ["red", "blue", "green"][Number(id) % 3],
    },
    valueEur: value,
    trendPct: null,
    ...extra,
    card: {
      lang: "de",
      id: `${set}-${localId}`,
      name,
      setName,
      setId: set,
      localId,
      number: `${localId}/${String(total).padStart(3, "0")}`,
      rarity: "Selten, Illustration",
      types: [TYPES[name] ?? "Feuer"],
      hp: 90,
      thumbUrl: `${img(set, localId)}/low.webp`,
      imageUrl: `${img(set, localId)}/high.webp`,
      variants: { holo: true },
      ...extra.card,
    },
  };
}

export const FIXTURE_ENTRIES: CollectionEntry[] = [
  entry("1", "sv04.5", "Paldeas Schicksale", "232", 91, "Mew-ex", 48.9, { trendPct: 12.5 }),
  entry("2", "sv04.5", "Paldeas Schicksale", "110", 91, "Glutexo", 12.6, { trendPct: 4 }),
  entry("3", "sv04.5", "Paldeas Schicksale", "220", 91, "UHaFnir-ex", 9.8, { trendPct: -6.2 }),
  entry("4", "sv04.5", "Paldeas Schicksale", "225", 91, "Delfinator", 3.4, {
    quantity: 2,
    trendPct: 0.5,
  }),
  entry("5", "sv04.5", "Paldeas Schicksale", "224", 91, "Schligdri", 1.25, { trendPct: -1 }),
  entry("6", "sv04.5", "Paldeas Schicksale", "132", 91, "Raichu", 0.4, {
    variant: "reverse",
    trendPct: 20,
  }),
  entry("7", "sv02", "Entwicklungen in Paldea", "001", 193, "Hoppspross", 0.03, {
    variant: "normal",
    quantity: 4,
  }),
  entry("8", "sv03.5", "151", "006", 165, "Glurak-ex", null),
];

export const FIXTURE_SETS: SetProgress[] = [
  {
    lang: "de",
    setId: "sv04.5",
    setName: "Paldeas Schicksale",
    official: 91,
    caught: 47,
    bonus: 2,
    seen: 6,
  },
  { lang: "de", setId: "sv03.5", setName: "151", official: 165, caught: 22, bonus: 2, seen: 3 },
  {
    lang: "en",
    setId: "sv02",
    setName: "Paldea Evolved",
    official: 193,
    caught: 9,
    bonus: 2,
    seen: 0,
  },
];

/** Big invented collection for the performance check (plan.md phase 4: more than 500 cards). */
export function manyEntries(count: number): CollectionEntry[] {
  return Array.from({ length: count }, (_, i) => {
    const base = FIXTURE_ENTRIES[i % FIXTURE_ENTRIES.length];
    return {
      ...base,
      id: `00000000-0000-4000-9000-${String(i).padStart(12, "0")}`,
      quantity: 1 + (i % 3),
      valueEur: i % 11 === 0 ? null : ((i * 37) % 5000) / 100,
      card: { ...base.card, name: `${base.card.name} ${i + 1}` },
    };
  });
}
