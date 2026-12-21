import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, readJson, serverError } from "@/lib/api";
import { requireMemberApi } from "@/lib/auth/member";
import { CARD_LANGS, type CardLang } from "@/lib/domain";
import { resolveScan } from "@/lib/scan/resolve";
import {
  finder,
  logScan,
  matchIndex,
  toScanResponse,
  VISION_DAILY_LIMIT,
  visionScansToday,
} from "@/lib/scan/server";
import { readCardWithVision } from "@/lib/scan/vision";

const MAX_IMAGE_BYTES = 1_500_000;

const Body = z.object({
  lang: z.enum(CARD_LANGS).default("de"),
  /** data:image/jpeg;base64,… (client resizes to ≤ 1024 px) */
  image: z.string().regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/),
});

/** POST /api/scan/vision – stage 2: Claude Vision fallback, rate limited (Spec 4.2 / 4.7). */
export async function POST(request: Request) {
  const ctx = await requireMemberApi();
  if (ctx instanceof NextResponse) return ctx;
  if (!process.env.ANTHROPIC_API_KEY) return jsonError(503, "KI-Erkennung ist nicht eingerichtet");
  const body = await readJson(request, Body);
  if (body instanceof NextResponse) return body;

  const [, mediaType, base64] = /^data:(image\/\w+);base64,(.*)$/.exec(body.image) ?? [];
  const data = Buffer.from(base64, "base64");
  if (data.length > MAX_IMAGE_BYTES) return jsonError(413, "Bild zu groß");

  try {
    if ((await visionScansToday(ctx.supabase, ctx.userId)) >= VISION_DAILY_LIMIT) {
      return jsonError(429, `Tageslimit von ${VISION_DAILY_LIMIT} KI-Scans erreicht`);
    }
    await logScan(ctx.supabase, "vision");
    const { card } = await readCardWithVision({
      data,
      mediaType: mediaType as "image/jpeg" | "image/png" | "image/webp",
    });
    // The image is not stored anywhere (Spec 4.7).
    const lang: CardLang =
      card && card.language !== "other" ? (card.language as CardLang) : body.lang;
    if (!card)
      return NextResponse.json(
        toScanResponse(lang, "vision", { verdict: "none", info: null, candidates: [] }),
      );

    const info = {
      setCode: card.setCode ?? undefined,
      number: card.number,
      total: card.total ?? undefined,
    };
    const index = await matchIndex(ctx.supabase, lang);
    const result = await resolveScan(info, card.name, index, finder(lang));
    return NextResponse.json(toScanResponse(lang, "vision", result));
  } catch (error) {
    return serverError(error);
  }
}
