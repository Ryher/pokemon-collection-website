import { NextResponse } from "next/server";
import { z } from "zod";
import { readJson, serverError } from "@/lib/api";
import { requireMemberApi } from "@/lib/auth/member";
import { getCardCached, pricesFor } from "@/lib/cards/repository";
import { CARD_LANGS, CONDITIONS, SCAN_STAGES, VARIANTS } from "@/lib/domain";
import { recordHallOfFame } from "@/lib/showroom/hallOfFame";
import { checkBadges } from "@/lib/trainer/server";

const Body = z.object({
  items: z
    .array(
      z.object({
        cardLang: z.enum(CARD_LANGS),
        cardId: z.string().min(3).max(40),
        variant: z.enum(VARIANTS).default("normal"),
        quantity: z.number().int().min(1).max(99).default(1),
      }),
    )
    .min(1)
    .max(60),
  condition: z.enum(CONDITIONS).default("NM"),
  scanStage: z.enum(SCAN_STAGES).default("ocr"),
  expenseId: z.uuid().nullable().optional(),
  /** Price of the whole batch; split evenly per copy (Spec 2.5) */
  totalPriceEur: z.number().min(0).max(100_000).nullable().optional(),
});

/** POST /api/collection/batch – series scan: add everything in one transaction (Spec 2.2). */
export async function POST(request: Request) {
  const ctx = await requireMemberApi();
  if (ctx instanceof NextResponse) return ctx;
  const body = await readJson(request, Body);
  if (body instanceof NextResponse) return body;

  try {
    // Cache every card first (foreign key target).
    const unique = [...new Map(body.items.map((i) => [`${i.cardLang}:${i.cardId}`, i])).values()];
    const cards = await Promise.all(
      unique.map((i) => getCardCached(ctx.supabase, i.cardLang, i.cardId)),
    );
    const missing = unique.filter((_, idx) => !cards[idx]).map((i) => i.cardId);
    if (missing.length) {
      return NextResponse.json({ error: "Unbekannte Karten", missing }, { status: 404 });
    }

    const copies = body.items.reduce((n, i) => n + i.quantity, 0);
    const perCopy =
      body.totalPriceEur != null ? Math.round((body.totalPriceEur / copies) * 100) / 100 : null;

    const { data, error } = await ctx.supabase.rpc("add_collection_items", {
      items: body.items.map((i) => ({
        card_lang: i.cardLang,
        card_id: i.cardId,
        variant: i.variant,
        quantity: i.quantity,
        purchase_price_eur: perCopy,
      })),
      p_condition: body.condition,
      p_scan_stage: body.scanStage,
      p_expense_id: body.expenseId ?? null,
    });
    if (error) throw error;
    await recordHallOfFame(ctx.supabase);
    const badges = (await checkBadges(ctx.supabase, ctx.userId)).map(({ key, title }) => ({
      key,
      title,
    }));

    // Market value of everything added (summary "Gesamtwert des Packs")
    const byKey = new Map(unique.map((i, idx) => [`${i.cardLang}:${i.cardId}`, cards[idx]!]));
    const totalValueEur = body.items.reduce((sum, i) => {
      const prices = pricesFor(byKey.get(`${i.cardLang}:${i.cardId}`)!);
      const value = i.variant === "reverse" ? prices.reverse : prices.normal;
      return sum + (value ?? 0) * i.quantity;
    }, 0);
    return NextResponse.json(
      {
        added: copies,
        rows: (data ?? []).length,
        totalValueEur: Math.round(totalValueEur * 100) / 100,
        badges,
      },
      { status: 201 },
    );
  } catch (error) {
    return serverError(error);
  }
}
