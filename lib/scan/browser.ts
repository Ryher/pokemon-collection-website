"use client";

/**
 * Browser-side scan helpers: straighten the photographed card, read it with Tesseract OCR in web
 * workers and compare it with official pictures (Spec 4.2, stage 1). Nothing here leaves the
 * device except the recognized texts (and, for the AI fallback, a downscaled JPEG).
 */
import type { Worker as TesseractWorker } from "tesseract.js";
import type { CardTexts } from "./catalog";
import { fingerprint, similarity } from "./fingerprint";
import type { Raster } from "./geometry";
import { readCard, readCardAgain, straightenCard } from "./readCard";
import { cardFrame } from "./regions";

export function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

const context = (c: HTMLCanvasElement) => c.getContext("2d", { willReadFrequently: true })!;

const toRaster = (c: HTMLCanvasElement): Raster =>
  context(c).getImageData(0, 0, c.width, c.height) as Raster;

function toCanvas(r: Raster): HTMLCanvasElement {
  const c = makeCanvas(r.width, r.height);
  context(c).putImageData(new ImageData(new Uint8ClampedArray(r.data), r.width, r.height), 0, 0);
  return c;
}

/** Around the overlay: nobody hits the frame exactly, and the card edges must be visible. */
const MARGIN = 0.14;

/** Takes the current video frame and returns the straightened card. */
export function captureCardFromVideo(video: HTMLVideoElement): HTMLCanvasElement {
  const { videoWidth: vw, videoHeight: vh } = video;
  const f = cardFrame(vw, vh);
  const x = Math.max(0, Math.floor(f.x - f.w * MARGIN));
  const y = Math.max(0, Math.floor(f.y - f.h * MARGIN));
  const w = Math.min(vw, Math.ceil(f.x + f.w * (1 + MARGIN))) - x;
  const h = Math.min(vh, Math.ceil(f.y + f.h * (1 + MARGIN))) - y;
  const scale = Math.min(1, MAX_EDGE / Math.max(w, h));
  const c = makeCanvas(w * scale, h * scale);
  context(c).drawImage(video, x, y, w, h, 0, 0, c.width, c.height);
  const frame = {
    x: (f.x - x) * scale,
    y: (f.y - y) * scale,
    w: f.w * scale,
    h: f.h * scale,
  };
  return toCanvas(straightenCard(toRaster(c), frame));
}

/** Larger photos bring no extra detail for a card, but phones run out of memory. */
const MAX_EDGE = 2200;

/** Loads an uploaded photo and returns the straightened card. */
export async function cardFromFile(file: File): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const c = makeCanvas(bitmap.width * scale, bitmap.height * scale);
  const ctx = context(c);
  ctx.imageSmoothingQuality = "high";
  // transparent corners of a cut-out card must not turn black
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bitmap, 0, 0, c.width, c.height);
  bitmap.close();
  return toCanvas(straightenCard(toRaster(c)));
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
    const [info, name] = await Promise.all([createWorker("eng"), createWorker("deu")]);
    await info.setParameters({
      tessedit_pageseg_mode: PSM.SINGLE_LINE,
      tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/ ",
      user_defined_dpi: "300",
    });
    await name.setParameters({
      tessedit_pageseg_mode: PSM.SINGLE_LINE,
      user_defined_dpi: "300",
    });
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

const clean = (t: string) => t.replace(/\s+/g, " ").trim().slice(0, 200);

/**
 * Reads name and collector number of a straightened card. With the texts of a `first` reading it
 * looks again, more thoroughly.
 */
export async function ocrCard(card: HTMLCanvasElement, first?: CardTexts): Promise<CardTexts> {
  const { info, name } = await getWorkers();
  const read = (worker: TesseractWorker) => async (line: Raster) =>
    clean((await worker.recognize(toCanvas(line))).data.text);
  const engines = { name: read(name), number: read(info) };
  return first ? readCardAgain(toRaster(card), engines, first) : readCard(toRaster(card), engines);
}

// ---------- comparison with the official pictures ----------

/** Pictures loaded at the same time */
const PARALLEL = 16;
const LOAD_TIMEOUT_MS = 8000;

async function loadPicture(url: string): Promise<Raster | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(LOAD_TIMEOUT_MS) });
    if (!res.ok) return null;
    const bitmap = await createImageBitmap(await res.blob());
    const c = makeCanvas(bitmap.width, bitmap.height);
    context(c).drawImage(bitmap, 0, 0);
    bitmap.close();
    return toRaster(c);
  } catch {
    return null; // offline or a broken picture: this card is judged by its texts
  }
}

/** How much the card looks like each picture (null: no picture), same order as `urls`. */
export async function compareLooks(
  card: HTMLCanvasElement,
  urls: (string | null)[],
): Promise<(number | null)[]> {
  const own = fingerprint(toRaster(card));
  const looks = new Array<number | null>(urls.length).fill(null);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(PARALLEL, urls.length) }, async () => {
      while (next < urls.length) {
        const i = next++;
        const url = urls[i];
        const picture = url ? await loadPicture(url) : null;
        if (picture) looks[i] = similarity(own, fingerprint(picture));
      }
    }),
  );
  return looks;
}
