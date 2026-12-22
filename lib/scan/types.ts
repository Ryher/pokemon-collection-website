import type { CardHit } from "@/lib/cards/types";
import type { CardLang, ScanStage, Variant } from "@/lib/domain";

/** One candidate returned by /api/scan/match and /api/scan/vision. */
export interface ScanCandidate extends CardHit {
  /** Prints this card exists in (e.g. only "holo") */
  variants: Variant[];
  score: number;
  path: "code" | "total";
}

export interface ScanResponse {
  stage: ScanStage;
  verdict: "sure" | "unsure" | "none";
  candidates: ScanCandidate[];
}

/** What the scanner shows after one recognition run. */
export interface ScanOutcome extends ScanResponse {
  lang: CardLang;
  /** Message when a stage was not available (rate limit, AI not configured, network) */
  note?: string;
}
