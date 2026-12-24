/**
 * Final decision of a scan: combines what was read (text evidence, `catalog.ts`) with how much the
 * photo looks like the official pictures (`fingerprint.ts`).
 *
 * A wrong "sure" is worse than a question, so "sure" needs a clear lead. Reprints share the same
 * artwork: among cards that look alike, only the printed number can decide.
 */
export interface Judged {
  /** Text evidence in "correctly read characters" */
  score: number;
  /** Similarity of photo and official picture, null when there is no picture */
  look: number | null;
}

/** From here on the photo shows the same artwork (benchmark: right card 0.85–0.98). */
export const SAME_LOOK = 0.72;
/** Cards within this distance of the best look are treated as the same artwork */
const LOOK_TIE = 0.09;
/** Reading lead needed among cards that look the same */
const TEXT_LEAD = 1.5;
/** Name and number both read nearly completely */
const STRONG_TEXT = 10;
const WEAK_TEXT = 4;
/** At least a longer name was read */
const STRONG_NAME = 7;

export const MAX_SHOWN = 4;

/** `last`: no other way of recognition follows, so doubtful cards are shown as well. */
export function decide<T extends Judged>(
  candidates: T[],
  { last = false } = {},
): { verdict: "sure" | "unsure" | "none"; ranked: T[] } {
  const byText = [...candidates].sort((a, b) => b.score - a.score);
  if (byText.length === 0) return { verdict: "none", ranked: [] };
  const bestLook = Math.max(-1, ...byText.map((c) => c.look ?? -1));

  if (bestLook >= SAME_LOOK) {
    const alike = byText.filter((c) => c.look !== null && c.look >= bestLook - LOOK_TIE);
    const [best, second] = alike;
    // a card without picture could still be the right one if it was read much better
    const unseen = byText.filter(
      (c) => c.look === null && c.score >= STRONG_NAME && c.score > best.score + 0.5,
    );
    const rest = byText
      .filter((c) => !alike.includes(c) && !unseen.includes(c))
      .sort((a, b) => (b.look ?? 0) - (a.look ?? 0));
    const sure = unseen.length === 0 && (!second || best.score - second.score >= TEXT_LEAD);
    const shown = sure ? [...alike, ...rest] : [...unseen, ...alike];
    return { verdict: sure ? "sure" : "unsure", ranked: shown.slice(0, MAX_SHOWN) };
  }

  // The picture does not help (no official picture, card not found in the photo, strong glare).
  const [best, second] = byText;
  if (best.score < WEAK_TEXT) return { verdict: "none", ranked: [] };
  // compared, but it looks different: probably misread
  if (best.look !== null && !last) return { verdict: "none", ranked: [] };
  const sure =
    best.look === null &&
    best.score >= STRONG_TEXT &&
    (!second || best.score - second.score >= 2 * TEXT_LEAD);
  const close = byText.filter((c) => c.score >= best.score - 2 * TEXT_LEAD);
  // too many equally good cards are no answer
  if (!sure && !last && close.length > 12) return { verdict: "none", ranked: [] };
  return { verdict: sure ? "sure" : "unsure", ranked: (sure ? byText : close).slice(0, MAX_SHOWN) };
}
