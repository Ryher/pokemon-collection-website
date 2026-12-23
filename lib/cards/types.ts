import type { CardLang, Variant } from "@/lib/domain";

/** Response shape of GET /api/cards/[lang]/[id] (client-safe). */
export interface CardDetails {
  lang: CardLang;
  id: string;
  name: string;
  localId: string;
  setId: string;
  setName: string;
  setTotal: number | null;
  rarity: string | null;
  category: string | null;
  types: string[] | null;
  hp: number | null;
  /** Official image (German, else English) */
  imageUrl: string | null;
  /** The team's own stored photo, only when there is no official image */
  photoUrl: string | null;
  variants: Variant[];
  prices: {
    normal: number | null;
    holo: number | null;
    reverse: number | null;
    avg30: number | null;
    low: number | null;
    reverseAvg30: number | null;
    reverseLow: number | null;
    updated: string | null;
  };
  /** Copies already in the collection (all variants) */
  owned: number;
  /** On the wishlist ("Gesehen") */
  wishlisted: boolean;
}

/** One hit of GET /api/cards/search */
export interface CardHit {
  lang: CardLang;
  id: string;
  name: string;
  localId: string;
  setId: string;
  setName: string;
  setTotal: number | null;
  releaseDate: string | null;
  imageUrl: string | null;
}

/** "110/091" or just "110" when the total is unknown */
export function printedNumber(localId: string, setTotal: number | null): string {
  return setTotal ? `${localId}/${String(setTotal).padStart(3, "0")}` : localId;
}
