import { describe, expect, it } from "vitest";
import type { SetIndexEntry } from "../tcgdex/client";
import { candidateSets, findSetCode, nameScore, textBeforeNumber, verdictFor } from "./match";

const INDEX: SetIndexEntry[] = [
  { id: "sv02", name: "Entwicklungen in Paldea", code: "PAL", official: 193, serieId: "sv" },
  { id: "sv04.5", name: "Paldeas Schicksale", code: "PAF", official: 91, serieId: "sv" },
  { id: "swsh3", name: "Flammende Finsternis", official: 189, serieId: "swsh" },
  { id: "old91", name: "Old set", official: 91, serieId: "x" },
];
const CODES = INDEX.flatMap((s) => (s.code ? [s.code] : []));

describe("nameScore", () => {
  it("ignores junk around the name (real OCR output)", () => {
    expect(nameScore("“Glutexo A", "Glutexo")).toBe(1);
    expect(nameScore("gSCchligdri Le", "Schligdri")).toBeGreaterThanOrEqual(0.8);
  });
  it("handles accents and suffixes", () => {
    expect(nameScore("Glurak-ex", "Glurak-ex")).toBe(1);
    expect(nameScore("Pokémon", "Pokemon")).toBe(1);
  });
  it("is low for unrelated text", () => {
    expect(nameScore("Raichu", "Glutexo")).toBeLessThan(0.4);
    expect(nameScore("", "Glutexo")).toBe(0);
  });
});

describe("findSetCode", () => {
  it("finds exact and merged codes", () => {
    expect(findSetCode("[ G ] PAF DE", CODES)).toBe("PAF");
    expect(findSetCode("GPAFDE", CODES)).toBeUndefined(); // regulation mark glued on: not guessed
    expect(findSetCode("G PAFDE", CODES)).toBe("PAF");
  });
  it("does not confuse similar codes", () => {
    expect(findSetCode("PAX DE", CODES)).toBeUndefined();
  });
});

describe("textBeforeNumber", () => {
  it("drops trailing OCR noise after the number (real case: 'Ss' read as code SS)", () => {
    expect(textBeforeNumber("l 6 232/091 Ss", "232")).toBe("l 6 ");
  });
});

describe("candidateSets", () => {
  it("uses the printed code first, other sets with the same total after it", () => {
    expect(candidateSets({ setCode: "PAF", number: "110", total: "091" }, INDEX)).toEqual([
      { setId: "sv04.5", path: "code" },
      { setId: "old91", path: "total" },
    ]);
  });
  it("keeps total candidates after a code candidate (misread code)", () => {
    expect(candidateSets({ setCode: "PAL", number: "232", total: "091" }, INDEX)).toEqual([
      { setId: "sv02", path: "code" },
      { setId: "sv04.5", path: "total" },
      { setId: "old91", path: "total" },
    ]);
  });
  it("falls back to the printed total", () => {
    expect(candidateSets({ number: "110", total: "091" }, INDEX)).toEqual([
      { setId: "sv04.5", path: "total" },
      { setId: "old91", path: "total" },
    ]);
  });
  it("returns nothing without code or total", () => {
    expect(candidateSets({ number: "110" }, INDEX)).toEqual([]);
  });
});

describe("verdictFor", () => {
  it("is stricter for total-only matches", () => {
    expect(verdictFor("code", 0.65)).toBe("sure");
    expect(verdictFor("total", 0.65)).toBe("unsure");
    expect(verdictFor("total", 0.9)).toBe("sure");
  });
});
