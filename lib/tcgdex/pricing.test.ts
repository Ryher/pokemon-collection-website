import { describe, expect, it } from "vitest";
import { cardmarketValue, copyValue, printPrices } from "./pricing";
import type { CardmarketPricing } from "./types";

const card = (cardmarket: CardmarketPricing | null) => ({ pricing: { cardmarket } });

describe("cardmarketValue", () => {
  it("uses the 30-day average, also for a holo-only rare (sv04.5-110)", () => {
    const c = card({ trend: 12.6, avg30: 13, "trend-holo": null });
    expect(cardmarketValue(c, "holo")).toBe(13);
    expect(cardmarketValue(c, "normal")).toBe(13);
  });

  it("prices reverse holo from the -holo fields", () => {
    const c = card({ avg30: 0.03, "avg30-holo": 0.17, "trend-holo": 0.2 });
    expect(cardmarketValue(c, "reverse")).toBe(0.17);
  });

  it("falls back to the trend", () => {
    expect(cardmarketValue(card({ trend: 2.5, avg30: null }), "normal")).toBe(2.5);
    expect(cardmarketValue(card({ "trend-holo": 1.1, "avg30-holo": 0 }), "reverse")).toBe(1.1);
  });

  it("returns null without prices", () => {
    expect(cardmarketValue(card(null), "normal")).toBeNull();
    expect(cardmarketValue(card({ trend: null, avg30: null }), "normal", "PL")).toBeNull();
  });
});

describe("condition", () => {
  it("lowers the value step by step", () => {
    const p = { avg30: 10, trend: 99 };
    const values = (["NM", "EX", "GD", "LP", "PL"] as const).map((c) => copyValue(p, c));
    expect(values).toEqual([10, 8.5, 7, 5, 3.5]);
  });

  it("rounds to cents and never drops to zero", () => {
    expect(copyValue({ avg30: 1.99, trend: null }, "EX")).toBe(1.69);
    expect(copyValue({ avg30: 0.01, trend: null }, "PL")).toBe(0.01);
  });
});

describe("printPrices", () => {
  const cm = { avg1: 1, avg7: 2, avg30: 3, trend: 4, low: 0, "avg30-holo": 6, "low-holo": 5 };
  it("reads all prices of a print, 0 means no price", () => {
    expect(printPrices(cm, "holo")).toEqual({ avg1: 1, avg7: 2, avg30: 3, trend: 4, low: null });
    expect(printPrices(cm, "reverse")).toMatchObject({ avg30: 6, low: 5, trend: null });
    expect(printPrices(null, "normal").avg30).toBeNull();
  });
});
