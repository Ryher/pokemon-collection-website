import { ICON_PALETTE, ICON_SIZE, PIXEL_ICONS, toRuns, type PixelIconName } from "./pixelIcons";

interface PixelIconProps {
  name: PixelIconName;
  /** Rendered size in CSS px; use multiples of 16 for crisp pixels. */
  size?: number;
  className?: string;
}

/** Renders a 16×16 pixel icon as crisp SVG rects. Decorative: label the parent instead. */
export function PixelIcon({ name, size = 48, className }: PixelIconProps) {
  const runs = toRuns(PIXEL_ICONS[name]);
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox={`0 0 ${ICON_SIZE} ${ICON_SIZE}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {runs.map((r) => (
        <rect
          key={`${r.x}-${r.y}`}
          x={r.x}
          y={r.y}
          width={r.width}
          height={1}
          fill={ICON_PALETTE[r.color]}
        />
      ))}
    </svg>
  );
}
