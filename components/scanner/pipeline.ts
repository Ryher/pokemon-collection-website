"use client";

import type { CardLang } from "@/lib/domain";
import { ocrCard, toJpegDataUrl } from "@/lib/scan/browser";
import type { ScanCandidate, ScanOutcome, ScanResponse } from "@/lib/scan/types";

async function post(url: string, body: unknown): Promise<ScanResponse | { error: string }> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    return res.ok ? (json as ScanResponse) : { error: json.error ?? `Fehler ${res.status}` };
  } catch {
    return { error: "Keine Verbindung" };
  }
}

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
      const res = await post("/api/scan/match", { lang, ...texts });
      if (!("error" in res) && res.verdict !== "none") return { ...res, lang };
    } catch {
      // OCR could not load (offline?) – go on with the AI
    }
  }
  const res = await post("/api/scan/vision", { lang, image: toJpegDataUrl(card) });
  if ("error" in res) {
    const candidates: ScanCandidate[] = [];
    return { verdict: "none", candidates, stage: "vision", lang, note: res.error };
  }
  return { ...res, lang: res.candidates[0]?.lang ?? lang };
}
