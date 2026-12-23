import { toRuns } from "./pixelIcons";
import { AVATAR_BASE, AVATAR_COLORS, AVATAR_MAP, AVATAR_SIZE } from "./avatars";

/** Trainer head in the member's color (20×20 pixel art, crisp SVG). */
export function PixelAvatar({
  color,
  size = 48,
}: {
  color: string | null | undefined;
  size?: number;
}) {
  const palette: Record<string, string> = {
    ...AVATAR_BASE,
    ...(AVATAR_COLORS[color ?? ""] ?? AVATAR_COLORS.blue),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${AVATAR_SIZE} ${AVATAR_SIZE}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {toRuns(AVATAR_MAP).map((r) => (
        <rect
          key={`${r.x}-${r.y}`}
          x={r.x}
          y={r.y}
          width={r.width}
          height={1}
          fill={palette[r.color]}
        />
      ))}
    </svg>
  );
}
