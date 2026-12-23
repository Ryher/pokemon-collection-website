import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { jsonError, readJson, serverError } from "@/lib/api";
import { requireMemberApi } from "@/lib/auth/member";
import { getCardCached, largeUrl } from "@/lib/cards/repository";
import { CARD_LANGS, type CardLang } from "@/lib/domain";

type Ctx = RouteContext<"/api/card-photos/[lang]/[id]">;

const MAX_PHOTO_BYTES = 300_000;
const Body = z.object({
  image: z
    .string()
    .max(420_000)
    .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/),
});

async function params(ctx: Ctx) {
  const { lang, id } = await ctx.params;
  return CARD_LANGS.includes(lang as CardLang)
    ? { lang: lang as CardLang, id: decodeURIComponent(id) }
    : null;
}

/** GET – the team's own photo of a card (members only). */
export async function GET(_request: NextRequest, ctx: Ctx) {
  const member = await requireMemberApi();
  if (member instanceof NextResponse) return member;
  const card = await params(ctx);
  if (!card) return jsonError(400, "Unbekannte Sprache");
  try {
    const { data, error } = await member.supabase
      .from("card_photos")
      .select("image")
      .eq("card_lang", card.lang)
      .eq("card_id", card.id)
      .maybeSingle<{ image: string }>();
    if (error) throw error;
    if (data) {
      return new NextResponse(new Uint8Array(Buffer.from(data.image, "base64")), {
        headers: {
          "content-type": "image/jpeg",
          "cache-control": "private, max-age=604800",
        },
      });
    }
    // an old hall-of-fame entry may still point here after an official image appeared
    const official = largeUrl(
      (await getCardCached(member.supabase, card.lang, card.id))?.image_url ?? null,
    );
    return official ? NextResponse.redirect(official) : jsonError(404, "Kein Foto vorhanden");
  } catch (error) {
    return serverError(error);
  }
}

/** PUT – keep a photo, but only for a card without official image (also enforced by RLS). */
export async function PUT(request: NextRequest, ctx: Ctx) {
  const member = await requireMemberApi();
  if (member instanceof NextResponse) return member;
  const card = await params(ctx);
  if (!card) return jsonError(400, "Unbekannte Sprache");
  const body = await readJson(request, Body);
  if (body instanceof NextResponse) return body;
  const image = body.image.slice(body.image.indexOf(",") + 1);
  const bytes = Buffer.from(image, "base64");
  if (bytes.length > MAX_PHOTO_BYTES) return jsonError(413, "Bild zu groß");
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return jsonError(400, "Kein JPEG-Bild");
  try {
    const row = await getCardCached(member.supabase, card.lang, card.id);
    if (!row) return jsonError(404, "Karte nicht gefunden");
    if (row.image_url) return NextResponse.json({ saved: false });
    const { error } = await member.supabase
      .from("card_photos")
      .upsert({ card_lang: row.lang, card_id: row.id, image, added_by: member.userId });
    if (error) throw error;
    return NextResponse.json({ saved: true }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}
