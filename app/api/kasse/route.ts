import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { requireMemberApi } from "@/lib/auth/member";
import { createAdminClient } from "@/lib/supabase/admin";
import { listExpenses } from "@/lib/tricount/expenses";
import { tricountOverview } from "@/lib/tricount/service";

/** GET /api/kasse – tricount balances + recent entries, our queued expenses, own mapping. */
export async function GET() {
  const ctx = await requireMemberApi();
  if (ctx instanceof NextResponse) return ctx;
  const expenses = await listExpenses(ctx.supabase).catch(() => []);
  const queued = expenses.filter((e) => e.sync_status !== "synced");
  try {
    const overview = await tricountOverview(createAdminClient());
    return NextResponse.json({
      connected: true,
      overview,
      queued,
      myTricountUuid: ctx.member.tricount_member_uuid,
    });
  } catch (e) {
    console.error("tricount overview failed", e);
    return NextResponse.json(
      {
        connected: false,
        error:
          e instanceof Error && /update your app/i.test(e.message)
            ? "Tricount verlangt eine neuere App-Version (TRICOUNT_USER_AGENT anheben)."
            : "Tricount ist gerade nicht erreichbar.",
        queued,
        myTricountUuid: ctx.member.tricount_member_uuid,
      },
      { status: 200 },
    );
  }
}

export function POST() {
  return jsonError(405, "Nicht erlaubt");
}
