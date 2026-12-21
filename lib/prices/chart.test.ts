import { describe, expect, it } from "vitest";
import { chartGeometry, nearestIndex, niceTicks } from "./chart";

const pts = (vals: number[]) => vals.map((value, i) => ({ date: `2026-12-${10 + i}`, value }));

describe("niceTicks", () => {
  it("uses round steps", () => {
    expect(niceTicks(0, 10)).toEqual([0, 5, 10]);
    expect(niceTicks(11.2, 13.9)).toEqual([12, 13]);
    expect(niceTicks(0.02, 0.09)).toEqual(
      [0.025, 0.05, 0.075].map((v) => Math.round(v * 100) / 100),
    );
  });
});

describe("chartGeometry", () => {
  it("maps first/last points to the left/right edge and higher values upwards", () => {
    const g = chartGeometry(pts([10, 20]), 100, 50);
    expect(g.xs).toEqual([8, 92]);
    expect(g.ys[1]).toBeLessThan(g.ys[0]);
    expect(g.path.startsWith("M8,")).toBe(true);
    expect(g.area.endsWith("Z")).toBe(true);
  });

  it("keeps a flat price visible and never goes below zero", () => {
    const g = chartGeometry(pts([5, 5, 5]), 100, 50);
    expect(g.min).toBeLessThan(5);
    expect(g.max).toBeGreaterThan(5);
    expect(new Set(g.ys).size).toBe(1);
    expect(chartGeometry(pts([0.01, 0.02]), 100, 50).min).toBeGreaterThanOrEqual(0);
  });

  it("centers a single point", () => {
    expect(chartGeometry(pts([3]), 100, 50).xs).toEqual([50]);
  });
});

describe("nearestIndex", () => {
  it("finds the closest x", () => {
    expect(nearestIndex([0, 10, 20], 14)).toBe(1);
    expect(nearestIndex([0, 10, 20], 99)).toBe(2);
  });
});
