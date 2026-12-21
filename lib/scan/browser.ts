"use client";

/**
 * Browser-side scan helpers: crop/prepare images with canvas and run Tesseract OCR
 * in a web worker (Spec 4.2, stage 1). Nothing here leaves the device except the
 * recognized texts (and, for the AI fallback, a downscaled JPEG).
 */
import type { Worker as TesseractWorker } from "tesseract.js";
import { cardFrame, REGIONS, type Region } from "./regions";

export function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/** Crops the card frame out of the current video frame. */
export function captureCardFromVideo(video: HTMLVideoElement): HTMLCanvasElement {
  const f = cardFrame(video.videoWidth, video.videoHeight);
  const c = makeCanvas(f.w, f.h);
  c.getContext("2d")!.drawImage(video, f.x, f.y, f.w, f.h, 0, 0, c.width, c.height);
  return c;
}

/** Loads an uploaded photo; assumes the card roughly fills the picture. */
export async function canvasFromFile(file: File): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file);
  const c = makeCanvas(bitmap.width, bitmap.height);
  c.getContext("2d")!.drawImage(bitmap, 0, 0);
  bitmap.close();
  return c;
}

/** Cuts a region, scales it ×3, converts to contrast-stretched grayscale, optionally inverted. */
export function regionCanvas(src: HTMLCanvasElement, r: Region, invert = false): HTMLCanvasElement {
  const sx = r.x * src.width;
  const sy = r.y * src.height;
  const sw = r.w * src.width;
  const sh = r.h * src.height;
  const c = makeCanvas(sw * 3, sh * 3);
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height);

  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  let min = 255;
  let max = 0;
  for (let i = 0; i < d.length; i += 4) {
    const g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    d[i] = g;
    if (g < min) min = g;
    if (g > max) max = g;
  }
  const range = Math.max(1, max - min);
  for (let i = 0; i < d.length; i += 4) {
    let v = ((d[i] - min) / range) * 255;
    if (invert) v = 255 - v;
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/** Downscaled JPEG data URL (long edge ≤ maxEdge) for the AI fallback or previews. */
export function toJpegDataUrl(src: HTMLCanvasElement, maxEdge = 1024, quality = 0.85): string {
  const scale = Math.min(1, maxEdge / Math.max(src.width, src.height));
  const c = makeCanvas(src.width * scale, src.height * scale);
  c.getContext("2d")!.drawImage(src, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", quality);
}

// ---------- OCR (lazy singleton workers; language data is fetched on first use) ----------

let workers: Promise<{ info: TesseractWorker; name: TesseractWorker }> | null = null;

function getWorkers() {
  workers ??= (async () => {
    const { createWorker, PSM } = await import("tesseract.js");
    const info = await createWorker("eng");
    await info.setParameters({
      tessedit_pageseg_mode: PSM.SINGLE_LINE,
      tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789/ ",
    });
    const name = await createWorker("deu");
    await name.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_LINE });
    return { info, name };
  })().catch((e) => {
    workers = null;
    throw e;
  });
  return workers;
}

/** Starts loading the OCR workers early (e.g. when the scanner opens). */
export function preloadOcr() {
  void getWorkers().catch(() => {});
}

export interface OcrResult {
  infoText: string;
  infoInvText: string;
  nameText: string;
}

const clean = (t: string) => t.replace(/\s+/g, " ").trim().slice(0, 300);

/** Two passes over the info line (normal + inverted for the white-on-black set code) + the name. */
export async function ocrCard(card: HTMLCanvasElement): Promise<OcrResult> {
  const { info, name } = await getWorkers();
  const [a, b, n] = [
    regionCanvas(card, REGIONS.info),
    regionCanvas(card, REGIONS.info, true),
    regionCanvas(card, REGIONS.name),
  ];
  // one worker handles one job at a time; the two info passes run one after the other
  const infoText = clean((await info.recognize(a)).data.text);
  const infoInvText = clean((await info.recognize(b)).data.text);
  const nameText = clean((await name.recognize(n)).data.text);
  return { infoText, infoInvText, nameText };
}
