import type { ScanStage } from "@/lib/domain";
import type { ScanOutcome } from "./types";

/** Where a recognition run is right now; shown live in the scanner (Spec 2.2). */
export interface ScanProgress {
  ocr:
    | "reading"
    | "readingAgain"
    | "matching"
    | "comparing"
    | "enough"
    | "several"
    | "notEnough"
    | "skipped"
    | "overruled"
    | "failed";
  ai: "waiting" | "notNeeded" | "asking" | "enough" | "several" | "notEnough" | "failed";
}

export type StepTone = "idle" | "running" | "good" | "warn" | "bad";

const OCR: Record<ScanProgress["ocr"], [string, StepTone]> = {
  reading: ["liest die Karte …", "running"],
  readingAgain: ["schaut genauer hin …", "running"],
  matching: ["sucht in der Kartendatenbank …", "running"],
  comparing: ["vergleicht mit den Kartenbildern …", "running"],
  enough: ["hat gereicht", "good"],
  several: ["mehrere Treffer", "warn"],
  notEnough: ["hat nicht gereicht", "warn"],
  skipped: ["übersprungen (kann kein Japanisch)", "idle"],
  overruled: ["nicht übernommen", "idle"],
  failed: ["nicht verfügbar", "bad"],
};

const AI: Record<ScanProgress["ai"], [string, StepTone]> = {
  waiting: ["nur falls nötig", "idle"],
  notNeeded: ["nicht gebraucht", "idle"],
  asking: ["wird gefragt …", "running"],
  enough: ["hat die Karte erkannt", "good"],
  several: ["mehrere Treffer", "warn"],
  notEnough: ["hat nichts erkannt", "bad"],
  failed: ["nicht verfügbar", "bad"],
};

export const STAGE_LABELS: Record<ScanStage, string> = {
  ocr: "Texterkennung (OCR)",
  vision: "Claude KI",
  manual: "Suche",
};

export const progressSteps = (p: ScanProgress) =>
  [
    { key: "ocr", label: STAGE_LABELS.ocr, text: OCR[p.ocr][0], tone: OCR[p.ocr][1] },
    { key: "ai", label: STAGE_LABELS.vision, text: AI[p.ai][0], tone: AI[p.ai][1] },
  ] as const;

/** One line for the photo: what is happening right now, or null when the run is over. */
export function runningText(p: ScanProgress): string | null {
  const step = progressSteps(p).find((s) => s.tone === "running");
  return step ? `${step.label} ${step.text}` : null;
}

/** One line for the photo once the run is over. */
export function resultText(res: Pick<ScanOutcome, "verdict" | "stage">): string {
  if (res.verdict === "sure") return `Erkannt mit ${STAGE_LABELS[res.stage]}`;
  return res.verdict === "unsure" ? "Mehrere Treffer: unten auswählen" : "Nicht erkannt";
}

/** Verdict of a stage in the words of its status line. */
export function verdictStep(verdict: ScanOutcome["verdict"]) {
  return ({ sure: "enough", unsure: "several", none: "notEnough" } as const)[verdict];
}
