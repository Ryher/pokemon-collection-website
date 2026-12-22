import type { SetIndexEntry } from "../tcgdex/client";
import type { InfoLine } from "./parseInfoLine";

/** Lowercase, no accents, letters and digits only (any script: Japanese names must survive). */
export function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ß/g, "ss")
    .replace(/[^\p{L}\p{N}]/gu, "");
}

function levenshtein(a: string, b: string): number {
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}

/**
 * How well does noisy OCR text contain the card name? 0..1.
 * Compares the name against every window of similar length, so junk around the
 * name ("PHASE1", "KP 90", stray quotes) does not hurt.
 */
export function nameScore(ocrText: string, cardName: string): number {
  const text = normalizeText(ocrText);
  const name = normalizeText(cardName);
  if (!text || !name) return 0;
  if (text.includes(name)) return 1;
  let best = 0;
  for (let len = Math.max(1, name.length - 2); len <= name.length + 2; len++) {
    for (let start = 0; start + len <= text.length || start === 0; start++) {
      const window = text.slice(start, start + len);
      const score = 1 - levenshtein(window, name) / Math.max(window.length, name.length);
      if (score > best) best = score;
      if (start + len >= text.length) break;
    }
  }
  return best;
}

/**
 * Finds a known printed set code in noisy OCR text, e.g. "PAFDE", "PAF oe", "[PAF".
 * Exact matches only: codes differ by one letter (PAF vs PAL), so no fuzzy matching.
 */
export function findSetCode(ocrText: string, knownCodes: Iterable<string>): string | undefined {
  const codes = [...knownCodes].sort((a, b) => b.length - a.length);
  const tokens = ocrText
    .toUpperCase()
    .split(/[^A-Z0-9]+/)
    .filter((t) => t.length >= 2);
  for (const token of tokens) {
    for (const code of codes) {
      if (token === code) return code;
      // merged with the language marker: "PAFDE", "PALEN"
      if (token.startsWith(code) && /^(DE|EN|FR|IT|ES|PT|JP)$/.test(token.slice(code.length))) {
        return code;
      }
    }
  }
  return undefined;
}

export type MatchPath = "code" | "total";

export interface SetCandidate {
  setId: string;
  path: MatchPath;
}

/** The set code is printed before the number: drop everything from the number on. */
export function textBeforeNumber(ocrText: string, number: string): string {
  const at = ocrText.indexOf(number);
  return at >= 0 ? ocrText.slice(0, at) : ocrText;
}

/**
 * Which sets can the scanned card belong to? In order of trust:
 *  1. printed set code known -> that set
 *  2. the printed total ("/091") -> every set with that official count
 * Both are returned (code first), so a misread code still falls back to the total.
 */
export function candidateSets(info: InfoLine, index: SetIndexEntry[]): SetCandidate[] {
  const result: SetCandidate[] = [];
  if (info.setCode) {
    // a few codes are shared by two sets, and Japanese codes are mixed case ("SV2a")
    const code = info.setCode.toUpperCase();
    for (const s of index) {
      if (s.code?.toUpperCase() === code) result.push({ setId: s.id, path: "code" });
    }
  }
  const total = info.total && /^\d+$/.test(info.total) ? Number(info.total) : undefined;
  if (total) {
    for (const s of index) {
      if (s.official === total && !result.some((r) => r.setId === s.id)) {
        result.push({ setId: s.id, path: "total" });
      }
    }
  }
  return result;
}

export type Verdict = "sure" | "unsure";

/**
 * Confidence rule (Spec 4.2): a code match needs a plausible name,
 * a total-only match needs a clearly matching name.
 */
export function verdictFor(path: MatchPath, score: number): Verdict {
  if (path === "code") return score >= 0.6 ? "sure" : "unsure";
  return score >= 0.8 ? "sure" : "unsure";
}
