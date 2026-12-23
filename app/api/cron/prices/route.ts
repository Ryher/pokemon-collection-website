import { NextResponse, type NextRequest } from "next/server";
import { jsonError, serverError } from "@/lib/api";
import { afterCollectionChange } from "@/lib/collection/afterChange";
import { runPriceSnapshot } from "@/lib/prices/snapshot";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * GET /api/cron/prices – daily price snapshot (Vercel Cron, see vercel.json).
 * Public path in proxy.ts, protected by CRON_SECRET (Vercel sends it as Bearer token).
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return jsonError(503, "CRON_SECRET fehlt");
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return jsonError(401, "Nicht erlaubt");
  }
  try {
    const admin = createAdminClient();
    const result = await runPriceSnapshot(admin);
    const after = await afterCollectionChange(admin, null);
    // cleanup only: never fail the price run because of it
    const { data: photosRemoved, error } = await admin.rpc("prune_card_photos");
    if (error) console.error("prune_card_photos failed", error);
    return NextResponse.json({ ...result, ...after, photosRemoved: photosRemoved ?? 0 });
  } catch (error) {
    return serverError(error);
  }
}
