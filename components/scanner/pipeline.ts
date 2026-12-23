"use client";

import { api } from "@/lib/apiClient";
import type { CardLang } from "@/lib/domain";
import { ocrCard, toJpegDataUrl } from "@/lib/scan/browser";
import { verdictStep, type ScanProgress } from "@/lib/scan/progress";
import type { ScanOutcome, ScanResponse } from "@/lib/scan/types";

/**
 * Recognition stages (Spec 4.2): free OCR in the browser first, Claude Vision as automatic
 * fallback when OCR finds nothing (and directly for Japanese cards). The user confirms in the UI.
 * `onProgress` reports every step, so the UI can show what is happening and who recognized it.
 */
export async function recognizeCard(
  card: HTMLCanvasElement,
  lang: CardLang,
  {
    forceVision = false,
    onProgress = () => {},
  }: { forceVision?: boolean; onProgress?: (p: ScanProgress) => void } = {},
): Promise<ScanOutcome> {
  let ocr: ScanProgress["ocr"] = forceVision ? "overruled" : "skipped";
  if (!forceVision && lang !== "ja") {
    try {
      onProgress({ ocr: "reading", ai: "waiting" });
      const texts = await ocrCard(card);
      onProgress({ ocr: "matching", ai: "waiting" });
      const res = await api<ScanResponse>("/api/scan/match", {
        method: "POST",
        body: { lang, ...texts },
      });
      ocr = res.ok ? verdictStep(res.data.verdict) : "failed";
      if (res.ok && res.data.verdict !== "none") {
        onProgress({ ocr, ai: "notNeeded" });
        return withLang(res.data, lang);
      }
    } catch {
      ocr = "failed"; // OCR could not load (offline?) – go on with the AI
    }
  }
  onProgress({ ocr, ai: "asking" });
  const res = await api<ScanResponse>("/api/scan/vision", {
    method: "POST",
    body: { lang, image: toJpegDataUrl(card) },
  });
  onProgress({ ocr, ai: res.ok ? verdictStep(res.data.verdict) : "failed" });
  if (!res.ok) return { verdict: "none", candidates: [], stage: "vision", lang, note: res.error };
  return withLang(res.data, lang);
}

/** The card's own language wins over the setting. */
function withLang(res: ScanResponse, fallback: CardLang): ScanOutcome {
  return { ...res, lang: res.candidates[0]?.lang ?? fallback };
}
