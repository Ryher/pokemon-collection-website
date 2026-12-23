import {
  GLYPH_COLORS,
  ICON_COLORS,
  PIXEL_GLYPHS,
  PIXEL_ICONS,
  toRuns,
  type PixelGlyphName,
  type PixelIconName,
} from "./pixelIcons";

/** Crisp SVG rects from a pixel map. Decorative: label the parent instead. */
function PixelMap({
  rows,
  colors,
  height,
  className,
}: {
  rows: readonly string[];
  /** CSS color per character of the map */
  colors: Record<string, string>;
  height: number;
  className?: string;
}) {
  const w = rows[0].length;
  const h = rows.length;
  return (
    <svg
      className={className}
      width={(height * w) / h}
      height={height}
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {toRuns(rows).map((r) => (
        <rect
          key={`${r.x}-${r.y}`}
          x={r.x}
          y={r.y}
          width={r.width}
          height={1}
          fill={colors[r.color]}
        />
      ))}
    </svg>
  );
}

/** Menu icon (36×36 line drawing). `size` in CSS px; multiples of 36 are the crispest. */
export function PixelIcon({
  name,
  size = 72,
  className,
}: {
  name: PixelIconName;
  size?: number;
  className?: string;
}) {
  const color = ICON_COLORS[name];
  return (
    <PixelMap
      rows={PIXEL_ICONS[name]}
      colors={{
        x: color,
        o: `color-mix(in srgb, ${color} 50%, var(--icon-body))`,
        k: "var(--icon-body)",
      }}
      height={size}
      className={className}
    />
  );
}

/** Symbol for bars and buttons (cross, arrows, star …). */
export function PixelGlyph({ name, size = 24 }: { name: PixelGlyphName; size?: number }) {
  return (
    <PixelMap
      rows={PIXEL_GLYPHS[name]}
      colors={{ x: GLYPH_COLORS[name], k: "var(--glyph-line)" }}
      height={size}
    />
  );
}
