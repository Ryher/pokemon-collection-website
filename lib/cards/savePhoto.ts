import { api } from "@/lib/apiClient";
import type { CardLang } from "@/lib/domain";

/**
 * Stores the photo just taken as picture of a card without official image. The server refuses it
 * when an image exists. Returns false on failure: the card itself can still be added.
 */
export async function saveCardPhoto(lang: CardLang, id: string, image: string): Promise<boolean> {
  const res = await api(`/api/card-photos/${lang}/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: { image },
  });
  return res.ok;
}
