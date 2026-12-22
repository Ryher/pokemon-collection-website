/**
 * Interprets the manual search box (Spec 2.2, stage 3):
 *   "PAF 110" / "PAF 110/091" -> printed set code + number
 *   "110/091"                 -> number + printed total
 *   anything else             -> card name (contains)
 */
export type SearchQuery =
  | { kind: "code"; code: string; number: string }
  | { kind: "numberTotal"; number: string; total: string }
  | {
      kind: "name";
      name: string;
      /** Set when the text could also be a code typed in lowercase ("paf 110") */
      asCode?: { code: string; number: string };
    };

const CODE_RE =
  /^([A-Za-z][A-Za-z0-9]{1,4})\s+([A-Za-z]{0,3}\d{1,3})(?:\s*\/\s*[A-Za-z]{0,3}\d{1,3})?$/;
const NUMBER_TOTAL_RE = /^([A-Za-z]{0,3}\d{1,3})\s*\/\s*([A-Za-z]{0,3}\d{1,3})$/;

export function parseSearchQuery(raw: string): SearchQuery | null {
  const q = raw.trim().replace(/\s+/g, " ");
  if (q.length < 2) return null;

  const code = CODE_RE.exec(q);
  // "Mew 151" is a name + number? Only treat as code when the first word is all caps/digits
  // (printed codes are uppercase: PAF, SV2a) – otherwise fall through to name search.
  if (code && /^[A-Z0-9]+[a-z]?$/.test(code[1])) {
    return { kind: "code", code: normalizeCode(code[1]), number: code[2].toUpperCase() };
  }

  const nt = NUMBER_TOTAL_RE.exec(q);
  if (nt) return { kind: "numberTotal", number: nt[1].toUpperCase(), total: nt[2].toUpperCase() };

  return code
    ? {
        kind: "name",
        name: q,
        asCode: { code: normalizeCode(code[1]), number: code[2].toUpperCase() },
      }
    : { kind: "name", name: q };
}

/** Western codes uppercase (PAF), Japanese keep a lowercase suffix (SV2a). */
function normalizeCode(code: string): string {
  const jp = /^([A-Za-z]+\d+)([a-z])$/.exec(code);
  return jp ? jp[1].toUpperCase() + jp[2] : code.toUpperCase();
}
