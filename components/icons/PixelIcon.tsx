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
  color,
  height,
  className,
}: {
  rows: readonly string[];
  color: string;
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
          fill={r.color === "k" ? "var(--glyph-line)" : color}
        />
      ))}
    </svg>
  );
}

/** Menu icon (32×32 line drawing). `size` in CSS px; multiples of 32 are the crispest. */
export function PixelIcon({
  name,
  size = 64,
  className,
}: {
  name: PixelIconName;
  size?: number;
  className?: string;
}) {
  return (
    <PixelMap
      rows={PIXEL_ICONS[name]}
      color={ICON_COLORS[name]}
      height={size}
      className={className}
    />
  );
}

/** Symbol for the bars (cross, back arrow). */
export function PixelGlyph({ name, size = 24 }: { name: PixelGlyphName; size?: number }) {
  return <PixelMap rows={PIXEL_GLYPHS[name]} color={GLYPH_COLORS[name]} height={size} />;
}
