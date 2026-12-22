import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { toCents, validateCustomSplit } from "./balances";
import type { ExpenseInput } from "./expenseSchema";
import { pushExpense, sharesFromSplit } from "./service";

export interface ExpenseRow {
  id: string;
  title: string;
  amount_eur: string;
  paid_by_member_uuid: string;
  split: ExpenseInput["split"];
  tricount_entry_id: number | null;
  sync_status: "pending" | "synced" | "failed";
  created_at: string;
}

/**
 * Saves the expense in our DB first (member session, RLS), then sends it to Tricount
 * (service role). If Tricount fails, the row stays "failed" and can be resent (Spec 2.5).
 */
export async function createExpense(
  supabase: SupabaseClient,
  admin: SupabaseClient,
  input: ExpenseInput,
): Promise<{ row: ExpenseRow; synced: boolean; error?: string }> {
  const amountCents = toCents(input.amountEur);
  const shares = sharesFromSplit(amountCents, input.split);
  const invalid = validateCustomSplit(amountCents, shares);
  if (invalid) throw new RangeError(invalid);

  const { data, error } = await supabase
    .from("expenses")
    .insert({
      title: input.title,
      amount_eur: amountCents / 100,
      paid_by_member_uuid: input.paidByUuid,
      split: input.split,
      sync_status: "pending",
    })
    .select("*")
    .single<ExpenseRow>();
  if (error) throw error;
  return sendExpense(supabase, admin, data);
}

export async function sendExpense(
  supabase: SupabaseClient,
  admin: SupabaseClient,
  row: ExpenseRow,
): Promise<{ row: ExpenseRow; synced: boolean; error?: string }> {
  const amountCents = toCents(row.amount_eur);
  try {
    const entryId = await pushExpense(admin, {
      uuid: row.id,
      createdAt: new Date(row.created_at),
      title: row.title,
      amountCents,
      payerUuid: row.paid_by_member_uuid,
      shares: sharesFromSplit(amountCents, row.split),
    });
    const { data, error } = await supabase
      .from("expenses")
      .update({ tricount_entry_id: entryId, sync_status: "synced" })
      .eq("id", row.id)
      .select("*")
      .single<ExpenseRow>();
    if (error) throw error;
    return { row: data, synced: true };
  } catch (e) {
    await supabase.from("expenses").update({ sync_status: "failed" }).eq("id", row.id);
    return {
      row: { ...row, sync_status: "failed" },
      synced: false,
      error: e instanceof Error ? e.message : String(e),
    };
  }
}

/** A "pending" expense older than this was interrupted (crash, closed function). */
const STALE_PENDING_MS = 2 * 60_000;

/**
 * Resends everything that did not reach Tricount. Each row is claimed first (failed -> pending in
 * one statement), so two people tapping "Erneut senden" at once cannot send it twice.
 */
export async function resendExpenses(supabase: SupabaseClient, admin: SupabaseClient) {
  const stale = new Date(Date.now() - STALE_PENDING_MS).toISOString();
  const { error } = await supabase
    .from("expenses")
    .update({ sync_status: "failed" })
    .eq("sync_status", "pending")
    .lt("created_at", stale);
  if (error) throw error;

  const { data: open, error: openError } = await supabase
    .from("expenses")
    .select("id")
    .eq("sync_status", "failed")
    .order("created_at");
  if (openError) throw openError;

  let tried = 0;
  let synced = 0;
  for (const { id } of (open ?? []) as { id: string }[]) {
    const { data: row } = await supabase
      .from("expenses")
      .update({ sync_status: "pending" })
      .eq("id", id)
      .eq("sync_status", "failed")
      .select("*")
      .maybeSingle<ExpenseRow>();
    if (!row) continue; // someone else is sending it
    tried++;
    if ((await sendExpense(supabase, admin, row)).synced) synced++;
  }
  return { tried, synced };
}

/** Expenses that have not reached Tricount yet, oldest first. */
export async function listQueuedExpenses(supabase: SupabaseClient): Promise<ExpenseRow[]> {
  const { data, error } = await supabase
    .from("expenses")
    .select("*")
    .neq("sync_status", "synced")
    .order("created_at");
  if (error) throw error;
  return (data ?? []) as ExpenseRow[];
}

export async function listExpenses(supabase: SupabaseClient, limit = 20): Promise<ExpenseRow[]> {
  const { data, error } = await supabase
    .from("expenses")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as ExpenseRow[];
}
