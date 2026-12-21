import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, readJson, serverError } from "@/lib/api";
import { requireMemberApi } from "@/lib/auth/member";
import { getCardCached } from "@/lib/cards/repository";
import { CARD_LANGS } from "@/lib/domain";

const Body = z.object({ cardLang: z.enum(CARD_LANGS), cardId: z.string().min(3).max(40) });

/** POST /api/wishlist – remember a card ("Gesehen", Spec 2.3). */
export async function POST(request: Request) {
  const ctx = await requireMemberApi();
  if (ctx instanceof NextResponse) return ctx;
  const body = await readJson(request, Body);
  if (body instanceof NextResponse) return body;
  try {
    if (!(await getCardCached(ctx.supabase, body.cardLang, body.cardId))) {
      return jsonError(404, "Karte nicht gefunden");
    }
    const { error } = await ctx.supabase
      .from("wishlist_items")
      .upsert(
        { card_lang: body.cardLang, card_id: body.cardId },
        { onConflict: "card_lang,card_id", ignoreDuplicates: true },
      );
    if (error) throw error;
    return NextResponse.json({ wishlisted: true }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}

/** DELETE /api/wishlist – forget a card. */
export async function DELETE(request: Request) {
  const ctx = await requireMemberApi();
  if (ctx instanceof NextResponse) return ctx;
  const body = await readJson(request, Body);
  if (body instanceof NextResponse) return body;
  try {
    const { error } = await ctx.supabase
      .from("wishlist_items")
      .delete()
      .eq("card_lang", body.cardLang)
      .eq("card_id", body.cardId);
    if (error) throw error;
    return NextResponse.json({ wishlisted: false });
  } catch (error) {
    return serverError(error);
  }
}
