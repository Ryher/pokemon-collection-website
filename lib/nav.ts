import type { PixelIconName } from "@/components/icons/pixelIcons";

export interface MenuItem {
  key: PixelIconName;
  label: string;
  href: string;
  /** Plan phase that builds this area (for placeholder screens). */
  phase: number;
  /** One line for the placeholder text box. */
  intro: string;
}

/** sessionStorage note of the Pokédex tile: play the opening animation once. */
export const DEX_INTRO_KEY = "pokescan:dex-intro";

/** Main menu, 2×3 in reading order (Spec 2.1). */
export const MENU: readonly MenuItem[] = [
  {
    key: "scanner",
    label: "Scanner",
    href: "/scanner",
    phase: 3,
    intro: "Hier scannst du bald deine Karten mit der Kamera.",
  },
  {
    key: "pokedex",
    label: "Pokédex",
    href: "/pokedex",
    phase: 4,
    intro: "Hier wird eure gemeinsame Sammlung erscheinen.",
  },
  {
    key: "showroom",
    label: "Showroom",
    href: "/showroom",
    phase: 6,
    intro: "Die Ruhmeshalle eurer zehn wertvollsten Karten wird gerade gebaut.",
  },
  {
    key: "trainer",
    label: "Trainer",
    href: "/trainer",
    phase: 7,
    intro: "Euer Team-Pass mit Orden und Statistik kommt bald.",
  },
  {
    key: "kasse",
    label: "Kasse",
    href: "/kasse",
    phase: 8,
    intro: "Hier verbindet ihr bald euren Tricount.",
  },
  {
    key: "optionen",
    label: "Optionen",
    href: "/optionen",
    phase: 9,
    intro: "Einstellungen folgen in einer späteren Phase.",
  },
];

export function menuItem(key: PixelIconName): MenuItem {
  const item = MENU.find((m) => m.key === key);
  if (!item) throw new Error(`Unknown menu item ${key}`);
  return item;
}
