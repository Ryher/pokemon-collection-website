import { NextResponse } from "next/server";
import { z } from "zod";
import { readJson, serverError } from "@/lib/api";
import { requireMemberApi } from "@/lib/auth/member";
import { CARD_LANGS } from "@/lib/domain";
import { findHits, logScan } from "@/lib/scan/server";
import type { ScanHits } from "@/lib/scan/types";

const Lines = z.array(z.string().max(200)).max(20);
const Body = z.object({ lang: z.enum(CARD_LANGS).default("de"), names: Lines, numbers: Lines });

/** POST /api/scan/match – stage 1: cards that fit the texts read in the browser (free, Spec 4.2). */
export async function POST(request: Request) {
  const ctx = await requireMemberApi();
  if (ctx instanceof NextResponse) return ctx;
  const body = await readJson(request, Body);
  if (body instanceof NextResponse) return body;

  try {
    const hits = await findHits(ctx.supabase, body.lang, body);
    await logScan(ctx.supabase, "ocr");
    return NextResponse.json({ stage: "ocr", hits } satisfies ScanHits);
  } catch (error) {
    return serverError(error);
  }
}
