import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { recordHallOfFame } from "@/lib/showroom/hallOfFame";

/**
 * Follow-up work after the daily snapshot (hall of fame, badges). Filled in by Phases 6 and 7;
 * keeps the cron route stable.
 */
export async function afterPriceSnapshot(admin: SupabaseClient): Promise<Record<string, unknown>> {
  const hallOfFameUpdated = await recordHallOfFame(admin);
  return { hallOfFameUpdated };
}
