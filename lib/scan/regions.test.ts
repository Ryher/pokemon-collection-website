import { describe, expect, it } from "vitest";
import { CARD_ASPECT, cardFrame } from "./regions";

describe("cardFrame", () => {
  it("is limited by the height in a portrait video", () => {
    const f = cardFrame(1080, 1920);
    expect(f.w / f.h).toBeCloseTo(CARD_ASPECT);
    expect(f.w).toBeLessThanOrEqual(1080 * 0.86 + 0.001);
    expect(f.x).toBeCloseTo((1080 - f.w) / 2);
  });

  it("is limited by the width when the image is very narrow", () => {
    const f = cardFrame(400, 2000);
    expect(f.w).toBeCloseTo(400 * 0.86);
    expect(f.h).toBeCloseTo(f.w / CARD_ASPECT);
  });

  it("fits inside landscape frames", () => {
    const f = cardFrame(1920, 1080);
    expect(f.h).toBeCloseTo(1080 * 0.86);
    expect(f.y).toBeCloseTo((1080 - f.h) / 2);
  });
});
