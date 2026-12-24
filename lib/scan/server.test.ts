import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const url = (lang: string, id: string) => `https://assets.tcgdex.net/${lang}/sv/sv02/${id}`;
const CARDS = {
  de: [
    { id: "sv02-001", localId: "001", name: "Hoppspross", image: url("de", "001") },
    { id: "sv02-002", localId: "002", name: "Hubelupf" }, // no German picture
    { id: "sv02-003", localId: "003", name: "Papungha" },
  ],
  en: [
    { id: "sv02-001", localId: "001", name: "Hoppip", image: url("en", "001") },
    { id: "sv02-002", localId: "002", name: "Skiploom", image: url("en", "002") },
    { id: "sv02-003", localId: "003", name: "Jumpluff", image: url("en", "003") },
  ],
  ja: [],
};
vi.mock("@/lib/tcgdex", async (original) => ({
  ...(await original<object>()),
  listCards: async (lang: keyof typeof CARDS) => CARDS[lang],
}));
vi.mock("@/lib/cards/repository", async (original) => ({
  ...(await original<object>()),
  getSetIndex: async () => [
    { id: "sv02", name: "Testset", code: "PAL", official: 193, total: 279, releaseDate: null },
  ],
}));

const { findHits } = await import("./server");
const db = {} as SupabaseClient;

describe("findHits", () => {
  it("finds a German card by name and number", async () => {
    const hits = await findHits(db, "de", { names: ["Hoppspross"], numbers: ["001/193"] });
    expect(hits[0]).toMatchObject({
      lang: "de",
      id: "sv02-001",
      setName: "Testset",
      setTotal: 193,
    });
    expect(hits[0].imageUrl).toContain("/de/");
  });

  it("uses the English picture when the German one is missing", async () => {
    const hits = await findHits(db, "de", { names: ["Hubelupf"], numbers: [] });
    expect(hits[0]).toMatchObject({ lang: "de", id: "sv02-002" });
    expect(hits[0].imageUrl).toContain("/en/");
  });

  it("finds an English card although German was chosen", async () => {
    const hits = await findHits(db, "de", { names: ["Jumpluff"], numbers: ["003/193"] });
    expect(hits[0]).toMatchObject({ lang: "en", id: "sv02-003" });
  });

  it("returns nothing without readable text", async () => {
    expect(await findHits(db, "de", { names: [], numbers: [] })).toEqual([]);
    expect(await findHits(db, "ja", { names: ["???"], numbers: [] })).toEqual([]);
  });
});
