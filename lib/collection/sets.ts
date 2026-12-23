import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadPhotoUrls } from "@/lib/cards/photos";
import { thumbUrl } from "@/lib/cards/repository";
import type { CardLang } from "@/lib/domain";
import { fetchAll } from "@/lib/supabase/fetchAll";
import { getSet, withEnglishImages } from "@/lib/tcgdex";
import { groupSetProgress, setCardStates, type OwnedRow } from "./setProgress";

interface CardRef {
  card: {
    lang: string;
    id: string;
    set_id: string;
    set_name: string;
    set_total: number | null;
    local_id: string;
  };
}

const CARD_COLS = "card:cards(lang, id, set_id, set_name, set_total, local_id)";

/** Progress of every set that has caught or wished cards. */
export async function listSetProgress(supabase: SupabaseClient) {
  const load = (table: "collection_items" | "wishlist_items") =>
    fetchAll<CardRef>((from, to) =>
      supabase.from(table).select(CARD_COLS).order("id").range(from, to).returns<CardRef[]>(),
    );
  const [owned, wished] = await Promise.all([load("collection_items"), load("wishlist_items")]);
  const toRow =
    (kind: OwnedRow["kind"]) =>
    (r: CardRef): OwnedRow => ({
      lang: r.card.lang,
      setId: r.card.set_id,
      setName: r.card.set_name,
      setTotal: r.card.set_total,
      localId: r.card.local_id,
      kind,
    });
  return groupSetProgress([...owned.map(toRow("caught")), ...wished.map(toRow("seen"))]);
}

/** All cards of one set with caught/seen/missing state (gap view). */
export async function getSetDetail(supabase: SupabaseClient, lang: CardLang, setId: string) {
  const set = await getSet(lang, setId);
  if (!set) return null;
  const [owned, wished] = await Promise.all([
    supabase
      .from("collection_items")
      .select("card_id")
      .eq("card_lang", lang)
      .like("card_id", `${setId}-%`),
    supabase
      .from("wishlist_items")
      .select("card_id")
      .eq("card_lang", lang)
      .like("card_id", `${setId}-%`),
  ]);
  if (owned.error) throw owned.error;
  if (wished.error) throw wished.error;
  const [cards, photo] = await Promise.all([
    withEnglishImages(lang, set.cards),
    loadPhotoUrls(supabase),
  ]);
  const result = setCardStates(
    cards.map((c) => ({
      id: c.id,
      localId: c.localId,
      name: c.name,
      image: thumbUrl(c.image) ?? photo(lang, c.id) ?? undefined,
    })),
    new Set((owned.data ?? []).map((r) => r.card_id as string)),
    new Set((wished.data ?? []).map((r) => r.card_id as string)),
    set.cardCount.official,
  );
  return { lang, id: set.id, name: set.name, official: set.cardCount.official, ...result };
}
