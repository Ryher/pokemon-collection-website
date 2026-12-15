import { NextResponse, type NextRequest } from "next/server";
import { jsonError, serverError } from "@/lib/api";
import { requireMemberApi } from "@/lib/auth/member";
import { searchCards } from "@/lib/cards/repository";
import { CARD_LANGS, type CardLang } from "@/lib/domain";

/** GET /api/cards/search?q=Glurak&lang=de – manual card search (Spec 2.2, stage 3). */
export async function GET(request: NextRequest) {
  const ctx = await requireMemberApi();
  if (ctx instanceof NextResponse) return ctx;

  const q = request.nextUrl.searchParams.get("q") ?? "";
  const lang = (request.nextUrl.searchParams.get("lang") ?? "de") as CardLang;
  if (!CARD_LANGS.includes(lang)) return jsonError(400, "Unbekannte Sprache");
  if (q.trim().length < 2) return NextResponse.json({ hits: [] });

  try {
    const hits = await searchCards(ctx.supabase, lang, q);
    return NextResponse.json({ hits });
  } catch (error) {
    return serverError(error);
  }
}
