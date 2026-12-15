import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export interface MemberRow {
  user_id: string;
  display_name: string | null;
  avatar: string | null;
  tricount_member_uuid: string | null;
  created_at: string;
}

export interface MemberContext {
  supabase: SupabaseClient;
  userId: string;
  member: MemberRow;
}

/**
 * Verified user + their row in `members`, or null. A logged-in user without a members row
 * (should not exist: sign-up is disabled) gets no access (Spec 4.7, second safeguard).
 */
export async function getMemberContext(): Promise<MemberContext | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = typeof data?.claims?.sub === "string" ? data.claims.sub : null;
  if (!userId) return null;
  const { data: member } = await supabase
    .from("members")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle<MemberRow>();
  return member ? { supabase, userId, member } : null;
}

/** For Route Handlers: the member context, or a ready 401/403 response. */
export async function requireMemberApi(): Promise<MemberContext | NextResponse> {
  const ctx = await getMemberContext();
  if (ctx) return ctx;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims
    ? NextResponse.json({ error: "Kein Zugriff" }, { status: 403 })
    : NextResponse.json({ error: "Nicht angemeldet" }, { status: 401 });
}
