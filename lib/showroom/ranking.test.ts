import { describe, expect, it } from "vitest";
import { showOrder, topTen, topTenChanged, totalValue, type RankableEntry } from "./ranking";

const e = (id: string, value: number | null, variant = "normal"): RankableEntry => ({
  id: `${id}-${variant}`,
  variant,
  valueEur: value,
  card: { lang: "de", id, name: id, setName: "Set", number: "1/1", imageUrl: null },
});

describe("topTen", () => {
  it("ranks by value, skips missing prices, keeps 10", () => {
    const list = [
      e("a", 1),
      e("b", null),
      e("c", 50),
      ...Array.from({ length: 12 }, (_, i) => e(`x${i}`, 2 + i)),
    ];
    const top = topTen(list);
    expect(top).toHaveLength(10);
    expect(top[0]).toMatchObject({ rank: 1, cardId: "c", valueEur: 50 });
    expect(top.map((t) => t.cardId)).not.toContain("b");
    expect(top.map((t) => t.cardId)).not.toContain("a");
  });

  it("keeps the types for the backdrop", () => {
    const fire = e("a", 5);
    fire.card.types = ["Feuer"];
    expect(topTen([fire, e("b", 3)]).map((t) => t.types)).toEqual([["Feuer"], null]);
  });

  it("lists a card once per variant", () => {
    const top = topTen([e("a", 5), e("a", 5), e("a", 7, "reverse")]);
    expect(top.map((t) => `${t.cardId}/${t.variant}`)).toEqual(["a/reverse", "a/normal"]);
  });
});

describe("topTenChanged", () => {
  const a = topTen([e("a", 5), e("b", 3)]);
  it("detects new cards and new order, ignores pure price changes", () => {
    expect(topTenChanged(null, a)).toBe(true);
    expect(topTenChanged(a, topTen([e("a", 9), e("b", 1)]))).toBe(false);
    expect(topTenChanged(a, topTen([e("a", 1), e("b", 3)]))).toBe(true);
    expect(topTenChanged(a, topTen([e("a", 5), e("c", 3)]))).toBe(true);
    expect(topTenChanged(null, [])).toBe(false);
  });
});

describe("totals and order", () => {
  it("sums values and shows place 10 first", () => {
    const top = topTen([e("a", 5.5), e("b", 3.25), e("c", 1)]);
    expect(totalValue(top)).toBe(9.75);
    expect(showOrder(top).map((t) => t.rank)).toEqual([3, 2, 1]);
  });
});
