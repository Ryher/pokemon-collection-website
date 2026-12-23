import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchAll } from "@/lib/supabase/fetchAll";

/** The team's own photos, only for cards without any official image (Spec D11). */
export const photoUrl = (lang: string, id: string, updatedAt?: string) =>
  `/api/card-photos/${lang}/${encodeURIComponent(id)}${updatedAt ? `?v=${Date.parse(updatedAt)}` : ""}`;

const key = (lang: string, id: string) => `${lang}:${id}`;

/** Lookup (lang, id) → image URL. Photos are decoration: a problem here never breaks a page. */
export async function loadPhotoUrls(supabase: SupabaseClient, only?: { lang: string; id: string }) {
  const urls = new Map<string, string>();
  try {
    const rows = await fetchAll<{ card_lang: string; card_id: string; updated_at: string }>(
      (from, to) => {
        let query = supabase.from("card_photos").select("card_lang, card_id, updated_at");
        if (only) query = query.eq("card_lang", only.lang).eq("card_id", only.id);
        return query.order("card_lang").order("card_id").range(from, to);
      },
    );
    for (const r of rows)
      urls.set(key(r.card_lang, r.card_id), photoUrl(r.card_lang, r.card_id, r.updated_at));
  } catch (e) {
    console.error("own card photos not available", e);
  }
  return (lang: string, id: string) => urls.get(key(lang, id)) ?? null;
}
