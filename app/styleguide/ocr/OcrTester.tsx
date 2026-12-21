"use client";

import { useState } from "react";
import { canvasFromFile, ocrCard, type OcrResult } from "@/lib/scan/browser";
import { parseInfoLine } from "@/lib/scan/parseInfoLine";

/** Dev tool: runs the browser OCR on an uploaded photo and shows the raw texts. */
export function OcrTester() {
  const [result, setResult] = useState<(OcrResult & { ms: number }) | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <input
        type="file"
        accept="image/*"
        aria-label="Foto"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          setBusy(true);
          const start = performance.now();
          const texts = await ocrCard(await canvasFromFile(file));
          setResult({ ...texts, ms: Math.round(performance.now() - start) });
          setBusy(false);
        }}
      />
      {busy && <p>OCR läuft …</p>}
      {result && (
        <pre data-testid="ocr-result" style={{ whiteSpace: "pre-wrap" }}>
          {JSON.stringify({ ...result, parsed: parseInfoLine(result.infoText) }, null, 2)}
        </pre>
      )}
    </div>
  );
}
