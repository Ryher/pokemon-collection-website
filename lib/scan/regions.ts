/** Part of a card as fractions of its width and height. */
export interface Region {
  x: number;
  y: number;
  w: number;
  h: number;
}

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
