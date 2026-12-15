import type { CardFull, CopyVariant } from "./types";

/**
 * Market value in EUR for one copy (Spec 4.3).
 *
 * Cardmarket's base price (`trend`) is the card's standard print – whatever its finish
 * (a holo-only rare is priced there too). The `-holo` fields are the REVERSE holo print.
 *   normal / holo -> trend (fallback avg30)
 *   reverse       -> trend-holo (fallback avg30-holo)
 * Returns null when Cardmarket has no price.
 */
export function cardmarketValue(card: CardFull, variant: CopyVariant): number | null {
  const cm = card.pricing?.cardmarket;
  if (!cm) return null;
  const candidates =
    variant === "reverse" ? [cm["trend-holo"], cm["avg30-holo"]] : [cm.trend, cm.avg30];
  for (const value of candidates) {
    if (typeof value === "number" && value > 0) return value;
  }
  return null;
}
