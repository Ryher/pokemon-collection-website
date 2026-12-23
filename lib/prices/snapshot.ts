import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchAll } from "@/lib/supabase/fetchAll";
import { getCard, type CardFull, type TcgdexLang } from "@/lib/tcgdex";

const CONCURRENCY = 8;

/** Today's date in Europe/Berlin (the snapshot day as the team sees it). */
export function snapshotDate(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" }).format(now);
}

export function snapshotRow(lang: string, card: CardFull, date: string) {
  const cm = card.pricing?.cardmarket ?? null;
  const n = (v: number | null | undefined) => (typeof v === "number" && v > 0 ? v : null);
  return {
    card_lang: lang,
    card_id: card.id,
    date,
    trend: n(cm?.trend),
    trend_holo: n(cm?.["trend-holo"]),
    avg30: n(cm?.avg30),
    avg30_holo: n(cm?.["avg30-holo"]),
    low: n(cm?.low),
  };
}

/**
 * Daily job (Spec 4.3): refreshes the card cache and writes one price snapshot per card in the
 * collection or on the wishlist. Runs with the SERVICE ROLE (cron only).
 */
export async function runPriceSnapshot(admin: SupabaseClient, date = snapshotDate()) {
  const [owned, wished] = await Promise.all([
    fetchAll<{ card_lang: string; card_id: string }>((from, to) =>
      admin.from("collection_items").select("card_lang, card_id").order("id").range(from, to),
    ),
    fetchAll<{ card_lang: string; card_id: string }>((from, to) =>
      admin.from("wishlist_items").select("card_lang, card_id").order("id").range(from, to),
    ),
  ]);
  const keys = [...new Set([...owned, ...wished].map((r) => `${r.card_lang}|${r.card_id}`))];

  let priced = 0;
  const failed: string[] = [];
  let next = 0;
  async function worker() {
    while (next < keys.length) {
      const key = keys[next++];
      const [lang, id] = key.split("|");
      try {
        const card = await getCard(lang as TcgdexLang, id);
        if (!card) {
          failed.push(id);
          continue;
        }
        const row = snapshotRow(lang, card, date);
        const [cacheRes, snapRes] = await Promise.all([
          admin
            .from("cards")
            .update({
              pricing: card.pricing?.cardmarket ?? null,
              pricing_updated_at: card.pricing?.cardmarket?.updated ?? null,
              // images can appear later at TCGdex; never drop one we already have
              ...(card.image && { image_url: card.image }),
              updated_at: new Date().toISOString(),
            })
            .eq("lang", lang)
            .eq("id", id),
          admin.from("price_snapshots").upsert(row, { onConflict: "card_lang,card_id,date" }),
        ]);
        if (cacheRes.error) throw cacheRes.error;
        if (snapRes.error) throw snapRes.error;
        if (row.trend !== null || row.trend_holo !== null || row.avg30 !== null) priced++;
      } catch (e) {
        console.error("price snapshot failed", id, e);
        failed.push(id);
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  return { date, cards: keys.length, priced, failed };
}
