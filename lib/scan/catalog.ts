import type { SetIndexEntry } from "../tcgdex/client";
import { normalizeText } from "./match";

/**
 * Finds the scanned card in the list of ALL cards of a language.
 *
 * OCR on phone photos is rarely perfect: "191/167" arrives as "1917167" and "Mega-Gengar" as
 * "Mesa-Gengar". So nothing is looked up exactly. Every card is scored by how much of its printed
 * name, number, set total and set code can be found in the noisy texts, and the evidence adds up.
 */
export interface CatalogCard {
  id: string;
  name: string;
  localId: string;
  setId: string;
  /** TCGdex image base */
  image?: string;
}

export interface CardTexts {
  /** Every reading of the name area, best guess first */
  names: string[];
  /** Every reading of the collector number area */
  numbers: string[];
  /** Set code, when it was read for sure (Claude Vision) */
  code?: string;
}

export interface CatalogMatch {
  card: CatalogCard;
  /** Evidence in "correctly read characters" */
  score: number;
  name: number;
  number: number;
}

type NameKind = "x" | "v" | "plain";

interface CatalogName {
  key: string;
  kind: NameKind;
  cards: CatalogEntry[];
}

interface CatalogEntry {
  card: CatalogCard;
  /** Ways the number may be printed, e.g. "070/198" and "70/198" */
  numbers: string[];
  code?: string;
  /** A promo number without total says little on its own */
  numberWeight: number;
}

export interface Catalog {
  names: CatalogName[];
  codes: Set<string>;
}

/** "-ex", "V" … are drawn as logos that OCR rarely reads, so they are judged separately. */
function splitName(name: string): { key: string; kind: NameKind } {
  const m = /^(.+?)[\s-](ex|gx|vmax|vstar|v|v-union|break|lv\.x)$/i.exec(name.trim());
  const key = normalizeText(m ? m[1] : name);
  if (!m) return { key, kind: "plain" };
  return { key, kind: /x$/i.test(m[2]) ? "x" : /^v/i.test(m[2]) ? "v" : "plain" };
}

function printedNumbers(localId: string, official: number | undefined): string[] {
  const m = /^([A-Z]*)0*(\d+)([A-Z]*)$/i.exec(localId);
  if (!m) return [];
  const [, prefix, digits, suffix] = m;
  const forms = new Set([
    digits,
    digits.padStart(prefix ? 2 : 3, "0"),
    localId.replace(/^\D+/, ""),
  ]);
  return [...forms].map((d) => {
    const number = (prefix + d + (/\D$/.test(d) ? "" : suffix)).toUpperCase();
    // gallery cards print the total of their own list ("TG07/TG30"), which TCGdex does not know
    return prefix || !official
      ? number
      : `${number}/${String(official).padStart(prefix ? 2 : d.length === 3 ? 3 : 1, "0")}`;
  });
}

export function buildCatalog(cards: CatalogCard[], index: SetIndexEntry[]): Catalog {
  const sets = new Map(index.map((s) => [s.id, s]));
  const names = new Map<string, CatalogName>();
  for (const card of cards) {
    const set = sets.get(card.setId);
    if (!set) continue; // TCG Pocket and other sets we do not know
    const { key, kind } = splitName(card.name);
    if (!key) continue;
    const promo = /^\d+$/.test(card.localId) && (!set.official || Number(card.localId) > 400);
    const isPromoSet = promo || /p$/.test(card.setId);
    const entry: CatalogEntry = {
      card,
      numbers: printedNumbers(card.localId, isPromoSet ? undefined : set.official),
      code: set.code,
      numberWeight: isPromoSet && /^\d+$/.test(card.localId) ? 0.6 : 1,
    };
    const id = `${key}|${kind}`;
    const group = names.get(id);
    if (group) group.cards.push(entry);
    else names.set(id, { key, kind, cards: [entry] });
  }
  return {
    names: [...names.values()],
    codes: new Set(index.flatMap((s) => (s.code ? [s.code.toUpperCase()] : []))),
  };
}

// ---------- fuzzy search ----------

const LOOKALIKES: [string, number][] = [
  ["17", 0.3],
  ["1/", 0.3],
  ["7/", 0.3],
  ["1I", 0.1],
  ["1L", 0.2],
  ["/I", 0.2],
  ["/L", 0.3],
  ["0O", 0.1],
  ["0D", 0.2],
  ["0Q", 0.2],
  ["5S", 0.2],
  ["2Z", 0.2],
  ["8B", 0.2],
  ["08", 0.5],
  ["06", 0.5],
  ["38", 0.5],
  ["68", 0.5],
  ["56", 0.5],
  ["35", 0.5],
  ["09", 0.5],
  ["89", 0.5],
  ["4A", 0.4],
  ["6G", 0.3],
];
const DIGIT_COST = new Map<number, number>();
const pair = (a: string, b: string) => a.charCodeAt(0) * 256 + b.charCodeAt(0);
for (const [p, cost] of LOOKALIKES) {
  DIGIT_COST.set(pair(p[0], p[1]), cost);
  DIGIT_COST.set(pair(p[1], p[0]), cost);
}
const digitCost = (a: string, b: string) => DIGIT_COST.get(pair(a, b)) ?? 1;
const letterCost = () => 1;
const isDigit = (c: string | undefined) => c !== undefined && c >= "0" && c <= "9";

/**
 * Cheapest way to find `pattern` anywhere inside `text` (edit distance, free start and end).
 * `end` is the position after the match.
 */
export function findFuzzy(
  pattern: string,
  text: string,
  cost: (a: string, b: string) => number = letterCost,
  startCost: (j: number) => number = () => 0,
): { cost: number; end: number } {
  const n = text.length;
  let prev = new Float64Array(n + 1);
  let cur = new Float64Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = startCost(j);
  for (let i = 0; i < pattern.length; i++) {
    cur[0] = prev[0] + 1;
    const p = pattern[i];
    for (let j = 1; j <= n; j++) {
      const t = text[j - 1];
      let best = prev[j - 1] + (p === t ? 0 : cost(p, t));
      const skip = prev[j] + (p === "/" ? 0.5 : 1);
      if (skip < best) best = skip;
      const extra = cur[j - 1] + 1;
      if (extra < best) best = extra;
      cur[j] = best;
    }
    [prev, cur] = [cur, prev];
  }
  let end = 0;
  for (let j = 1; j <= n; j++) if (prev[j] < prev[end]) end = j;
  return { cost: prev[end], end };
}

/** Every wrong character costs more than a right one brings, so noise does not add up. */
const NAME_ERROR = 2.2;
const NUMBER_ERROR = 2.2;
const CODE_BONUS = 2;

function nameEvidence(name: CatalogName, lines: string[]): number {
  let best = 0;
  for (const line of lines) {
    const { cost, end } = findFuzzy(name.key, line);
    let value = name.key.length - cost * NAME_ERROR;
    if (value <= 0) continue;
    // the logo behind the name: "Maskagato@X", "Melmetal VW"
    const tail = line.slice(end, end + 5);
    const kind: NameKind = tail.includes("x") ? "x" : tail.startsWith("v") ? "v" : "plain";
    if (kind === name.kind) value += kind === "plain" ? 0.3 : 1;
    else if (kind !== "plain" && name.kind === "plain") value -= 0.7;
    if (value > best) best = value;
  }
  return best;
}

function numberEvidence(entry: CatalogEntry, lines: string[], memo: Map<string, number>): number {
  let best = 0;
  for (const pattern of entry.numbers) {
    let value = memo.get(pattern);
    if (value === undefined) {
      value = 0;
      for (const line of lines) {
        // "1/162" inside "31/162" is a different number
        const start = (j: number) => (isDigit(line[j - 1]) ? 0.6 : 0);
        const { cost } = findFuzzy(pattern, line, digitCost, start);
        value = Math.max(value, pattern.length - cost * NUMBER_ERROR);
      }
      memo.set(pattern, value);
    }
    if (value > best) best = value;
  }
  return best * entry.numberWeight;
}

/** Set codes standing in the number lines: "PALDE 015/193", "I ASC 029/217". */
function readCodes(lines: string[], codes: Set<string>): Set<string> {
  const found = new Set<string>();
  for (const token of lines.join(" ").split(/[^A-Z0-9]+/)) {
    if (token.length < 3) continue;
    if (codes.has(token)) found.add(token);
    const bare = token.replace(/(DE|EN|OE|BE)$/, "");
    if (bare.length >= 3 && codes.has(bare)) found.add(bare);
  }
  return found;
}

/** "PAF EN 110/091": the card itself says that it is English. */
export function looksEnglish(numberLines: string[], codes: Set<string>): boolean {
  return numberLines.some((line) => {
    const tokens = line.toUpperCase().split(/[^A-Z0-9]+/);
    return tokens.some(
      (t, i) =>
        (codes.has(t) && tokens[i + 1] === "EN") || (t.endsWith("EN") && codes.has(t.slice(0, -2))),
    );
  });
}

/** Names of the previous stage stand below the name: "Entwickelt sich aus Fukano". */
const withoutPreviousStage = (line: string) =>
  line.replace(/(entw\w*\s+sich|entsteht|evolves|sich)\s+(aus|from).*$/i, "");

/** The cards that explain the texts best, best first. */
export function rankCatalog(catalog: Catalog, texts: CardTexts, limit = 80): CatalogMatch[] {
  const names = [
    ...new Set(texts.names.map((l) => normalizeText(withoutPreviousStage(l))).filter(Boolean)),
  ];
  const numberText = texts.numbers.map((l) => l.toUpperCase());
  const numbers = [
    ...new Set(numberText.map((l) => l.replace(/[^A-Z0-9/]/g, "")).filter((l) => /\d/.test(l))),
  ];
  const codes = readCodes(numberText, catalog.codes);
  if (texts.code) codes.add(texts.code.toUpperCase());
  const memo = new Map<string, number>();
  const result: CatalogMatch[] = [];
  for (const group of catalog.names) {
    const name = nameEvidence(group, names);
    for (const entry of group.cards) {
      const number = numberEvidence(entry, numbers, memo);
      const code = entry.code && codes.has(entry.code.toUpperCase()) ? CODE_BONUS : 0;
      const score = name + number + code;
      if (score > 2.5) result.push({ card: entry.card, score, name, number });
    }
  }
  return result.sort((a, b) => b.score - a.score).slice(0, limit);
}
