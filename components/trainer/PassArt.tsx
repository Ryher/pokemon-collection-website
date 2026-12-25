import type { CSSProperties } from "react";
import { FRAME_ART, PATTERN_ART, PATTERN_TONES, type FrameArt } from "@/lib/trainer/passArt";
import { flipX, flipY, toneMask, transpose, type PixelMap } from "@/lib/trainer/pixelCanvas";
import type { PassFrame, PassPattern, PassText } from "@/lib/trainer/profile";
import styles from "./trainer.module.css";

/** Size of one drawn pixel on the pass, in the list and in the samples of the editor. */
const SCALE = {
  pass: { motif: 3, scene: 2, frame: 2 },
  mini: { motif: 2, scene: 1.5, frame: 1.5 },
  sample: { motif: 1.5, scene: 1, frame: 1.5 },
};
export type ArtSize = keyof typeof SCALE;

interface MaskLayer {
  map: PixelMap;
  position: string;
  repeat: string;
}

/** Inks an area with a token color wherever one of the drawn maps has the tone. */
function inked(layers: MaskLayer[], tone: string, color: string, px: number): CSSProperties | null {
  const used = layers.filter((l) => l.map.some((row) => row.includes(tone)));
  if (!used.length) return null;
  return {
    background: color,
    maskImage: used.map((l) => toneMask(l.map, tone)).join(", "),
    maskSize: used.map((l) => `${l.map[0].length * px}px ${l.map.length * px}px`).join(", "),
    maskPosition: used.map((l) => l.position).join(", "),
    maskRepeat: used.map((l) => l.repeat).join(", "),
  };
}

const cache = new Map<string, CSSProperties[]>();
function cached(key: string, make: () => (CSSProperties | null)[]) {
  let known = cache.get(key);
  if (!known) cache.set(key, (known = make().filter((s) => s !== null)));
  return known;
}

function patternLayers(pattern: PassPattern, size: ArtSize) {
  return cached(`p-${pattern}-${size}`, () => {
    const { tile, bottom, top } = PATTERN_ART[pattern];
    const px = bottom ? SCALE[size].scene : SCALE[size].motif;
    // a sample is narrower than one landscape: cut it instead of squeezing it
    const repeat = size === "sample" ? "repeat no-repeat" : "round no-repeat";
    const strips: MaskLayer[] = [];
    if (top) strips.push({ map: top, position: "0 0", repeat });
    if (bottom) strips.push({ map: bottom, position: "0 100%", repeat });
    const tones = Object.entries(PATTERN_TONES);
    return [
      ...tones.map(([tone, color]) =>
        tile ? inked([{ map: tile, position: "0 0", repeat: "repeat" }], tone, color, px) : null,
      ),
      // the landscape hides the motif behind it: first the pass color, then the drawing
      ...tones.map(([tone, color]) => inked(strips, tone, color, px)),
    ];
  });
}

/** Four corners and, between them, the edges with a whole number of repeats. */
function frameLayers(frame: PassFrame, art: FrameArt, size: ArtSize) {
  return cached(`f-${frame}-${size}`, () => {
    const px = SCALE[size].frame;
    const { edge, corner } = art;
    const side = transpose(edge);
    const inset = `${corner.length * px}px`;
    const corners: MaskLayer[] = [
      { map: corner, position: "0 0", repeat: "no-repeat" },
      { map: flipX(corner), position: "100% 0", repeat: "no-repeat" },
      { map: flipY(corner), position: "0 100%", repeat: "no-repeat" },
      { map: flipY(flipX(corner)), position: "100% 100%", repeat: "no-repeat" },
    ];
    const rows: MaskLayer[] = [
      { map: edge, position: "0 0", repeat: "round no-repeat" },
      { map: flipY(edge), position: "0 100%", repeat: "round no-repeat" },
    ];
    const columns: MaskLayer[] = [
      { map: side, position: "0 0", repeat: "no-repeat round" },
      { map: flipX(side), position: "100% 0", repeat: "no-repeat round" },
    ];
    return Object.entries(art.tones).flatMap(([tone, color]) => {
      const horizontal = inked(rows, tone, color, px);
      const vertical = inked(columns, tone, color, px);
      return [
        inked(corners, tone, color, px),
        horizontal && { ...horizontal, left: inset, right: inset },
        vertical && { ...vertical, top: inset, bottom: inset },
      ];
    });
  });
}

/** Background and frame of a pass. Lies behind the content of its (positioned) parent. */
export function PassArt({
  pattern,
  frame,
  size = "pass",
}: {
  pattern?: PassPattern;
  frame?: PassFrame;
  size?: ArtSize;
}) {
  const art = frame && FRAME_ART[frame];
  const layers = [
    ...(pattern ? patternLayers(pattern, size) : []),
    ...(frame && art ? frameLayers(frame, art, size) : []),
  ];
  if (!layers.length) return null;
  return (
    <span className={styles.art} aria-hidden="true">
      {layers.map((style, i) => (
        <span key={i} style={style} />
      ))}
    </span>
  );
}

/** Room for frame and landscape and the text color, as CSS variables for the pass. */
export function passStyle(
  { pattern, frame, text }: { pattern: PassPattern; frame: PassFrame; text: PassText },
  size: ArtSize = "pass",
) {
  const { bottom } = PATTERN_ART[pattern];
  const art = FRAME_ART[frame];
  return {
    "--frame": `${art ? art.edge.length * SCALE[size].frame : 0}px`,
    // below the texts, so the landscape is not hidden behind them
    "--scene": `${bottom ? bottom.length * SCALE[size].scene * 0.85 : 0}px`,
    "--pass-text": `var(--pass-text-${text})`,
    // white stands on the light band of the original, colors need the darker one
    "--pass-band": text === "white" ? "var(--pass-light)" : "var(--pass-dark)",
  } as CSSProperties;
}
