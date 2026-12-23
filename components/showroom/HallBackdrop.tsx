import styles from "./HallBackdrop.module.css";

/** Jagged streaks from the lower left to the upper right (own drawing, x/y in a 400×300 field). */
const STREAKS = [
  {
    tone: "c",
    points:
      "-20,250 40,190 34,184 96,120 90,112 150,40 142,34 178,-20 214,-20 176,52 184,58 122,132 130,138 70,204 78,210 -20,300",
  },
  {
    tone: "a",
    points:
      "10,280 78,214 72,206 136,140 130,130 186,58 178,50 216,-20 262,-20 222,58 232,64 176,140 186,144 128,206 150,206 60,276 -20,330",
  },
  {
    tone: "c",
    points:
      "96,296 160,226 152,218 226,140 216,130 280,54 270,48 312,-20 340,-20 296,66 306,70 246,152 258,154 186,232 196,238 116,310",
  },
  {
    tone: "b",
    points:
      "128,300 196,232 188,224 262,150 250,142 314,64 304,56 346,-20 410,-20 372,54 384,58 330,120 348,118 262,204 280,204 184,284 110,330",
  },
] as const;

/** Echoing discs: a dark one behind each bright one. */
const DISCS = [
  { x: 74, y: 12, r: 62, tone: "d" },
  { x: 222, y: 56, r: 34, tone: "e" },
  { x: 20, y: 134, r: 32, tone: "e" },
  { x: 356, y: 122, r: 50, tone: "e" },
  { x: 232, y: 134, r: 17, tone: "e" },
  { x: 134, y: 182, r: 44, tone: "e" },
  { x: 324, y: 236, r: 62, tone: "d" },
  { x: 60, y: 300, r: 50, tone: "d" },
] as const;

/** Blue shapes on black behind the hall of fame; the two pictures take turns. */
export function HallBackdrop({ kind }: { kind: "streaks" | "discs" }) {
  return (
    <svg
      key={kind}
      className={`${styles.backdrop} ${styles[kind]}`}
      viewBox="0 0 400 300"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {kind === "streaks"
        ? STREAKS.map((s) => (
            <polygon key={s.points} points={s.points} className={styles[s.tone]} />
          ))
        : DISCS.map((d) => (
            <g key={`${d.x}-${d.y}`}>
              <circle cx={d.x - d.r * 0.9} cy={d.y} r={d.r} className={styles.f} />
              <circle cx={d.x} cy={d.y} r={d.r} className={styles[d.tone]} />
            </g>
          ))}
    </svg>
  );
}
