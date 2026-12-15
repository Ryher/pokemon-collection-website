import { describe, expect, it } from "vitest";
import { cardmarketValue } from "./pricing";
import type { CardFull } from "./types";

function card(cardmarket: NonNullable<CardFull["pricing"]>["cardmarket"]): CardFull {
  return {
    id: "sv04.5-110",
    localId: "110",
    name: "Glutexo",
    category: "Pokemon",
    set: { id: "sv04.5", name: "Paldeas Schicksale", cardCount: { total: 245, official: 91 } },
    pricing: { cardmarket },
  };
}

describe("cardmarketValue", () => {
  it("prices a holo-only rare from trend (spike finding sv04.5-110)", () => {
    const c = card({ trend: 12.6, avg30: 13, "trend-holo": null });
    expect(cardmarketValue(c, "holo")).toBe(12.6);
    expect(cardmarketValue(c, "normal")).toBe(12.6);
  });

  it("prices reverse holo from the -holo fields", () => {
    const c = card({ trend: 0.03, "trend-holo": 0.17 });
    expect(cardmarketValue(c, "reverse")).toBe(0.17);
  });

  it("falls back to avg30", () => {
    expect(cardmarketValue(card({ trend: null, avg30: 2.5 }), "normal")).toBe(2.5);
    expect(cardmarketValue(card({ "trend-holo": 0, "avg30-holo": 1.1 }), "reverse")).toBe(1.1);
  });

  it("returns null without prices", () => {
    expect(cardmarketValue(card(null), "normal")).toBeNull();
    expect(cardmarketValue(card({ trend: null, avg30: null }), "normal")).toBeNull();
  });
});
