/** Member badge colors (Phase 2). Drawn pixel avatars follow in Phase 7. */
export const AVATARS = [
  { key: "red", label: "Rot", color: "var(--icon-red)" },
  { key: "blue", label: "Blau", color: "var(--icon-blue)" },
  { key: "green", label: "Grün", color: "var(--icon-green)" },
  { key: "gold", label: "Gold", color: "var(--icon-gold)" },
  { key: "purple", label: "Lila", color: "var(--icon-purple)" },
  { key: "orange", label: "Orange", color: "var(--icon-orange)" },
] as const;

export type AvatarKey = (typeof AVATARS)[number]["key"];

export function avatarColor(key: string | null | undefined): string {
  return AVATARS.find((a) => a.key === key)?.color ?? "var(--card-blue-light)";
}

export function isAvatarKey(key: string): key is AvatarKey {
  return AVATARS.some((a) => a.key === key);
}
