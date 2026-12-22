import { NextResponse } from "next/server";
import { requireMemberApi } from "@/lib/auth/member";
import { countCaught } from "@/lib/collection/setProgress";
import { createAdminClient } from "@/lib/supabase/admin";
import { tricountHealthy } from "@/lib/tricount/service";

async function tcgOnline(): Promise<boolean> {
  try {
    const res = await fetch("https://api.tcgdex.net/v2/de/series/sv", {
      signal: AbortSignal.timeout(4000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * GET /api/status – service lamps and battery of the status bar (Spec 2.1):
 * TCG = TCGdex reachable, SYNC = database reachable, TRICOUNT = tricount reachable;
 * battery = progress of the set of the most recently changed card.
 */
export async function GET() {
  const ctx = await requireMemberApi();
  if (ctx instanceof NextResponse) return ctx;
  const [tcg, last, tricount] = await Promise.all([
    tcgOnline(),
    ctx.supabase
      .from("collection_items")
      .select("card:cards(lang, set_id, set_total)")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle<{ card: { lang: string; set_id: string; set_total: number | null } }>(),
    tricountHealthy(createAdminClient()),
  ]);
  let battery: number | null = null;
  const card = last.data?.card;
  if (card?.set_total) {
    const { data } = await ctx.supabase
      .from("collection_items")
      .select("card:cards(local_id)")
      .eq("card_lang", card.lang)
      .like("card_id", `${card.set_id}-%`)
      .returns<{ card: { local_id: string } }[]>();
    const { regular } = countCaught(
      (data ?? []).map((r) => r.card.local_id),
      card.set_total,
    );
    battery = Math.min(1, regular / card.set_total);
  }
  return NextResponse.json({
    lamps: {
      tcg: tcg ? "on" : "error",
      sync: last.error ? "error" : "on",
      tricount: tricount ? "on" : "error",
    },
    battery,
  });
}
