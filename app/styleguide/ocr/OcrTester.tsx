"use client";

/* eslint-disable @next/next/no-img-element -- local picture */
import { useState } from "react";
import { cardFromFile, compareLooks, ocrCard, toJpegDataUrl } from "@/lib/scan/browser";
import type { CardTexts } from "@/lib/scan/catalog";

type Result = CardTexts & { ms: number; look?: number | null; card: string };

/** Dev tool: straightens an uploaded photo, reads it and shows the raw texts. */
export function OcrTester() {
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [picture, setPicture] = useState("");
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <input
        type="url"
        value={picture}
        onChange={(e) => setPicture(e.target.value)}
        aria-label="Vergleichsbild (URL)"
        placeholder="https://assets.tcgdex.net/…/low.webp"
      />
      <input
        type="file"
        accept="image/*"
        aria-label="Foto"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          setBusy(true);
          const start = performance.now();
          const card = await cardFromFile(file);
          const texts = await ocrCard(card);
          const ms = Math.round(performance.now() - start);
          const look = picture ? (await compareLooks(card, [picture]))[0] : undefined;
          setResult({ ...texts, ms, look, card: toJpegDataUrl(card, 500) });
          setBusy(false);
        }}
      />
      {busy && <p>OCR läuft …</p>}
      {result && (
        <>
          <pre data-testid="ocr-result" style={{ whiteSpace: "pre-wrap" }}>
            {JSON.stringify({ ...result, card: undefined }, null, 2)}
          </pre>
          <img src={result.card} alt="Geradegezogene Karte" width={250} />
        </>
      )}
    </div>
  );
}
