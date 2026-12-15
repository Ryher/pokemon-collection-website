export type TcgdexLang = "de" | "en" | "ja";

export interface SetBrief {
  id: string;
  name: string;
  logo?: string;
  symbol?: string;
  cardCount: { total: number; official: number };
}

export interface CardBrief {
  id: string;
  localId: string;
  name: string;
  image?: string;
}

export interface SetFull extends SetBrief {
  releaseDate?: string;
  serie: { id: string; name: string };
  abbreviation?: { official?: string };
  cards: CardBrief[];
}

export interface CardmarketPricing {
  updated?: string;
  unit?: string;
  idProduct?: number;
  avg?: number | null;
  low?: number | null;
  trend?: number | null;
  avg1?: number | null;
  avg7?: number | null;
  avg30?: number | null;
  "avg-holo"?: number | null;
  "low-holo"?: number | null;
  "trend-holo"?: number | null;
  "avg1-holo"?: number | null;
  "avg7-holo"?: number | null;
  "avg30-holo"?: number | null;
}

export interface CardFull extends CardBrief {
  category: string;
  illustrator?: string;
  rarity?: string;
  hp?: number;
  types?: string[];
  regulationMark?: string;
  set: { id: string; name: string; cardCount: { total: number; official: number } };
  variants?: {
    normal?: boolean;
    reverse?: boolean;
    holo?: boolean;
    firstEdition?: boolean;
  };
  pricing?: {
    cardmarket?: CardmarketPricing | null;
    tcgplayer?: unknown;
  };
}

/** Variant of a physical copy; decides which price applies. */
export type CopyVariant = "normal" | "holo" | "reverse";
