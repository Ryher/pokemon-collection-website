import type { CardFull, SetIndexEntry } from "../tcgdex";
import { candidateSets, findSetCode, nameScore, textBeforeNumber, verdictFor } from "./match";
import { parseInfoLine, type InfoLine } from "./parseInfoLine";

export interface ScanCandidate {
  card: CardFull;
  path: "code" | "total";
  score: number;
}

export interface ScanResolution {
  /** sure: one confident match · unsure: candidates to pick from · none: fall back */
  verdict: "sure" | "unsure" | "none";
  info: InfoLine | null;
  candidates: ScanCandidate[];
}

const MAX_CANDIDATES = 3;
/** Candidates whose name does not resemble the read name at all are misreads (e.g. "PAR" for "PAF"). */
const MIN_NAME_SCORE = 0.35;
/** A code match outranks a total match unless the other name fits clearly better. */
const CODE_BONUS = 0.2;
const rank = (c: ScanCandidate) => c.score + (c.path === "code" ? CODE_BONUS : 0);

/** OCR texts from the browser (Spec 4.2, stage 1). */
export interface OcrTexts {
  infoText: string;
  infoInvText: string;
  nameText: string;
}

/** Reads number/total from the normal pass and the set code from both passes (before the number). */
export function infoFromOcr(texts: OcrTexts, knownCodes: string[]): InfoLine | null {
  const normal = parseInfoLine(texts.infoText);
  const inverted = parseInfoLine(texts.infoInvText);
  // a full "110/091" beats a lone number, whichever pass read it
  const parsed = [normal, inverted].find((p) => p?.total) ?? normal ?? inverted;
  if (!parsed) return null;
  const setCode = findSetCode(
    `${textBeforeNumber(texts.infoInvText, parsed.number)} ${textBeforeNumber(texts.infoText, parsed.number)}`,
    knownCodes,
  );
  return { ...parsed, setCode };
}

/**
 * Turns a read info line + name into ranked candidates. `findCard` looks a number up in a set
 * (TCGdex); it is injected so this stays testable.
 */
export async function resolveScan(
  info: InfoLine | null,
  name: string,
  index: SetIndexEntry[],
  findCard: (setId: string, number: string) => Promise<CardFull | null>,
): Promise<ScanResolution> {
  if (!info) return { verdict: "none", info, candidates: [] };

  const sets = candidateSets(info, index).slice(0, 8);
  const found = await Promise.all(
    sets.map(async (s) => {
      const card = await findCard(s.setId, info.number);
      return card ? { card, path: s.path, score: nameScore(name, card.name) } : null;
    }),
  );
  const candidates = found
    .filter((c): c is ScanCandidate => c !== null && c.score >= MIN_NAME_SCORE)
    .sort((a, b) => rank(b) - rank(a))
    .slice(0, MAX_CANDIDATES);

  if (candidates.length === 0) return { verdict: "none", info, candidates };
  const best = candidates[0];
  const sure =
    verdictFor(best.path, best.score) === "sure" &&
    // a second candidate found the same way with an equally good name makes it ambiguous
    !candidates
      .slice(1)
      .some((c) => (best.path === "total" || c.path === "code") && c.score >= best.score - 0.05);
  return { verdict: sure ? "sure" : "unsure", info, candidates };
}
