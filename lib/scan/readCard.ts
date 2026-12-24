import type { CardTexts } from "./catalog";
import { detectCard } from "./detectCard";
import { warpQuad, type Quad, type Raster } from "./geometry";
import { CARD_ASPECT, type Region } from "./regions";
import {
  hasNumber,
  NAME_LINES,
  NAME_LINES_MORE,
  NUMBER_LINES_LEFT,
  NUMBER_LINES_MORE,
  NUMBER_LINES_RIGHT,
  textLine,
} from "./textLines";

/** Size of the straightened card everything else works on. */
export const CARD_WIDTH = 1000;
export const CARD_HEIGHT = Math.round(CARD_WIDTH / CARD_ASPECT);

const rectangle = (x: number, y: number, w: number, h: number): Quad => [
  { x, y },
  { x: x + w, y },
  { x: x + w, y: y + h },
  { x, y: y + h },
];

function area(q: Quad): number {
  let sum = 0;
  q.forEach((p, i) => {
    const n = q[(i + 1) % 4];
    sum += p.x * n.y - n.x * p.y;
  });
  return Math.abs(sum) / 2;
}

/**
 * Finds the card in the photo and turns it into a flat, upright picture of the card alone.
 * `frame` is the camera overlay; without it (uploaded picture) the card may be anywhere, or the
 * picture already is just the card.
 */
export function straightenCard(
  photo: Raster,
  frame?: { x: number; y: number; w: number; h: number },
): Raster {
  const found = detectCard(photo, frame);
  let quad = found;
  if (!frame) {
    const { width, height } = photo;
    const cardShaped = Math.abs(width / height / CARD_ASPECT - 1) < 0.045;
    // a finished crop: the "edges" found inside are the printed frame
    if (cardShaped && (!found || area(found) > 0.7 * width * height))
      quad = rectangle(0, 0, width, height);
    else if (!found) {
      const w = Math.min(width, height * CARD_ASPECT);
      const h = w / CARD_ASPECT;
      quad = rectangle((width - w) / 2, (height - h) / 2, w, h);
    }
  }
  return warpQuad(
    photo,
    quad ?? rectangle(frame!.x, frame!.y, frame!.w, frame!.h),
    CARD_WIDTH,
    CARD_HEIGHT,
  );
}

export type ReadLine = (line: Raster) => Promise<string>;

export interface OcrEngines {
  name: ReadLine;
  number: ReadLine;
}

async function readLines(card: Raster, read: ReadLine, kind: "name" | "number", regions: Region[]) {
  const texts: string[] = [];
  for (const r of regions) texts.push((await read(textLine(card, r, kind))).trim());
  return texts.filter(Boolean);
}

/** Reads name and collector number (the two OCR engines run at the same time). */
export async function readCard(card: Raster, ocr: OcrEngines): Promise<CardTexts> {
  const readNumbers = async () => {
    const left = await readLines(card, ocr.number, "number", NUMBER_LINES_LEFT);
    if (left.some(hasNumber)) return left;
    return [...left, ...(await readLines(card, ocr.number, "number", NUMBER_LINES_RIGHT))];
  };
  const [names, numbers] = await Promise.all([
    readLines(card, ocr.name, "name", NAME_LINES),
    readNumbers(),
  ]);
  return { names, numbers };
}

/** Second, more thorough reading. Takes about as long as the first; includes its texts. */
export async function readCardAgain(
  card: Raster,
  ocr: OcrEngines,
  first: CardTexts,
): Promise<CardTexts> {
  const [names, numbers] = await Promise.all([
    readLines(card, ocr.name, "name", NAME_LINES_MORE),
    readLines(card, ocr.number, "number", NUMBER_LINES_MORE),
  ]);
  return { names: [...first.names, ...names], numbers: [...first.numbers, ...numbers] };
}
