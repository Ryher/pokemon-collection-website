"use client";

import { api } from "@/lib/apiClient";
import type { CardLang } from "@/lib/domain";
import { ocrCard, toJpegDataUrl } from "@/lib/scan/browser";
import type { ScanOutcome, ScanResponse } from "@/lib/scan/types";

/**
 * Recognition stages (Spec 4.2): free OCR in the browser first, Claude Vision as automatic
 * fallback when OCR finds nothing (and directly for Japanese cards). The user confirms in the UI.
 */
export async function recognizeCard(
  card: HTMLCanvasElement,
  lang: CardLang,
  { forceVision = false }: { forceVision?: boolean } = {},
): Promise<ScanOutcome> {
  if (!forceVision && lang !== "ja") {
    try {
      const texts = await ocrCard(card);
      const res = await api<ScanResponse>("/api/scan/match", {
        method: "POST",
        body: { lang, ...texts },
      });
      if (res.ok && res.data.verdict !== "none") return withLang(res.data, lang);
    } catch {
      // OCR could not load (offline?) – go on with the AI
    }
  }
  const res = await api<ScanResponse>("/api/scan/vision", {
    method: "POST",
    body: { lang, image: toJpegDataUrl(card) },
  });
  if (!res.ok) return { verdict: "none", candidates: [], stage: "vision", lang, note: res.error };
  return withLang(res.data, lang);
}

/** The card's own language wins over the setting. */
function withLang(res: ScanResponse, fallback: CardLang): ScanOutcome {
  return { ...res, lang: res.candidates[0]?.lang ?? fallback };
}
