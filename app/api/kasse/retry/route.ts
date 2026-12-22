import { NextResponse } from "next/server";
import { serverError } from "@/lib/api";
import { requireMemberApi } from "@/lib/auth/member";
import { createAdminClient } from "@/lib/supabase/admin";
import { resendExpenses } from "@/lib/tricount/expenses";

/** POST /api/kasse/retry – resend expenses that did not reach Tricount. */
export async function POST() {
  const ctx = await requireMemberApi();
  if (ctx instanceof NextResponse) return ctx;
  try {
    return NextResponse.json(await resendExpenses(ctx.supabase, createAdminClient()));
  } catch (error) {
    return serverError(error);
  }
}
