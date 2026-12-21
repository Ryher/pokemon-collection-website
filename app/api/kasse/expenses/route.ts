import { NextResponse } from "next/server";
import { jsonError, readJson, serverError } from "@/lib/api";
import { requireMemberApi } from "@/lib/auth/member";
import { createAdminClient } from "@/lib/supabase/admin";
import { ExpenseSchema } from "@/lib/tricount/expenseSchema";
import { createExpense, listExpenses } from "@/lib/tricount/expenses";

/** GET /api/kasse/expenses – our recent expenses (to link scanned cards to a purchase). */
export async function GET() {
  const ctx = await requireMemberApi();
  if (ctx instanceof NextResponse) return ctx;
  try {
    return NextResponse.json({ expenses: await listExpenses(ctx.supabase) });
  } catch (error) {
    return serverError(error);
  }
}

/** POST /api/kasse/expenses – new expense: saved here, then sent to the real tricount. */
export async function POST(request: Request) {
  const ctx = await requireMemberApi();
  if (ctx instanceof NextResponse) return ctx;
  const body = await readJson(request, ExpenseSchema);
  if (body instanceof NextResponse) return body;
  try {
    const result = await createExpense(ctx.supabase, createAdminClient(), body);
    return NextResponse.json(result, { status: result.synced ? 201 : 202 });
  } catch (error) {
    if (error instanceof RangeError) return jsonError(400, error.message);
    return serverError(error);
  }
}
