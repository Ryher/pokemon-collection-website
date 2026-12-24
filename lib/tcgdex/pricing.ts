import type { Condition } from "../domain";
import type { CardFull, CardmarketPricing, CopyVariant } from "./types";

/**
 * Prices of one print in EUR (Spec 4.3).
 *
 * Cardmarket's base fields are the card's standard print, whatever its finish (a holo-only rare is
 * priced there too). The `-holo` fields are the REVERSE holo print.
 */
export interface PrintPrices {
  /** Average of the last 30 days: the value used everywhere in the app */
  avg30: number | null;
  avg7: number | null;
  avg1: number | null;
  trend: number | null;
  /** Cheapest offer in any condition */
  low: number | null;
}

/**
 * Cardmarket has no price per condition. These are the usual discounts against Near Mint, so the
 * value of a played card is an estimate. The SQL function `condition_factor` must stay the same
 * (checked in lib/db/migrations.test.ts).
 */
export const CONDITION_FACTORS: Record<Condition, number> = {
  NM: 1,
  EX: 0.85,
  GD: 0.7,
  LP: 0.5,
  PL: 0.35,
};

const positive = (v: number | null | undefined) => (typeof v === "number" && v > 0 ? v : null);

export function printPrices(
  cm: CardmarketPricing | null | undefined,
  variant: CopyVariant,
): PrintPrices {
  const suffix = variant === "reverse" ? "-holo" : "";
  const read = (key: "avg30" | "avg7" | "avg1" | "trend" | "low") =>
    positive(cm?.[`${key}${suffix}` as keyof CardmarketPricing] as number | null | undefined);
  return {
    avg30: read("avg30"),
    avg7: read("avg7"),
    avg1: read("avg1"),
    trend: read("trend"),
    low: read("low"),
  };
}

/** Market price of a Near Mint copy: 30-day average, else the trend. Null without a price. */
export const marketPrice = (p: Pick<PrintPrices, "avg30" | "trend">): number | null =>
  positive(p.avg30) ?? positive(p.trend);

/** Value of one copy in the given condition, rounded to cents (at least 1 cent). */
export function copyValue(
  p: Pick<PrintPrices, "avg30" | "trend">,
  condition: Condition,
): number | null {
  const market = marketPrice(p);
  if (market === null) return null;
  // the small addition undoes binary rounding errors like 1.005 -> 1.00
  return Math.max(0.01, Math.round(market * CONDITION_FACTORS[condition] * 100 + 1e-6) / 100);
}

/** Value in EUR of one copy of a card. */
export function cardmarketValue(
  card: Pick<CardFull, "pricing">,
  variant: CopyVariant,
  condition: Condition = "NM",
): number | null {
  return copyValue(printPrices(card.pricing?.cardmarket, variant), condition);
}
