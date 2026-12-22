/** Team pass numbers, mood and badges (Spec 2.6). Pure functions, unit tested. */

export interface StatsEntry {
  quantity: number;
  valueEur: number | null;
  addedBy: { id: string; name: string | null; avatar?: string | null } | null;
  card: { name: string; rarity: string | null; setName: string; types?: string[] | null };
}

export interface TeamStats {
  uniqueCards: number;
  copies: number;
  totalValue: number;
  maxCardValue: number;
  completeSets: number;
  illustrationRares: number;
  maxScansPerDay: number;
}

export function computeTeamStats(
  entries: StatsEntry[],
  sets: { caught: number; official: number | null }[],
  maxScansPerDay: number,
): TeamStats {
  return {
    uniqueCards: entries.length,
    copies: entries.reduce((n, e) => n + e.quantity, 0),
    totalValue:
      Math.round(entries.reduce((s, e) => s + (e.valueEur ?? 0) * e.quantity, 0) * 100) / 100,
    maxCardValue: Math.max(0, ...entries.map((e) => e.valueEur ?? 0)),
    completeSets: sets.filter((s) => s.official && s.caught >= s.official).length,
    illustrationRares: entries.filter((e) => /illustration/i.test(e.card.rarity ?? "")).length,
    maxScansPerDay,
  };
}

/**
 * Most cards one person scanned on one day. A card that needed the AI is logged twice (OCR, then
 * vision), so the stages are counted separately and the larger number wins.
 */
export function busiestScanDay(logs: { userId: string; stage: string; day: string }[]): number {
  const counts = new Map<string, number>();
  for (const l of logs) {
    const key = `${l.userId}|${l.day}|${l.stage}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Math.max(0, ...counts.values());
}

export interface Badge {
  key: string;
  title: string;
  description: string;
  unlocked: (s: TeamStats) => boolean;
}

/** The badges of the team pass (Spec 2.6). Keys are stored in the achievements table. */
export const BADGES: Badge[] = [
  {
    key: "first-card",
    title: "Erster Fang",
    description: "Die erste Karte gefangen",
    unlocked: (s) => s.copies >= 1,
  },
  {
    key: "ten-cards",
    title: "Zehnerpack",
    description: "10 Karten in der Sammlung",
    unlocked: (s) => s.copies >= 10,
  },
  {
    key: "hundred-cards",
    title: "Hundertschaft",
    description: "100 Karten in der Sammlung",
    unlocked: (s) => s.copies >= 100,
  },
  {
    key: "card-20",
    title: "Glücksgriff",
    description: "Eine Karte über 20 €",
    unlocked: (s) => s.maxCardValue > 20,
  },
  {
    key: "card-100",
    title: "Schatzfund",
    description: "Eine Karte über 100 €",
    unlocked: (s) => s.maxCardValue > 100,
  },
  {
    key: "complete-set",
    title: "Set-Meister",
    description: "Ein Set komplett",
    unlocked: (s) => s.completeSets >= 1,
  },
  {
    key: "ten-illustrations",
    title: "Galerie",
    description: "10 Illustration Rares",
    unlocked: (s) => s.illustrationRares >= 10,
  },
  {
    key: "scan-marathon",
    title: "Scan-Marathon",
    description: "50 Scans an einem Tag",
    unlocked: (s) => s.maxScansPerDay >= 50,
  },
  {
    key: "value-500",
    title: "Schatzkammer",
    description: "Sammlung über 500 € wert",
    unlocked: (s) => s.totalValue > 500,
  },
];

export function unlockedBadges(stats: TeamStats): string[] {
  return BADGES.filter((b) => b.unlocked(stats)).map((b) => b.key);
}

/** Badges unlocked now that are not stored yet. */
export function newBadges(stats: TeamStats, stored: Iterable<string>): string[] {
  const have = new Set(stored);
  return unlockedBadges(stats).filter((k) => !have.has(k));
}

/** "Meine Stimmung ist …" from the 7-day value change. */
export function mood(changePct: number | null): {
  word: string;
  level: "happy" | "good" | "meh" | "sad";
} {
  if (changePct === null) return { word: "NEUGIERIG", level: "good" };
  if (changePct > 5) return { word: "HAPPY!", level: "happy" };
  if (changePct >= 0) return { word: "ZUFRIEDEN", level: "good" };
  if (changePct >= -5) return { word: "NACHDENKLICH", level: "meh" };
  return { word: "TRAURIG", level: "sad" };
}

/** Change in percent between the first and last value of a history. */
export function historyChange(history: { value: number }[]): number | null {
  if (history.length < 2 || history[0].value <= 0) return null;
  const first = history[0].value;
  const last = history[history.length - 1].value;
  return Math.round(((last - first) / first) * 1000) / 10;
}

/** Per member: cards added and the "best pull" (most valuable card added). */
export function memberStats(
  entries: StatsEntry[],
  members: { userId: string; name: string | null; avatar: string | null }[],
) {
  return members.map((m) => {
    const mine = entries.filter((e) => e.addedBy?.id === m.userId);
    const best = mine
      .filter((e) => e.valueEur !== null)
      .sort((a, b) => (b.valueEur ?? 0) - (a.valueEur ?? 0))[0];
    return {
      id: m.userId,
      name: m.name ?? "Ohne Namen",
      avatar: m.avatar,
      cards: mine.reduce((n, e) => n + e.quantity, 0),
      best: best ? { name: best.card.name, valueEur: best.valueEur! } : null,
    };
  });
}

/** Value per group (type, set or rarity), largest first, rest folded into "Andere". */
export function distribution(
  entries: StatsEntry[],
  key: (e: StatsEntry) => string[],
  max = 6,
): { label: string; valueEur: number; copies: number }[] {
  const groups = new Map<string, { valueEur: number; copies: number }>();
  for (const e of entries) {
    const labels = key(e);
    for (const label of labels.length ? labels : ["Unbekannt"]) {
      const g = groups.get(label) ?? { valueEur: 0, copies: 0 };
      g.valueEur += ((e.valueEur ?? 0) * e.quantity) / Math.max(1, labels.length);
      g.copies += e.quantity;
      groups.set(label, g);
    }
  }
  const sorted = [...groups.entries()]
    .map(([label, g]) => ({
      label,
      valueEur: Math.round(g.valueEur * 100) / 100,
      copies: g.copies,
    }))
    .sort((a, b) => b.valueEur - a.valueEur || b.copies - a.copies);
  if (sorted.length <= max) return sorted;
  const rest = sorted.slice(max - 1).reduce(
    (acc, g) => ({
      label: "Andere",
      valueEur: acc.valueEur + g.valueEur,
      copies: acc.copies + g.copies,
    }),
    { label: "Andere", valueEur: 0, copies: 0 },
  );
  return [
    ...sorted.slice(0, max - 1),
    { ...rest, valueEur: Math.round(rest.valueEur * 100) / 100 },
  ];
}
