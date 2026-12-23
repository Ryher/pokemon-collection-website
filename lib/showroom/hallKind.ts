/** Picture behind a card in the hall of fame: one per energy type (Spec 2.4). */
export const HALL_KINDS = [
  "grass",
  "fire",
  "water",
  "lightning",
  "psychic",
  "fighting",
  "darkness",
  "metal",
  "dragon",
  "fairy",
  "colorless",
] as const;

export type HallKind = (typeof HALL_KINDS)[number];

/** TCGdex names the types in German for German cards and in English for all others. */
const GERMAN: Record<string, HallKind> = {
  pflanze: "grass",
  feuer: "fire",
  wasser: "water",
  elektro: "lightning",
  psycho: "psychic",
  kampf: "fighting",
  unlicht: "darkness",
  metall: "metal",
  drache: "dragon",
  fee: "fairy",
  farblos: "colorless",
};

/** The first known type decides; trainer and energy cards have none and get the neutral picture. */
export function hallKind(types: readonly string[] | null | undefined): HallKind {
  for (const type of types ?? []) {
    const key = type.trim().toLowerCase();
    const kind = GERMAN[key] ?? HALL_KINDS.find((k) => k === key);
    if (kind) return kind;
  }
  return "colorless";
}
