import { NextResponse } from "next/server";
import { serverError } from "@/lib/api";
import { requireMemberApi } from "@/lib/auth/member";
import { listCollection } from "@/lib/collection/queries";

/** GET /api/export – JSON backup of the collection (Spec 2.7). Download, never stored. */
export async function GET() {
  const ctx = await requireMemberApi();
  if (ctx instanceof NextResponse) return ctx;
  try {
    const entries = await listCollection(ctx.supabase);
    const date = new Date().toISOString().slice(0, 10);
    const body = {
      exportedAt: new Date().toISOString(),
      count: entries.length,
      items: entries.map((e) => ({
        cardLang: e.card.lang,
        cardId: e.card.id,
        name: e.card.name,
        set: e.card.setName,
        number: e.card.number,
        quantity: e.quantity,
        variant: e.variant,
        condition: e.condition,
        purchasePriceEur: e.purchasePriceEur,
        valueEur: e.valueEur,
        notes: e.notes,
        addedBy: e.addedBy?.name ?? null,
        addedAt: e.createdAt,
      })),
    };
    return new NextResponse(JSON.stringify(body, null, 2), {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "content-disposition": `attachment; filename="pokescan-export-${date}.json"`,
        "cache-control": "no-store",
      },
    });
  } catch (error) {
    return serverError(error);
  }
}
