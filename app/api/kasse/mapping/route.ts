import { NextResponse } from "next/server";
import { z } from "zod";
import { readJson, serverError } from "@/lib/api";
import { requireMemberApi } from "@/lib/auth/member";

const Body = z.object({ tricountMemberUuid: z.string().min(8).max(64).nullable() });

/** PATCH /api/kasse/mapping – "Ich bin in Tricount …" (own row only, RLS). */
export async function PATCH(request: Request) {
  const ctx = await requireMemberApi();
  if (ctx instanceof NextResponse) return ctx;
  const body = await readJson(request, Body);
  if (body instanceof NextResponse) return body;
  try {
    const { error } = await ctx.supabase
      .from("members")
      .update({ tricount_member_uuid: body.tricountMemberUuid })
      .eq("user_id", ctx.userId);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    return serverError(error);
  }
}
