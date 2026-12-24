import { describe, expect, it } from "vitest";
import type { SetIndexEntry } from "../tcgdex/client";
import { buildCatalog, looksEnglish, rankCatalog, type CatalogCard } from "./catalog";

const SETS: SetIndexEntry[] = [
  { id: "sv02", name: "Entwicklungen in Paldea", code: "PAL", official: 193, serieId: "sv" },
  { id: "sv04.5", name: "Paldeas Schicksale", code: "PAF", official: 91, serieId: "sv" },
  { id: "sv06", name: "Maskerade", code: "TWM", official: 167, serieId: "sv" },
  { id: "swsh6", name: "Schaurige Herrschaft", official: 198, serieId: "swsh" },
  { id: "xy8", name: "TURBOstart", official: 162, serieId: "xy" },
  { id: "svp", name: "Promos", code: "SVP", official: 0, serieId: "sv" },
  { id: "SV2a", name: "151", code: "SV2a", official: 165, serieId: "SV" },
];
const card = (id: string, name: string): CatalogCard => {
  const at = id.lastIndexOf("-");
  return { id, name, setId: id.slice(0, at), localId: id.slice(at + 1) };
};
const CATALOG = buildCatalog(
  [
    card("sv02-015", "Maskagato-ex"),
    card("sv02-256", "Maskagato-ex"),
    card("sv02-013", "Maskagato"),
    card("sv04.5-110", "Glutexo"),
    card("sv04.5-008", "Glutexo"),
    card("sv06-191", "Magcargo-ex"),
    card("sv06-117", "Cerapendra"),
    card("swsh6-70", "Calamanero"),
    card("xy8-1", "Paras"),
    card("xy8-31", "Parasek"),
    card("svp-011", "Arkani"),
    card("sv02-032", "Arkani"),
    card("sv02-031", "Fukano"),
    card("SV2a-001", "フシギダネ"),
    card("A1-001", "Glutexo"), // TCG Pocket: set unknown
  ],
  SETS,
);
const best = (names: string[], numbers: string[]) =>
  rankCatalog(CATALOG, { names, numbers }).map((m) => m.card.id);

describe("rankCatalog (texts as really read from photos)", () => {
  it("finds the card although characters are wrong", () => {
    expect(best(["|MascargoC"], ["WD 1917167", "E TU N 197/717167"])[0]).toBe("sv06-191");
    expect(best(["Cerapendra /"], ["UL TWH 597/767 5", "3 WTS 1717/7167"])[0]).toBe("sv06-117");
    expect(best(["Maskagato(2X 4", "Maskagato(@&, X a"], ["4 6/ 1117 075/793"])[0]).toBe(
      "sv02-015",
    );
  });

  it("knows zero padding and unpadded numbers of older sets", () => {
    expect(best(["Calamanero"], ["E E 070/198"])[0]).toBe("swsh6-70");
    expect(best(["/Paras /)"], ["K  1/162 7"])[0]).toBe("xy8-1");
  });

  it("lets number or name decide alone when the other one is unreadable", () => {
    expect(best([], ["PAF 110/091"])[0]).toBe("sv04.5-110");
    const both = best(["Glutexo A"], []);
    expect(both.slice(0, 2).sort()).toEqual(["sv04.5-008", "sv04.5-110"]);
  });

  it("does not mistake the previous stage for the name", () => {
    expect(best(["Arkani KP", "Entwickelt sich aus Fukano"], ["SVPDE 011"])[0]).toBe("svp-011");
  });

  it("prefers the longer name and ignores TCG Pocket cards", () => {
    expect(best(["Parasek"], [])[0]).toBe("xy8-31");
    expect(best(["Glutexo"], ["001"])).not.toContain("A1-001");
  });

  it("finds Japanese cards read by Claude", () => {
    const hits = rankCatalog(CATALOG, {
      names: ["フシギダネ"],
      numbers: ["001/165"],
      code: "sv2A",
    });
    expect(hits[0].card.id).toBe("SV2a-001");
    expect(hits[0].score).toBeGreaterThan(12);
  });

  it("returns nothing for noise", () => {
    expect(best(["", "~ |"], ["", "HR"])).toEqual([]);
  });
});

describe("looksEnglish", () => {
  it("reads the language behind the set code", () => {
    expect(looksEnglish(["G PAF EN 110/091"], CATALOG.codes)).toBe(true);
    expect(looksEnglish(["PALEN 001/193"], CATALOG.codes)).toBe(true);
    expect(looksEnglish(["G PAF DE 110/091", "EN"], CATALOG.codes)).toBe(false);
  });
});
