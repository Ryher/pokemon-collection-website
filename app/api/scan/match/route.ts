import { NextResponse } from "next/server";
import { z } from "zod";
import { readJson, serverError } from "@/lib/api";
import { requireMemberApi } from "@/lib/auth/member";
import { CARD_LANGS, type CardLang } from "@/lib/domain";
import { infoFromOcr, resolveScan } from "@/lib/scan/resolve";
import { finder, logScan, matchIndex, toScanResponse } from "@/lib/scan/server";

const PRINTED_LANG: Record<string, CardLang | undefined> = { DE: "de", EN: "en" };

const Body = z.object({
  lang: z.enum(CARD_LANGS).default("de"),
  infoText: z.string().max(300),
  infoInvText: z.string().max(300),
  nameText: z.string().max(300),
});

/** POST /api/scan/match – stage 1: match the browser's OCR texts (free, Spec 4.2). */
export async function POST(request: Request) {
  const ctx = await requireMemberApi();
  if (ctx instanceof NextResponse) return ctx;
  const body = await readJson(request, Body);
  if (body instanceof NextResponse) return body;

  try {
    let lang = body.lang;
    let index = await matchIndex(ctx.supabase, lang);
    const codes = index.flatMap((s) => (s.code ? [s.code] : []));
    const info = infoFromOcr(body, codes);
    // "PAF EN 110/091" scanned with the setting "Deutsch": the card itself knows better
    const printed = info?.setCode ? PRINTED_LANG[info.lang ?? ""] : undefined;
    if (printed && printed !== lang) {
      lang = printed;
      index = await matchIndex(ctx.supabase, lang);
    }
    const result = await resolveScan(info, body.nameText, index, finder(lang));
    await logScan(ctx.supabase, "ocr");
    return NextResponse.json(toScanResponse(lang, "ocr", result));
  } catch (error) {
    return serverError(error);
  }
}
