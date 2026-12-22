import { describe, expect, it } from "vitest";
import { parseInfoLine } from "./parseInfoLine";

describe("parseInfoLine", () => {
  it("parses a Scarlet & Violet German line", () => {
    expect(parseInfoLine("G PAF DE 110/091")).toEqual({
      setCode: "PAF",
      lang: "DE",
      number: "110",
      total: "091",
    });
  });

  it("handles merged code and language", () => {
    expect(parseInfoLine("G PAFDE 224/091")).toMatchObject({
      setCode: "PAF",
      lang: "DE",
      number: "224",
    });
  });

  it("accepts OCR variants of the slash and extra spaces", () => {
    expect(parseInfoLine("PAL DE 001 | 193")).toMatchObject({
      setCode: "PAL",
      number: "001",
      total: "193",
    });
    expect(parseInfoLine("MEW EN 151\\165")).toMatchObject({ setCode: "MEW", number: "151" });
  });

  it("parses Japanese codes with lowercase suffix", () => {
    expect(parseInfoLine("SV2a 001/165")).toEqual({
      setCode: "SV2a",
      lang: undefined,
      number: "001",
      total: "165",
    });
  });

  it("parses older cards with number only", () => {
    expect(parseInfoLine("136/202")).toEqual({
      setCode: undefined,
      lang: undefined,
      number: "136",
      total: "202",
    });
  });

  it("does not take the regulation mark as set code", () => {
    expect(parseInfoLine("G 110/091")?.setCode).toBeUndefined();
  });

  it("parses trainer gallery style numbers", () => {
    expect(parseInfoLine("SIT DE TG07/TG30")).toMatchObject({ setCode: "SIT", number: "TG07" });
  });

  it("separates a language marker glued to the number", () => {
    const expected = { setCode: "PAF", lang: "DE", number: "110", total: "091" };
    expect(parseInfoLine("G PAF DE110/091")).toEqual(expected);
    expect(parseInfoLine("PAFDE110/091")).toEqual(expected);
  });

  it("returns null for garbage", () => {
    expect(parseInfoLine("")).toBeNull();
    expect(parseInfoLine("Illustr Kouki Saitou")).toBeNull();
  });

  it("ignores OCR punctuation noise", () => {
    expect(parseInfoLine("« G | PAF DE 110/091.")).toMatchObject({
      setCode: "PAF",
      number: "110",
      total: "091",
    });
  });
});
