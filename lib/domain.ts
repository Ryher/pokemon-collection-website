/** Shared domain constants (no dependencies: safe for client and server code). */
export const CONDITIONS = ["NM", "EX", "GD", "LP", "PL"] as const;
export const VARIANTS = ["normal", "holo", "reverse"] as const;
export const CARD_LANGS = ["de", "en", "ja"] as const;
export const SCAN_STAGES = ["ocr", "vision", "manual"] as const;
export const SYNC_STATUSES = ["pending", "synced", "failed"] as const;

export type Condition = (typeof CONDITIONS)[number];
export type Variant = (typeof VARIANTS)[number];
export type CardLang = (typeof CARD_LANGS)[number];
export type ScanStage = (typeof SCAN_STAGES)[number];
