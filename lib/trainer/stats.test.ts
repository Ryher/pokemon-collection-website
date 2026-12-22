import { describe, expect, it } from "vitest";
import {
  busiestScanDay,
  computeTeamStats,
  distribution,
  historyChange,
  memberStats,
  mood,
  newBadges,
  unlockedBadges,
  type StatsEntry,
} from "./stats";

const e = (
  name: string,
  value: number | null,
  qty = 1,
  by = "Ash",
  rarity = "Selten",
  types = ["Feuer"],
): StatsEntry => ({
  quantity: qty,
  valueEur: value,
  addedBy: { id: by, name: by },
  card: { name, rarity, setName: "PAF", types },
});

const ENTRIES = [
  e("Mew-ex", 48.9, 1, "Misty", "Selten, Illustration"),
  e("Glutexo", 12.6, 2),
  e("Hoppspross", null, 3, "Ash", "Häufig", ["Pflanze"]),
];

describe("computeTeamStats", () => {
  it("sums copies and value, finds the best card, complete sets and illustration rares", () => {
    const s = computeTeamStats(
      ENTRIES,
      [
        { caught: 91, official: 91 },
        { caught: 3, official: 193 },
      ],
      12,
    );
    expect(s).toEqual({
      uniqueCards: 3,
      copies: 6,
      totalValue: 74.1,
      maxCardValue: 48.9,
      completeSets: 1,
      illustrationRares: 1,
      maxScansPerDay: 12,
    });
  });
});

describe("badges", () => {
  it("unlocks by thresholds and reports only new ones", () => {
    const s = computeTeamStats(ENTRIES, [{ caught: 91, official: 91 }], 0);
    expect(unlockedBadges(s)).toEqual(["first-card", "card-20", "complete-set"]);
    expect(newBadges(s, ["first-card"])).toEqual(["card-20", "complete-set"]);
  });
});

describe("mood and change", () => {
  it("maps the 7-day change to a mood", () => {
    expect(mood(12.4).word).toBe("HAPPY!");
    expect(mood(1).word).toBe("ZUFRIEDEN");
    expect(mood(-3).word).toBe("NACHDENKLICH");
    expect(mood(-20).word).toBe("TRAURIG");
    expect(mood(null).word).toBe("NEUGIERIG");
  });
  it("computes the change of a history", () => {
    expect(historyChange([{ value: 100 }, { value: 112.4 }])).toBe(12.4);
    expect(historyChange([{ value: 5 }])).toBeNull();
  });
});

describe("memberStats", () => {
  it("counts cards and finds the best pull per member", () => {
    const m = memberStats(ENTRIES, [
      { userId: "Ash", name: "Ash", avatar: "red" },
      { userId: "Misty", name: "Misty", avatar: "blue" },
      { userId: "Rocko", name: null, avatar: "green" },
    ]);
    expect(m[0]).toMatchObject({
      name: "Ash",
      cards: 5,
      best: { name: "Glutexo", valueEur: 12.6 },
    });
    expect(m[1].best?.name).toBe("Mew-ex");
    expect(m[2]).toMatchObject({ cards: 0, best: null });
  });
});

describe("busiestScanDay", () => {
  it("counts cards per person and day, not log rows", () => {
    const log = (userId: string, stage: string, day = "2026-12-20") => ({ userId, stage, day });
    expect(
      busiestScanDay([
        // one person, two cards, both needed the AI -> 2 cards, not 4
        ...["ocr", "vision", "ocr", "vision"].map((s) => log("a", s)),
        log("b", "ocr"),
        log("a", "ocr", "2026-12-21"),
      ]),
    ).toBe(2);
    expect(busiestScanDay([])).toBe(0);
  });
});

describe("distribution", () => {
  it("groups value by key and folds the tail into 'Andere'", () => {
    const d = distribution(ENTRIES, (x) => x.card.types ?? []);
    expect(d[0]).toEqual({ label: "Feuer", valueEur: 74.1, copies: 3 });
    expect(d[1]).toEqual({ label: "Pflanze", valueEur: 0, copies: 3 });
    const many = Array.from({ length: 8 }, (_, i) => e(`c${i}`, 8 - i, 1, "Ash", `R${i}`));
    const folded = distribution(many, (x) => [x.card.rarity!], 4);
    expect(folded.map((g) => g.label)).toEqual(["R0", "R1", "R2", "Andere"]);
    expect(folded[3].valueEur).toBe(5 + 4 + 3 + 2 + 1);
  });
});
