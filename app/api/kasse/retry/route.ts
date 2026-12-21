import { NextResponse } from "next/server";
import { serverError } from "@/lib/api";
import { requireMemberApi } from "@/lib/auth/member";
import { createAdminClient } from "@/lib/supabase/admin";
import { listExpenses, sendExpense } from "@/lib/tricount/expenses";

/** POST /api/kasse/retry – resend expenses that did not reach Tricount. */
export async function POST() {
  const ctx = await requireMemberApi();
  if (ctx instanceof NextResponse) return ctx;
  try {
    const admin = createAdminClient();
    const open = (await listExpenses(ctx.supabase, 100)).filter((e) => e.sync_status !== "synced");
    let synced = 0;
    for (const row of open) if ((await sendExpense(ctx.supabase, admin, row)).synced) synced++;
    return NextResponse.json({ tried: open.length, synced });
  } catch (error) {
    return serverError(error);
  }
}
