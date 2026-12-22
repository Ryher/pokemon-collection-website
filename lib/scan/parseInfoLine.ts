/**
 * Parses the OCR text of a card's bottom-left info line, e.g.
 *   "G PAF DE 110/091"  (Scarlet & Violet, German)
 *   "SV2a 001/165"      (Japanese)
 *   "136/202"           (older cards: number only)
 * OCR is noisy, so the parser is lenient (see parseInfoLine.test.ts).
 */
export interface InfoLine {
  setCode?: string;
  lang?: PrintedLang;
  number: string;
  total?: string;
}

export type PrintedLang = "DE" | "EN" | "FR" | "IT" | "ES" | "PT" | "JP";
const LANGS: readonly string[] = ["DE", "EN", "FR", "IT", "ES", "PT", "JP"];

// number / total – OCR often reads "/" as "|", "\" or "I". Number may carry a letter prefix (TG07, SV001).
const NUMBER_RE = /([A-Z]{0,3}\d{1,3})\s*[/|\\I]\s*([A-Z]{0,3}\d{2,3})(?!\d)/;
// Fallback: number without total (promos, some old cards)
const LONE_NUMBER_RE = /(?:^|\s)([A-Z]{0,3}\d{2,3})(?:\s|$)/;

export function parseInfoLine(raw: string): InfoLine | null {
  const text = raw
    .replace(/[\r\n]+/g, " ")
    .replace(/[«»"'`´,.;:]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return null;

  let number: string;
  let total: string | undefined;
  let before: string;

  const match = NUMBER_RE.exec(text);
  if (match) {
    number = match[1];
    total = match[2];
    before = text.slice(0, match.index);
    // OCR glued the language marker to the number: "PAF DE110/091", "PAFDE110/091"
    const glued = /^([A-Z]*(?:DE|EN|FR|IT|ES|PT|JP))(\d+)$/.exec(number);
    if (glued) {
      number = glued[2];
      before += glued[1];
    }
  } else {
    const lone = LONE_NUMBER_RE.exec(text);
    if (!lone) return null;
    number = lone[1];
    before = text.slice(0, lone.index);
  }

  const { setCode, lang } = parseCodeAndLang(before);
  return { setCode, lang, number, total };
}

function parseCodeAndLang(before: string): Pick<InfoLine, "setCode" | "lang"> {
  const tokens = before.split(" ").filter(Boolean);
  let lang: PrintedLang | undefined;
  let setCode: string | undefined;

  for (let i = tokens.length - 1; i >= 0 && !setCode; i--) {
    let token = tokens[i];
    const upper = token.toUpperCase();

    if (!lang && LANGS.includes(upper)) {
      lang = upper as PrintedLang;
      continue;
    }
    // OCR merges "PAF DE" into "PAFDE"
    const merged = /^([A-Z][A-Z0-9]{1,4})(DE|EN|FR|IT|ES|PT|JP)$/.exec(upper);
    if (!lang && merged && merged[1].length >= 2) {
      lang = merged[2] as PrintedLang;
      token = merged[1];
    }
    // Set codes: 2–5 chars, start with a letter (PAL, PAF, SVI, MEW, SV2a, S12a).
    // A single letter is the regulation mark ("G"), not a set code.
    if (/^[A-Za-z][A-Za-z0-9]{1,4}$/.test(token) && /[A-Z]/.test(token[0].toUpperCase())) {
      setCode = normalizeSetCode(token);
    }
  }
  return { setCode, lang };
}

/** Western codes are uppercase (PAF); Japanese codes keep a lowercase suffix (SV2a). */
function normalizeSetCode(token: string): string {
  const jp = /^([A-Za-z]+\d+)([a-z])$/.exec(token);
  if (jp) return jp[1].toUpperCase() + jp[2];
  return token.toUpperCase();
}
