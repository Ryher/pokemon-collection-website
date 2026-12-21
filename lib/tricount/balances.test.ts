import { describe, expect, it } from "vitest";
import { computeBalances, splitEvenly, toCents, validateCustomSplit } from "./balances";
import type { TricountEntry } from "./client";

const ref = (uuid: string) => ({ RegistryMembershipNonUser: { id: 1, uuid } });

function expense(
  payer: string,
  total: string,
  shares: [string, string][],
  status = "ACTIVE",
): TricountEntry {
  return {
    id: 1,
    uuid: "e",
    date: "2026-12-21 10:00:00.000000",
    type_transaction: "NORMAL",
    status,
    amount: { value: `-${total}`, currency: "EUR" },
    membership_owned: ref(payer),
    allocations: shares.map(([m, v]) => ({
      membership: ref(m),
      amount: { value: `-${v}`, currency: "EUR" },
    })),
  };
}

describe("computeBalances", () => {
  it("credits the payer and debits the participants", () => {
    const b = computeBalances([
      expense("A", "30.00", [
        ["A", "10.00"],
        ["B", "10.00"],
        ["C", "10.00"],
      ]),
      expense("B", "9.99", [
        ["A", "3.33"],
        ["B", "3.33"],
        ["C", "3.33"],
      ]),
    ]);
    expect(b.get("A")).toBe(2000 - 333);
    expect(b.get("B")).toBe(-1000 + 999 - 333);
    expect(b.get("C")).toBe(-1000 - 333);
    // balances of a closed group always add up to zero
    expect([...b.values()].reduce((x, y) => x + y, 0)).toBe(0);
  });

  it("ignores deleted entries", () => {
    expect(computeBalances([expense("A", "5", [["B", "5"]], "DELETED")]).size).toBe(0);
  });

  it("supports allocations referenced by membership_uuid", () => {
    const e = expense("A", "4", []);
    e.allocations = [{ membership_uuid: "B", amount: { value: "-4", currency: "EUR" } }];
    expect(computeBalances([e]).get("B")).toBe(-400);
  });
});

describe("splitEvenly", () => {
  it("adds up exactly, leftover cents go to the first people", () => {
    const s = splitEvenly(1000, ["A", "B", "C"]);
    expect([...s.values()]).toEqual([334, 333, 333]);
    expect([...s.values()].reduce((a, b) => a + b, 0)).toBe(1000);
  });

  it("needs at least one person", () => {
    expect(() => splitEvenly(100, [])).toThrow();
  });
});

describe("validateCustomSplit / toCents", () => {
  it("checks the sum", () => {
    expect(
      validateCustomSplit(
        1000,
        new Map([
          ["A", 500],
          ["B", 500],
        ]),
      ),
    ).toBeNull();
    expect(
      validateCustomSplit(
        1000,
        new Map([
          ["A", 500],
          ["B", 400],
        ]),
      ),
    ).toMatch(/9,00 € statt 10,00 €/);
    expect(
      validateCustomSplit(
        1000,
        new Map([
          ["A", 1100],
          ["B", -100],
        ]),
      ),
    ).toMatch(/negativ/);
  });
  it("converts without float errors", () => {
    expect(toCents("-9.99")).toBe(-999);
    expect(toCents(0.1 + 0.2)).toBe(30);
  });
});
