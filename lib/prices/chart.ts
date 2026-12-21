/** Geometry for the small price/value line charts (pure, unit tested). */

export interface Point {
  date: string;
  value: number;
}

export interface ChartGeometry {
  path: string;
  area: string;
  xs: number[];
  ys: number[];
  min: number;
  max: number;
  ticks: number[];
}

/** 2–4 "nice" y-axis ticks (1, 2, 2.5, 5 × 10^n) covering [min, max]. */
export function niceTicks(min: number, max: number, count = 3): number[] {
  if (min === max) return [min];
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  const start = Math.ceil(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 1e-9; v += step) ticks.push(Math.round(v * 100) / 100);
  return ticks;
}

/**
 * Maps points into a w×h box with padding. The y range gets 8 % headroom and never collapses
 * (a flat price still draws a line in the middle).
 */
export function chartGeometry(
  points: Point[],
  w: number,
  h: number,
  pad = { top: 8, right: 8, bottom: 8, left: 8 },
): ChartGeometry {
  const values = points.map((p) => p.value);
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (min === max) {
    const d = Math.abs(min) * 0.1 || 1;
    min -= d;
    max += d;
  }
  const headroom = (max - min) * 0.08;
  min = Math.max(0, min - headroom);
  max = max + headroom;

  const iw = w - pad.left - pad.right;
  const ih = h - pad.top - pad.bottom;
  const xs = points.map((_, i) =>
    points.length === 1 ? pad.left + iw / 2 : pad.left + (i / (points.length - 1)) * iw,
  );
  const ys = values.map((v) => pad.top + ih - ((v - min) / (max - min)) * ih);
  const r = (n: number) => Math.round(n * 10) / 10;
  const path = xs.map((x, i) => `${i ? "L" : "M"}${r(x)},${r(ys[i])}`).join(" ");
  const base = r(pad.top + ih);
  const area = xs.length ? `${path} L${r(xs[xs.length - 1])},${base} L${r(xs[0])},${base} Z` : "";
  return { path, area, xs, ys, min, max, ticks: niceTicks(min, max) };
}

/** Index of the point closest to an x coordinate. */
export function nearestIndex(xs: number[], x: number): number {
  let best = 0;
  for (let i = 1; i < xs.length; i++) if (Math.abs(xs[i] - x) < Math.abs(xs[best] - x)) best = i;
  return best;
}
