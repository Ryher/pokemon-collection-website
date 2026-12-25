import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { listCollection } from "@/lib/collection/queries";
import { buildProfiles, type ProfileInput, type ProfileRow } from "./profile";

const COLUMNS =
  "user_id, display_name, avatar, created_at, motto, favorite_type, pass_color, pass_pattern, pass_frame, pass_text";

/** All members with their passes, plus the collection they pick their favorites from. */
export async function loadProfiles(supabase: SupabaseClient) {
  const [members, favorites, team, entries] = await Promise.all([
    supabase.from("members").select(COLUMNS).order("created_at").returns<ProfileRow[]>(),
    supabase.from("profile_favorites").select("user_id, slot, item_id"),
    supabase.from("team").select("name").eq("id", 1).maybeSingle(),
    listCollection(supabase),
  ]);
  if (members.error) throw members.error;
  if (favorites.error) throw favorites.error;
  return {
    teamName: (team.data?.name as string | undefined) ?? "Team PokéScan",
    profiles: buildProfiles(members.data ?? [], entries, favorites.data ?? []),
    entries,
  };
}

/** Saves the own profile. RLS allows nobody to change another one. */
export async function saveProfile(supabase: SupabaseClient, userId: string, p: ProfileInput) {
  // first the part that can fail (a favorite was deleted meanwhile): then nothing is half saved
  const favorites = await supabase.rpc("set_profile_favorites", { item_ids: p.favorites });
  if (favorites.error) throw favorites.error;
  const { error } = await supabase
    .from("members")
    .update({
      display_name: p.name,
      avatar: p.avatar,
      motto: p.motto || null,
      favorite_type: p.favoriteType,
      pass_color: p.color,
      pass_pattern: p.pattern,
      pass_frame: p.frame,
      pass_text: p.text,
    })
    .eq("user_id", userId);
  if (error) throw error;
}
