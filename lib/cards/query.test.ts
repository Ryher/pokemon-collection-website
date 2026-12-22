import { describe, expect, it } from "vitest";
import { parseSearchQuery } from "./query";

describe("parseSearchQuery", () => {
  it("detects printed set code + number", () => {
    expect(parseSearchQuery("PAF 110")).toEqual({ kind: "code", code: "PAF", number: "110" });
    expect(parseSearchQuery("PAF 110/091")).toEqual({ kind: "code", code: "PAF", number: "110" });
    expect(parseSearchQuery("SIT TG07")).toEqual({ kind: "code", code: "SIT", number: "TG07" });
    expect(parseSearchQuery("SV2a 001")).toEqual({ kind: "code", code: "SV2a", number: "001" });
  });

  it("detects number/total", () => {
    expect(parseSearchQuery("110/091")).toEqual({
      kind: "numberTotal",
      number: "110",
      total: "091",
    });
    expect(parseSearchQuery(" 25 / 102 ")).toEqual({
      kind: "numberTotal",
      number: "25",
      total: "102",
    });
  });

  it("treats everything else as a name", () => {
    expect(parseSearchQuery("Glurak-ex")).toEqual({ kind: "name", name: "Glurak-ex" });
    expect(parseSearchQuery("Mew 151")).toMatchObject({ kind: "name", name: "Mew 151" });
    expect(parseSearchQuery("Dunkles  Glurak")).toEqual({ kind: "name", name: "Dunkles Glurak" });
  });

  it("remembers that lowercase text may be a set code (phone keyboards)", () => {
    expect(parseSearchQuery("paf 110")).toEqual({
      kind: "name",
      name: "paf 110",
      asCode: { code: "PAF", number: "110" },
    });
    expect(parseSearchQuery("Glurak")).toEqual({ kind: "name", name: "Glurak" });
  });

  it("ignores too short input", () => {
    expect(parseSearchQuery("")).toBeNull();
    expect(parseSearchQuery("a")).toBeNull();
  });
});
