import { NextResponse } from "next/server";
import { z } from "zod";
import { readJson, serverError } from "@/lib/api";
import { requireMemberApi } from "@/lib/auth/member";

const Body = z.object({ name: z.string().trim().min(1).max(40) });

/** PATCH /api/team – team name for the team pass (stored in the DB, not in code). */
export async function PATCH(request: Request) {
  const ctx = await requireMemberApi();
  if (ctx instanceof NextResponse) return ctx;
  const body = await readJson(request, Body);
  if (body instanceof NextResponse) return body;
  try {
    const { error } = await ctx.supabase.from("team").update({ name: body.name }).eq("id", 1);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    return serverError(error);
  }
}
