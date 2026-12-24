import { describe, expect, it } from "vitest";
import type { SetIndexEntry } from "../tcgdex/client";
import { candidateSets, normalizeText } from "./match";

const INDEX: SetIndexEntry[] = [
  { id: "sv02", name: "Entwicklungen in Paldea", code: "PAL", official: 193, serieId: "sv" },
  { id: "sv04.5", name: "Paldeas Schicksale", code: "PAF", official: 91, serieId: "sv" },
  { id: "swsh3", name: "Flammende Finsternis", official: 189, serieId: "swsh" },
  { id: "old91", name: "Old set", official: 91, serieId: "x" },
];

describe("normalizeText", () => {
  it("keeps letters of every script, drops accents and punctuation", () => {
    expect(normalizeText("Pokémon-Fänger!")).toBe("pokemonfanger");
    expect(normalizeText("フシギダネ")).not.toBe("");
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
