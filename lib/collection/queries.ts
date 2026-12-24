import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadPhotoUrls } from "@/lib/cards/photos";
import { largeUrl, thumbUrl, type CardRow } from "@/lib/cards/repository";
import { printedNumber } from "@/lib/cards/types";
import type { Condition, Variant } from "@/lib/domain";
import { cardmarketValue, copyValue, printPrices, type PrintPrices } from "@/lib/tcgdex";
import { fetchAll } from "@/lib/supabase/fetchAll";
import type { CollectionItemRow } from "./service";

/** One collection entry with its card and who added it (view model for pages). */
export interface CollectionEntry {
  id: string;
  quantity: number;
  condition: Condition;
  variant: Variant;
  purchasePriceEur: number | null;
  notes: string | null;
  createdAt: string;
  addedBy: { id: string; name: string | null; avatar: string | null } | null;
  /** Value of ONE copy in its condition in EUR (null: no price) */
  valueEur: number | null;
  /** 30-day price change in percent (Phase 5; null until snapshots exist) */
  trendPct: number | null;
  card: {
    lang: string;
    id: string;
    name: string;
    setName: string;
    number: string;
    rarity: string | null;
    types: string[] | null;
    setId: string;
    localId: string;
    hp: number | null;
    thumbUrl: string | null;
    imageUrl: string | null;
    variants: CardRow["variants"];
  };
}

/** Single entry with all Cardmarket prices of the card, so the page can show and recalculate them. */
export interface CollectionEntryDetail extends CollectionEntry {
  prices: { standard: PrintPrices; reverse: PrintPrices };
}

const SELECT = `*,
  card:cards!collection_items_card_lang_card_id_cards_lang_id_fk(*),
  adder:members!collection_items_added_by_members_user_id_fk(display_name, avatar)`;

type Joined = CollectionItemRow & {
  card: CardRow;
  adder: { display_name: string | null; avatar: string | null } | null;
};

type PhotoLookup = Awaited<ReturnType<typeof loadPhotoUrls>>;

function toEntry(row: Joined, photo: PhotoLookup): CollectionEntry {
  const card = row.card;
  return {
    id: row.id,
    quantity: row.quantity,
    condition: row.condition,
    variant: row.variant,
    purchasePriceEur: row.purchase_price_eur === null ? null : Number(row.purchase_price_eur),
    notes: row.notes,
    createdAt: row.created_at,
    addedBy: row.adder
      ? { id: row.added_by, name: row.adder.display_name, avatar: row.adder.avatar }
      : null,
    valueEur: cardmarketValue(
      { pricing: { cardmarket: card.pricing } },
      row.variant,
      row.condition,
    ),
    trendPct: null,
    card: {
      lang: card.lang,
      id: card.id,
      name: card.name,
      setName: card.set_name,
      number: printedNumber(card.local_id, card.set_total),
      rarity: card.rarity,
      types: card.types,
      setId: card.set_id,
      localId: card.local_id,
      hp: card.hp,
      thumbUrl: thumbUrl(card.image_url) ?? photo(card.lang, card.id),
      imageUrl: largeUrl(card.image_url) ?? photo(card.lang, card.id),
      variants: card.variants,
    },
  };
}

/** Whole collection with 30-day trends, most valuable first (filters run in the browser). */
export async function listCollection(supabase: SupabaseClient): Promise<CollectionEntry[]> {
  const [rows, trends, photo] = await Promise.all([
    fetchAll<Joined>((from, to) =>
      supabase
        .from("collection_items")
        .select(SELECT)
        .order("id")
        .range(from, to)
        .returns<Joined[]>(),
    ),
    fetchAll<{ item_id: string; change_pct: string | null }>((from, to) =>
      supabase.rpc("price_trends", { days: 30 }).order("item_id").range(from, to),
    ),
    loadPhotoUrls(supabase),
  ]);
  const trendById = new Map(
    trends.map((t) => [t.item_id, t.change_pct === null ? null : Number(t.change_pct)]),
  );
  return rows
    .map((row) => ({ ...toEntry(row, photo), trendPct: trendById.get(row.id) ?? null }))
    .sort(
      (a, b) => (b.valueEur ?? -1) - (a.valueEur ?? -1) || a.card.name.localeCompare(b.card.name),
    );
}

/** Daily value of one copy in its condition for the price chart (oldest first). */
export async function priceHistory(
  supabase: SupabaseClient,
  entry: Pick<CollectionEntry, "variant" | "condition" | "card">,
  days = 180,
): Promise<{ date: string; value: number }[]> {
  const since = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
  const { data, error } = await supabase
    .from("price_snapshots")
    .select("date, trend, trend_holo, avg30, avg30_holo")
    .eq("card_lang", entry.card.lang)
    .eq("card_id", entry.card.id)
    .gte("date", since)
    .order("date");
  if (error) throw error;
  const reverse = entry.variant === "reverse";
  return (data ?? []).flatMap((r) => {
    const num = (v: unknown) => (v === null ? null : Number(v));
    const prices = reverse
      ? { avg30: num(r.avg30_holo), trend: num(r.trend_holo) }
      : { avg30: num(r.avg30), trend: num(r.trend) };
    const value = copyValue(prices, entry.condition);
    return value === null ? [] : [{ date: r.date as string, value }];
  });
}

export async function getCollectionEntry(
  supabase: SupabaseClient,
  id: string,
): Promise<CollectionEntryDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data, error } = await supabase
    .from("collection_items")
    .select(SELECT)
    .eq("id", id)
    .maybeSingle<Joined>();
  if (error) throw error;
  if (!data) return null;
  const photo = await loadPhotoUrls(supabase, { lang: data.card.lang, id: data.card.id });
  return {
    ...toEntry(data, photo),
    prices: {
      standard: printPrices(data.card.pricing, "normal"),
      reverse: printPrices(data.card.pricing, "reverse"),
    },
  };
}
