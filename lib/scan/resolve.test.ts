import { describe, expect, it } from "vitest";
import type { CardFull, SetIndexEntry } from "../tcgdex";
import { infoFromOcr, resolveScan } from "./resolve";

const INDEX: SetIndexEntry[] = [
  { id: "sv04.5", name: "Paldeas Schicksale", code: "PAF", official: 91, serieId: "sv" },
  { id: "old91", name: "Altes Set", official: 91, serieId: "x" },
  { id: "sv02", name: "Entwicklungen in Paldea", code: "PAL", official: 193, serieId: "sv" },
];

const CARDS: Record<string, string> = {
  "sv04.5-110": "Glutexo",
  "old91-110": "Raichu",
  "sv02-110": "Hoppspross",
};

function fakeFind(setId: string, number: string): Promise<CardFull | null> {
  const id = `${setId}-${number}`;
  const name = CARDS[id];
  return Promise.resolve(
    name
      ? ({
          id,
          localId: number,
          name,
          category: "Pokemon",
          set: { id: setId, name: setId, cardCount: { total: 0, official: 0 } },
        } as CardFull)
      : null,
  );
}

describe("infoFromOcr (real outputs from the Phase 0 spike)", () => {
  it("takes number from the normal pass and ignores codes after the number", () => {
    const info = infoFromOcr(
      { infoText: "l 6 232/091 Ss", infoInvText: "So", nameText: "> MewESX< 7" },
      ["PAF", "SS"],
    );
    expect(info).toEqual({ setCode: undefined, lang: undefined, number: "232", total: "091" });
  });

  it("finds the code in the normal pass", () => {
    const info = infoFromOcr({ infoText: "8 PAF 220/091 WS", infoInvText: "So", nameText: "" }, [
      "PAF",
    ]);
    expect(info?.setCode).toBe("PAF");
  });
});

describe("resolveScan", () => {
  it("is sure with a code match and a fitting name", async () => {
    const r = await resolveScan(
      { setCode: "PAF", number: "110", total: "091" },
      "EC Glutexo ZZ",
      INDEX,
      fakeFind,
    );
    expect(r.verdict).toBe("sure");
    expect(r.candidates[0].card.id).toBe("sv04.5-110");
  });

  it("uses total + name when the code is missing", async () => {
    const r = await resolveScan({ number: "110", total: "091" }, "“5 Glutexo 4", INDEX, fakeFind);
    expect(r.verdict).toBe("sure");
    expect(r.candidates.map((c) => c.card.id)).toEqual(["sv04.5-110"]); // Raichu does not fit the name
  });

  it("is unsure when the name only partly fits", async () => {
    const r = await resolveScan({ number: "110", total: "091" }, "Glut", INDEX, fakeFind);
    expect(r.verdict).toBe("unsure");
    expect(r.candidates.map((c) => c.card.id)).toEqual(["sv04.5-110"]);
  });

  it("drops misread matches whose name does not fit (falls back to AI)", async () => {
    // real browser OCR of a full-art card: "PAR" instead of "PAF"
    const r = await resolveScan({ setCode: "PAL", number: "110" }, "ScChligdris", INDEX, fakeFind);
    expect(r.verdict).toBe("none");
  });

  it("recognizes Japanese cards (names without Latin letters)", async () => {
    const ja: SetIndexEntry[] = [
      { id: "SV2a", name: "151", code: "SV2a", official: 165, serieId: "SV" },
    ];
    const find = () =>
      Promise.resolve({ id: "SV2a-001", localId: "001", name: "フシギダネ" } as CardFull);
    const r = await resolveScan({ setCode: "sv2A", number: "001" }, "フシギダネ", ja, find);
    expect(r.verdict).toBe("sure");
    const wrong = await resolveScan({ setCode: "SV2a", number: "001" }, "ピカチュウ", ja, find);
    expect(wrong.verdict).toBe("none");
  });

  it("prefers a perfect name over a misread set code", async () => {
    // code "PAL" was misread, "Glut…" fits the card found by the printed total
    const cards: Record<string, string> = { "sv02-110": "Glumanda", "sv04.5-110": "Glutexo" };
    const find = (s: string, n: string) => {
      const name = cards[`${s}-${n}`];
      return Promise.resolve(name ? ({ id: `${s}-${n}`, name } as CardFull) : null);
    };
    const r = await resolveScan(
      { setCode: "PAL", number: "110", total: "091" },
      "Glutexo",
      INDEX,
      find,
    );
    expect(r.candidates[0].card.id).toBe("sv04.5-110");
  });

  it("returns none without info or matches", async () => {
    expect((await resolveScan(null, "x", INDEX, fakeFind)).verdict).toBe("none");
    expect((await resolveScan({ number: "999", total: "091" }, "x", INDEX, fakeFind)).verdict).toBe(
      "none",
    );
  });
});
