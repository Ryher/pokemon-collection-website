const EUR = new Intl.NumberFormat("de-DE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** "€ 12,60"; null/undefined -> "—" (no Cardmarket price, Spec 4.3). */
export function formatEur(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return `€ ${EUR.format(value)}`;
}

const PCT = new Intl.NumberFormat("de-DE", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});

/** "+12,4 %" / "−3,0 %" / "0,0 %" */
export function formatPercent(value: number): string {
  return `${PCT.format(value)} %`.replace("-", "−");
}

export type TrendLevel = "up" | "flat" | "down";

/**
 * The party-screen "HP bar" shows the 30-day price trend (Spec 2.3):
 * color by direction (±2 % counts as flat), fill grows with the change, never fully empty.
 */
export function trendBar(changePct: number | null | undefined): {
  level: TrendLevel;
  fill: number;
} {
  if (changePct === null || changePct === undefined || Number.isNaN(changePct)) {
    return { level: "flat", fill: 0.5 };
  }
  const level: TrendLevel = changePct > 2 ? "up" : changePct < -2 ? "down" : "flat";
  const fill = Math.min(1, Math.max(0.08, 0.5 + changePct / 60));
  return { level, fill: Math.round(fill * 100) / 100 };
}
