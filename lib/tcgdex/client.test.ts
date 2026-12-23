import { afterEach, describe, expect, it, vi } from "vitest";
import { withEnglishImages } from "./client";

const stub = (f: (url: string) => Promise<Response>) => {
  const mock = vi.fn(f);
  vi.stubGlobal("fetch", mock);
  return mock;
};
afterEach(() => vi.unstubAllGlobals());

describe("withEnglishImages", () => {
  const cards = [{ id: "dp1-3" }, { id: "sv02-001", image: "de/1" }, { id: "mep-1" }];

  it("fills only missing German images", async () => {
    const fetch = stub(async () => Response.json([{ id: "dp1-3", image: "en/3" }]));
    expect(await withEnglishImages("de", cards)).toEqual([
      { id: "dp1-3", image: "en/3" },
      { id: "sv02-001", image: "de/1" },
      { id: "mep-1", image: undefined },
    ]);
    expect(decodeURIComponent(String(fetch.mock.calls[0][0]))).toContain(
      "/en/cards?id=eq:dp1-3|mep-1",
    );
  });

  it("asks nothing for other languages or complete lists", async () => {
    const fetch = stub(async () => Response.json([]));
    await withEnglishImages("ja", cards);
    await withEnglishImages("de", [cards[1]]);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("keeps the cards when TCGdex fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    stub(() => Promise.reject(new Error("offline")));
    expect(await withEnglishImages("de", cards)).toHaveLength(3);
  });
});
