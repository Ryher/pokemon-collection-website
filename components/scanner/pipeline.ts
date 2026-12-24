"use client";

import { api } from "@/lib/apiClient";
import type { CardDetails } from "@/lib/cards/types";
import type { CardLang } from "@/lib/domain";
import { compareLooks, ocrCard, toJpegDataUrl } from "@/lib/scan/browser";
import type { CardTexts } from "@/lib/scan/catalog";
import { decide } from "@/lib/scan/decide";
import { verdictStep, type ScanProgress } from "@/lib/scan/progress";
import type { ScanCandidate, ScanHit, ScanHits, ScanOutcome } from "@/lib/scan/types";

/**
 * Recognition stages (Spec 4.2): free OCR in the browser first, Claude Vision as automatic
 * fallback when OCR finds nothing (and directly for Japanese cards). Both only deliver cards that
 * fit the texts; the comparison with the official pictures decides. The user confirms in the UI.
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
  let ocrHits: Judged[] = [];
  if (!forceVision && lang !== "ja") {
    try {
      let texts: CardTexts | undefined;
      for (const reading of ["reading", "readingAgain"] as const) {
        onProgress({ ocr: reading, ai: "waiting" });
        texts = await ocrCard(card, texts);
        onProgress({ ocr: "matching", ai: "waiting" });
        const res = await api<ScanHits>("/api/scan/match", {
          method: "POST",
          body: { lang, names: texts.names, numbers: texts.numbers },
        });
        if (!res.ok) {
          ocr = "failed";
          break;
        }
        onProgress({ ocr: "comparing", ai: "waiting" });
        ocrHits = await judge(card, res.data.hits);
        const { verdict, ranked } = decide(ocrHits);
        ocr = verdictStep(verdict);
        if (verdict !== "none") {
          const candidates = await withVariants(ranked);
          onProgress({ ocr, ai: "notNeeded" });
          return outcome("ocr", verdict, candidates, lang);
        }
      }
    } catch {
      ocr = "failed"; // OCR could not load (offline?) – go on with the AI
    }
  }
  onProgress({ ocr, ai: "asking" });
  const res = await api<ScanHits>("/api/scan/vision", {
    method: "POST",
    body: { lang, image: toJpegDataUrl(card) },
  });
  if (!res.ok) {
    onProgress({ ocr, ai: "failed" });
    // no AI available: doubtful OCR hits are better than nothing
    const { verdict, ranked } = decide(ocrHits, { last: true });
    return {
      ...outcome(verdict === "none" ? "vision" : "ocr", verdict, await withVariants(ranked), lang),
      note: res.error,
    };
  }
  const { verdict, ranked } = decide(await judge(card, res.data.hits), { last: true });
  const candidates = await withVariants(ranked);
  onProgress({ ocr, ai: verdictStep(verdict) });
  return outcome("vision", verdict, candidates, lang);
}

type Judged = ScanHit & { look: number | null };

async function judge(card: HTMLCanvasElement, hits: ScanHit[]): Promise<Judged[]> {
  const looks = await compareLooks(
    card,
    hits.map((h) => h.imageUrl),
  );
  return hits.map((h, i) => ({ ...h, look: looks[i] }));
}

/** Loads which prints exist, only for the few cards that are shown. */
function withVariants(hits: Judged[]): Promise<ScanCandidate[]> {
  return Promise.all(
    hits.map(async (judged) => {
      const hit: ScanHit & { look?: unknown } = { ...judged };
      delete hit.look;
      const res = await api<{ card: CardDetails }>(
        `/api/cards/${hit.lang}/${encodeURIComponent(hit.id)}`,
      );
      return { ...hit, variants: res.ok ? res.data.card.variants : [] };
    }),
  );
}

const outcome = (
  stage: ScanOutcome["stage"],
  verdict: ScanOutcome["verdict"],
  candidates: ScanCandidate[],
  fallback: CardLang,
): ScanOutcome => ({
  stage,
  verdict,
  candidates,
  // the card's own language wins over the setting
  lang: candidates[0]?.lang ?? fallback,
});
