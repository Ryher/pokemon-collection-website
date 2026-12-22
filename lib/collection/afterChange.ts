import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { recordHallOfFame } from "@/lib/showroom/hallOfFame";
import { checkBadges } from "@/lib/trainer/server";
import { listCollection } from "./queries";

/**
 * Follow-up work after cards were added (member session) or prices changed (cron, service role):
 * hall of fame entry and new badges. Loads the collection once for both. Never throws – the cards
 * are already saved, so a problem here must not look like a failed save (and invite a second try).
 */
export async function afterCollectionChange(supabase: SupabaseClient, userId: string | null) {
  try {
    const entries = await listCollection(supabase);
    const [hallOfFameUpdated, badges] = await Promise.all([
      recordHallOfFame(supabase, entries),
      checkBadges(supabase, userId, entries),
    ]);
    return { hallOfFameUpdated, badges: badges.map(({ key, title }) => ({ key, title })) };
  } catch (e) {
    console.error("follow-up after collection change failed", e);
    return { hallOfFameUpdated: false, badges: [] };
  }
}
