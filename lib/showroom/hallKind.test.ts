import { describe, expect, it } from "vitest";
import { HALL_KINDS, hallKind } from "./hallKind";

// GET https://api.tcgdex.net/v2/{de,en,ja}/types
const DE = "Drache Elektro Farblos Fee Feuer Kampf Metall Pflanze Psycho Unlicht Wasser".split(" ");
const EN =
  "Colorless Darkness Dragon Fairy Fighting Fire Grass Lightning Metal Psychic Water".split(" ");

describe("hallKind", () => {
  it.each([
    ["German", DE],
    ["English/Japanese", EN],
  ])("gives every %s type its own picture", (_, names) => {
    expect(new Set(names.map((n) => hallKind([n])))).toEqual(new Set(HALL_KINDS));
  });

  it("maps the types to the right picture", () => {
    expect(hallKind(["Elektro"])).toBe("lightning");
    expect(hallKind(["Lightning"])).toBe("lightning");
    expect(hallKind(["Unlicht"])).toBe("darkness");
    expect(hallKind(["Drache", "Feuer"])).toBe("dragon");
  });

  it("falls back to the neutral picture", () => {
    expect(hallKind(null)).toBe("colorless");
    expect(hallKind([])).toBe("colorless");
    expect(hallKind(["???"])).toBe("colorless");
  });
});
