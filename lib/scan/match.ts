import type { SetIndexEntry } from "../tcgdex/client";

/** Lowercase, no accents, letters and digits only (any script: Japanese names must survive). */
export function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ß/g, "ss")
    .replace(/[^\p{L}\p{N}]/gu, "");
}

export interface SetCandidate {
  setId: string;
  path: "code" | "total";
}

/**
 * Which sets can a typed number belong to (manual search)? In order of trust:
 *  1. printed set code known -> that set
 *  2. the printed total ("/091") -> every set with that official count
 */
export function candidateSets(
  info: { setCode?: string; number: string; total?: string },
  index: SetIndexEntry[],
): SetCandidate[] {
  const result: SetCandidate[] = [];
  if (info.setCode) {
    // a few codes are shared by two sets, and Japanese codes are mixed case ("SV2a")
    const code = info.setCode.toUpperCase();
    for (const s of index) {
      if (s.code?.toUpperCase() === code) result.push({ setId: s.id, path: "code" });
    }
  }
  const total = info.total && /^\d+$/.test(info.total) ? Number(info.total) : undefined;
  if (total) {
    for (const s of index) {
      if (s.official === total && !result.some((r) => r.setId === s.id)) {
        result.push({ setId: s.id, path: "total" });
      }
    }
  }
  return result;
}
