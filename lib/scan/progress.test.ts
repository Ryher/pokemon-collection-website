import { describe, expect, it } from "vitest";
import { progressSteps, runningText, verdictStep } from "./progress";

describe("scan progress", () => {
  it("names the running step", () => {
    expect(runningText({ ocr: "reading", ai: "waiting" })).toBe(
      "Texterkennung (OCR) liest die Karte …",
    );
    expect(runningText({ ocr: "notEnough", ai: "asking" })).toBe("Claude KI wird gefragt …");
    expect(runningText({ ocr: "enough", ai: "notNeeded" })).toBeNull();
  });

  it("tells whether OCR was enough or Claude was asked", () => {
    const text = (p: Parameters<typeof progressSteps>[0]) => progressSteps(p).map((s) => s.text);
    expect(text({ ocr: verdictStep("sure"), ai: "notNeeded" })).toEqual([
      "hat gereicht",
      "nicht gebraucht",
    ]);
    expect(text({ ocr: verdictStep("none"), ai: verdictStep("sure") })).toEqual([
      "hat nicht gereicht",
      "hat die Karte erkannt",
    ]);
  });
});
