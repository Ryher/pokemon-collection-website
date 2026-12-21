import { NextResponse } from "next/server";
import { z } from "zod";
import { readJson, serverError } from "@/lib/api";
import { requireMemberApi } from "@/lib/auth/member";
import { CARD_LANGS } from "@/lib/domain";
import { infoFromOcr, resolveScan } from "@/lib/scan/resolve";
import { finder, logScan, matchIndex, toScanResponse } from "@/lib/scan/server";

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
    const index = await matchIndex(ctx.supabase, body.lang);
    const codes = index.flatMap((s) => (s.code ? [s.code] : []));
    const info = infoFromOcr(body, codes);
    const result = await resolveScan(info, body.nameText, index, finder(body.lang));
    await logScan(ctx.supabase, "ocr");
    return NextResponse.json(toScanResponse(body.lang, "ocr", result));
  } catch (error) {
    return serverError(error);
  }
}
