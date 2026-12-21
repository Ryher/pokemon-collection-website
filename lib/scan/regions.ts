/** Card regions as fractions of a cropped card image (tuned in the Phase 0 OCR spike). */
export interface Region {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const REGIONS = {
  /** bottom-left info line ("G PAF DE 110/091") without the illustrator line above */
  info: { x: 0.03, y: 0.931, w: 0.37, h: 0.038 },
  /** top line: stage badge + name */
  name: { x: 0.04, y: 0.035, w: 0.66, h: 0.06 },
} as const satisfies Record<string, Region>;

/** Width / height of a Pokémon card (63 × 88 mm). */
export const CARD_ASPECT = 63 / 88;

/**
 * Largest card-shaped rectangle centered in a w×h image, filling `fill` of the limiting side.
 * Used for the camera overlay and for cropping the captured frame.
 */
export function cardFrame(w: number, h: number, fill = 0.86) {
  let fh = h * fill;
  let fw = fh * CARD_ASPECT;
  if (fw > w * fill) {
    fw = w * fill;
    fh = fw / CARD_ASPECT;
  }
  return { x: (w - fw) / 2, y: (h - fh) / 2, w: fw, h: fh };
}
