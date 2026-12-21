import { describe, expect, it } from "vitest";
import {
  collectionTotals,
  filterAndSort,
  filterOptions,
  parseCollectionQuery,
  type FilterableEntry,
} from "./filter";

function entry(
  p: Partial<FilterableEntry> & { name: string; number?: string; set?: string },
): FilterableEntry {
  return {
    id: p.name,
    quantity: p.quantity ?? 1,
    variant: p.variant ?? "normal",
    createdAt: p.createdAt ?? "2026-12-01T00:00:00Z",
    valueEur: p.valueEur === undefined ? 1 : p.valueEur,
    trendPct: p.trendPct ?? null,
    addedBy: p.addedBy ?? { name: "Stefan" },
    card: {
      lang: "de",
      name: p.name,
      setName: p.set ?? "Paldeas Schicksale",
      number: p.number ?? "001/091",
      rarity: "Selten",
      types: ["Feuer"],
      ...p.card,
    },
  };
}

const ENTRIES = [
  entry({
    name: "Glutexo",
    number: "110/091",
    valueEur: 12.6,
    createdAt: "2026-12-03T00:00:00Z",
    trendPct: 5,
  }),
  entry({ name: "Schligdri", number: "224/091", valueEur: 1.25, quantity: 3, trendPct: -10 }),
  entry({
    name: "Évoli",
    number: "9/091",
    valueEur: null,
    variant: "reverse",
    addedBy: { name: "Max" },
  }),
  entry({
    name: "Hoppspross",
    number: "001/193",
    set: "Entwicklungen in Paldea",
    valueEur: 0.03,
    card: {
      lang: "en",
      name: "Hoppspross",
      setName: "Entwicklungen in Paldea",
      number: "001/193",
      rarity: "Häufig",
      types: ["Pflanze"],
    },
  }),
];

describe("parseCollectionQuery", () => {
  it("reads and validates URL params", () => {
    expect(
      parseCollectionQuery({
        sort: "name",
        lang: "en",
        min: "1,5",
        dupes: "1",
        view: "grid",
        variant: "x",
      }),
    ).toMatchObject({
      sort: "name",
      lang: "en",
      min: 1.5,
      dupes: true,
      view: "grid",
      variant: undefined,
    });
    expect(parseCollectionQuery({ sort: "evil" }).sort).toBe("value");
  });
});

describe("filterAndSort", () => {
  const q = parseCollectionQuery({});
  const names = (xs: FilterableEntry[]) => xs.map((e) => e.card.name);

  it("sorts by value by default, cards without price last", () => {
    expect(names(filterAndSort(ENTRIES, q))).toEqual([
      "Glutexo",
      "Schligdri",
      "Hoppspross",
      "Évoli",
    ]);
  });

  it("sorts by set and natural number", () => {
    expect(names(filterAndSort(ENTRIES, { ...q, sort: "number" }))).toEqual([
      "Hoppspross",
      "Évoli",
      "Glutexo",
      "Schligdri",
    ]);
  });

  it("sorts by newest and by price change", () => {
    expect(names(filterAndSort(ENTRIES, { ...q, sort: "newest" }))[0]).toBe("Glutexo");
    expect(names(filterAndSort(ENTRIES, { ...q, sort: "change" })).slice(0, 2)).toEqual([
      "Glutexo",
      "Schligdri",
    ]);
  });

  it("filters by text (accent-insensitive), language, variant, price, duplicates, person", () => {
    expect(names(filterAndSort(ENTRIES, { ...q, q: "evoli" }))).toEqual(["Évoli"]);
    expect(names(filterAndSort(ENTRIES, { ...q, lang: "en" }))).toEqual(["Hoppspross"]);
    expect(names(filterAndSort(ENTRIES, { ...q, variant: "reverse" }))).toEqual(["Évoli"]);
    expect(names(filterAndSort(ENTRIES, { ...q, min: 1, max: 5 }))).toEqual(["Schligdri"]);
    expect(names(filterAndSort(ENTRIES, { ...q, dupes: true }))).toEqual(["Schligdri"]);
    expect(names(filterAndSort(ENTRIES, { ...q, by: "Max" }))).toEqual(["Évoli"]);
    expect(names(filterAndSort(ENTRIES, { ...q, type: "Pflanze" }))).toEqual(["Hoppspross"]);
  });
});

describe("options and totals", () => {
  it("lists distinct values and sums copies × value", () => {
    expect(filterOptions(ENTRIES).sets).toEqual(["Entwicklungen in Paldea", "Paldeas Schicksale"]);
    expect(filterOptions(ENTRIES).adders).toEqual(["Max", "Stefan"]);
    const t = collectionTotals(ENTRIES);
    expect(t.copies).toBe(6);
    expect(t.unique).toBe(4);
    expect(t.valueEur).toBeCloseTo(12.6 + 3 * 1.25 + 0.03);
  });
});
