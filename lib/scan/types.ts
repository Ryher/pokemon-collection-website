import type { CardHit } from "@/lib/cards/types";
import type { CardLang, ScanStage, Variant } from "@/lib/domain";

/** A card that could explain the read texts, returned by /api/scan/match and /api/scan/vision. */
export interface ScanHit extends CardHit {
  /** Text evidence, see lib/scan/catalog.ts */
  score: number;
}

export interface ScanHits {
  stage: ScanStage;
  hits: ScanHit[];
}

/** A hit after the comparison with the official pictures: this is what the user sees. */
export interface ScanCandidate extends ScanHit {
  /** Prints this card exists in (e.g. only "holo") */
  variants: Variant[];
}

/** What the scanner shows after one recognition run. */
export interface ScanOutcome {
  stage: ScanStage;
  verdict: "sure" | "unsure" | "none";
  candidates: ScanCandidate[];
  lang: CardLang;
  /** Message when a stage was not available (rate limit, AI not configured, network) */
  note?: string;
}
