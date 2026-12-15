import { NextResponse, type NextRequest } from "next/server";
import { jsonError, serverError } from "@/lib/api";
import { requireMemberApi } from "@/lib/auth/member";
import { getCardCached, largeUrl, pricesFor } from "@/lib/cards/repository";
import { variantOptions } from "@/lib/collection/schema";
import { CARD_LANGS, type CardLang } from "@/lib/domain";

/** GET /api/cards/de/sv04.5-110 – card details + prices for the confirm dialog. */
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/cards/[lang]/[id]">) {
  const member = await requireMemberApi();
  if (member instanceof NextResponse) return member;

  const { lang, id } = await ctx.params;
  if (!CARD_LANGS.includes(lang as CardLang)) return jsonError(400, "Unbekannte Sprache");

  try {
    const card = await getCardCached(member.supabase, lang as CardLang, decodeURIComponent(id));
    if (!card) return jsonError(404, "Karte nicht gefunden");
    return NextResponse.json({
      card: {
        lang: card.lang,
        id: card.id,
        name: card.name,
        localId: card.local_id,
        setId: card.set_id,
        setName: card.set_name,
        setTotal: card.set_total,
        rarity: card.rarity,
        category: card.category,
        types: card.types,
        hp: card.hp,
        imageUrl: largeUrl(card.image_url),
        variants: variantOptions(card.variants),
        prices: pricesFor(card),
      },
    });
  } catch (error) {
    return serverError(error);
  }
}
