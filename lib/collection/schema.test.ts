import { describe, expect, it } from "vitest";
import { AddItemSchema, UpdateItemSchema, variantOptions } from "./schema";

describe("AddItemSchema", () => {
  it("fills defaults", () => {
    expect(AddItemSchema.parse({ cardLang: "de", cardId: "sv04.5-110" })).toMatchObject({
      quantity: 1,
      condition: "NM",
      variant: "normal",
      scanStage: "manual",
      onDuplicate: "ask",
    });
  });

  it("rounds prices to cents and rejects nonsense", () => {
    expect(
      AddItemSchema.parse({ cardLang: "de", cardId: "sv04.5-110", purchasePriceEur: 4.999 })
        .purchasePriceEur,
    ).toBe(5);
    expect(() => AddItemSchema.parse({ cardLang: "fr", cardId: "x-1" })).toThrow();
    expect(() =>
      AddItemSchema.parse({ cardLang: "de", cardId: "sv04.5-110", quantity: 0 }),
    ).toThrow();
    expect(() =>
      AddItemSchema.parse({ cardLang: "de", cardId: "sv04.5-110", condition: "MINT" }),
    ).toThrow();
  });
});

describe("UpdateItemSchema", () => {
  it("accepts partial updates but not empty ones", () => {
    expect(UpdateItemSchema.parse({ quantity: 3 })).toEqual({ quantity: 3 });
    expect(() => UpdateItemSchema.parse({})).toThrow();
  });
});

describe("variantOptions", () => {
  it("uses the variants the card exists in", () => {
    expect(variantOptions({ normal: false, holo: true, reverse: false })).toEqual(["holo"]);
    expect(variantOptions({ normal: true, reverse: true })).toEqual(["normal", "reverse"]);
  });
  it("falls back to all variants", () => {
    expect(variantOptions(null)).toEqual(["normal", "holo", "reverse"]);
    expect(variantOptions({})).toEqual(["normal", "holo", "reverse"]);
  });
});
