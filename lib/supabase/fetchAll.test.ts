import { describe, expect, it } from "vitest";
import { fetchAll } from "./fetchAll";

describe("fetchAll", () => {
  const source = Array.from({ length: 2500 }, (_, i) => i);
  const page = (from: number, to: number) =>
    Promise.resolve({ data: source.slice(from, to + 1), error: null });

  it("loads every page", async () => {
    expect(await fetchAll(page)).toHaveLength(2500);
    expect((await fetchAll(page, 1000)).at(-1)).toBe(2499);
  });

  it("stops on an exactly full last page", async () => {
    const calls: number[] = [];
    const rows = await fetchAll((from, to) => {
      calls.push(from);
      return Promise.resolve({ data: source.slice(0, 2000).slice(from, to + 1), error: null });
    });
    expect(rows).toHaveLength(2000);
    expect(calls).toEqual([0, 1000, 2000]);
  });

  it("throws database errors", async () => {
    await expect(
      fetchAll(() => Promise.resolve({ data: null, error: new Error("x") })),
    ).rejects.toThrow("x");
  });
});
