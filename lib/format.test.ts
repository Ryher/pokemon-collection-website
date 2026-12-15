import { describe, expect, it } from "vitest";
import { formatEur, formatPercent, trendBar } from "./format";

describe("formatEur", () => {
  it("formats German euro amounts", () => {
    expect(formatEur(12.6)).toBe("€ 12,60");
    expect(formatEur(1234.5)).toBe("€ 1.234,50");
    expect(formatEur(0.03)).toBe("€ 0,03");
  });
  it("shows a dash without price", () => {
    expect(formatEur(null)).toBe("—");
    expect(formatEur(undefined)).toBe("—");
  });
});

describe("formatPercent", () => {
  it("adds sign and uses a real minus", () => {
    expect(formatPercent(12.43)).toBe("+12,4 %");
    expect(formatPercent(-3)).toBe("−3,0 %");
    expect(formatPercent(0)).toBe("0,0 %");
  });
});

describe("trendBar", () => {
  it("colors by direction with a ±2 % flat zone", () => {
    expect(trendBar(10).level).toBe("up");
    expect(trendBar(1.5).level).toBe("flat");
    expect(trendBar(-5).level).toBe("down");
  });
  it("fills proportionally, clamped", () => {
    expect(trendBar(0).fill).toBe(0.5);
    expect(trendBar(30).fill).toBe(1);
    expect(trendBar(100).fill).toBe(1);
    expect(trendBar(-100).fill).toBe(0.08);
  });
  it("is neutral without data", () => {
    expect(trendBar(null)).toEqual({ level: "flat", fill: 0.5 });
  });
});
