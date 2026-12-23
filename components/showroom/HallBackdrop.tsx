import type { HallKind } from "@/lib/showroom/hallKind";
import styles from "./HallBackdrop.module.css";

type Tone = "a" | "b" | "c" | "d" | "e" | "f";

/** Dragon: jagged streaks from the lower left to the upper right (x/y in a 400×300 field). */
const STREAKS: { tone: Tone; points: string }[] = [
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
];

/**
 * One motif per type, drawn around 0/0 with a "radius" of about 1. `detail` lies on top of it;
 * "gap" shows the black stage.
 */
interface Motif {
  shape: string;
  detail?: { d: string; tone: Tone | "gap" };
}

const circle = (r: number) => `M${-r},0 a${r},${r} 0 1 0 ${2 * r},0 a${r},${r} 0 1 0 ${-2 * r},0 Z`;

const MOTIFS: Record<Exclude<HallKind, "dragon">, Motif> = {
  /** Bubbles */
  water: { shape: circle(1) },
  /** Lightning bolts */
  lightning: {
    shape: "M0.25,-1.5 L-0.75,0.12 L-0.12,0.12 L-0.5,1.5 L0.8,-0.38 L0.14,-0.38 L0.72,-1.5 Z",
  },
  /** Flames with a darker core */
  fire: {
    shape:
      "M0.1,-1.45 C0.25,-0.85 0.95,-0.45 0.95,0.3 C0.95,0.9 0.5,1.2 0,1.2 C-0.5,1.2 -0.95,0.9 -0.95,0.3 C-0.95,-0.15 -0.7,-0.4 -0.62,-0.85 C-0.4,-0.7 -0.28,-0.5 -0.24,-0.3 C0,-0.55 0.15,-0.95 0.1,-1.45 Z",
    detail: {
      d: "M0.05,-0.25 C0.15,0.05 0.48,0.25 0.48,0.62 C0.48,0.95 0.25,1.08 0,1.08 C-0.25,1.08 -0.48,0.95 -0.48,0.62 C-0.48,0.35 -0.1,0.2 0.05,-0.25 Z",
      tone: "f",
    },
  },
  /** Leaves with a midrib */
  grass: {
    shape:
      "M0,-1.35 C0.95,-0.7 0.95,0.45 0.06,1.1 L0.06,1.5 L-0.06,1.5 L-0.06,1.1 C-0.95,0.45 -0.95,-0.7 0,-1.35 Z",
    detail: {
      d: "M0,-0.95 L0.05,-0.42 L0.42,-0.68 L0.06,-0.2 L0.06,0.12 L0.5,-0.18 L0.06,0.36 L0.06,1.1 L-0.06,1.1 L-0.06,0.36 L-0.5,-0.18 L-0.06,0.12 L-0.06,-0.2 L-0.42,-0.68 L-0.05,-0.42 Z",
      tone: "gap",
    },
  },
  /** Hypnotic rings */
  psychic: {
    shape: circle(1),
    detail: { d: `${circle(0.78)} ${circle(0.56)} ${circle(0.3)}`, tone: "gap" },
  },
  /** Impact stars */
  fighting: {
    shape:
      "M0,-1.35 L0.24,-0.62 L0.82,-1.02 L0.62,-0.34 L1.3,-0.3 L0.72,0.1 L1.12,0.7 L0.42,0.56 L0.3,1.3 L-0.1,0.68 L-0.68,1.1 L-0.56,0.4 L-1.3,0.36 L-0.7,-0.04 L-1.12,-0.66 L-0.4,-0.52 Z",
    detail: {
      d: "M0.02,-0.5 L0.13,-0.17 L0.48,-0.12 L0.2,0.1 L0.26,0.46 L-0.04,0.24 L-0.36,0.4 L-0.24,0.05 L-0.5,-0.2 L-0.14,-0.2 Z",
      tone: "gap",
    },
  },
  /** Crescent moons */
  darkness: {
    shape: "M0.045,-0.999 A1,1 0 1 0 0.955,0.299 A0.8,0.8 0 1 1 0.045,-0.999 Z",
  },
  /** Hexagon nuts */
  metal: {
    shape: "M-1,0 L-0.5,-0.87 L0.5,-0.87 L1,0 L0.5,0.87 L-0.5,0.87 Z",
    detail: { d: circle(0.44), tone: "gap" },
  },
  /** Sparkles */
  fairy: {
    shape: "M0,-1.4 Q0.16,-0.16 1.15,0 Q0.16,0.16 0,1.4 Q-0.16,0.16 -1.15,0 Q-0.16,-0.16 0,-1.4 Z",
  },
  /** Gusts of wind */
  colorless: {
    shape:
      "M-1.7,0.55 C-0.9,-0.75 0.7,-0.95 1.7,-0.35 C0.7,-0.45 0,0 -0.35,0.4 C-0.75,0.2 -1.25,0.25 -1.7,0.55 Z",
  },
};

interface Place {
  x: number;
  y: number;
  r: number;
  tone: Tone;
  turn: number;
}

/** Where the motifs stand: radius, tone and a slight turn; a dark echo lies left behind each. */
const WIDE: Place[] = [
  { x: 74, y: 12, r: 62, tone: "d", turn: -14 },
  { x: 222, y: 56, r: 34, tone: "e", turn: 12 },
  { x: 20, y: 134, r: 32, tone: "e", turn: 18 },
  { x: 356, y: 122, r: 50, tone: "e", turn: -8 },
  { x: 232, y: 134, r: 17, tone: "e", turn: 22 },
  { x: 134, y: 182, r: 44, tone: "e", turn: 8 },
  { x: 324, y: 236, r: 62, tone: "d", turn: 14 },
  { x: 60, y: 300, r: 50, tone: "d", turn: -18 },
];

/** Phones (200×320 field): the card fills the middle, so the motifs stand along the edges. */
const TALL: Place[] = [
  { x: 170, y: 17, r: 26, tone: "d", turn: 12 },
  { x: 62, y: 52, r: 12, tone: "e", turn: -14 },
  { x: 14, y: 84, r: 22, tone: "e", turn: 14 },
  { x: 188, y: 112, r: 24, tone: "e", turn: -8 },
  { x: 16, y: 164, r: 28, tone: "d", turn: -12 },
  { x: 186, y: 196, r: 28, tone: "d", turn: 10 },
  { x: 12, y: 240, r: 20, tone: "e", turn: 16 },
  { x: 178, y: 268, r: 18, tone: "e", turn: -16 },
  { x: 70, y: 304, r: 30, tone: "d", turn: 8 },
];

function Motifs({ kind, places }: { kind: Exclude<HallKind, "dragon">; places: Place[] }) {
  const { shape, detail } = MOTIFS[kind];
  return places.map((p) => (
    <g key={`${p.x}-${p.y}`}>
      <g transform={`translate(${p.x - p.r * 0.9} ${p.y}) rotate(${p.turn}) scale(${p.r})`}>
        <path d={shape} className={`${styles.motif} ${styles.f}`} />
      </g>
      <g transform={`translate(${p.x} ${p.y}) rotate(${p.turn}) scale(${p.r})`}>
        <g className={styles.motif}>
          <path d={shape} className={styles[p.tone]} />
          {detail && <path d={detail.d} fillRule="evenodd" className={styles[detail.tone]} />}
        </g>
      </g>
    </g>
  ));
}

/** Blue shapes on black behind the hall of fame: the motif follows the type of the card. */
export function HallBackdrop({ kind }: { kind: HallKind }) {
  const common = { preserveAspectRatio: "xMidYMid slice", "aria-hidden": true } as const;
  return (
    <div className={`${styles.backdrop} ${styles[kind] ?? ""}`} data-kind={kind}>
      {kind === "dragon" ? (
        <svg viewBox="0 0 400 300" {...common}>
          <g className={styles.streaks}>
            {STREAKS.map((s) => (
              <polygon key={s.points} points={s.points} className={styles[s.tone]} />
            ))}
          </g>
        </svg>
      ) : (
        <>
          <svg viewBox="0 0 400 300" className={styles.wide} {...common}>
            <Motifs kind={kind} places={WIDE} />
          </svg>
          <svg viewBox="0 0 200 320" className={styles.tall} {...common}>
            <Motifs kind={kind} places={TALL} />
          </svg>
        </>
      )}
    </div>
  );
}
