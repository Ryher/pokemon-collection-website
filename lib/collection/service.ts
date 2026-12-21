import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getCardCached } from "@/lib/cards/repository";
import type { Condition, ScanStage, Variant } from "@/lib/domain";
import type { AddItemInput, UpdateItemInput } from "./schema";

export interface CollectionItemRow {
  id: string;
  card_lang: "de" | "en" | "ja";
  card_id: string;
  quantity: number;
  condition: Condition;
  variant: Variant;
  purchase_price_eur: string | null;
  expense_id: string | null;
  notes: string | null;
  scan_stage: ScanStage | null;
  added_by: string;
  created_at: string;
  updated_by: string | null;
  updated_at: string;
}

export type AddResult =
  | { status: "created"; item: CollectionItemRow }
  | { status: "incremented"; item: CollectionItemRow }
  | { status: "duplicate"; existing: CollectionItemRow }
  | { status: "unknown-card" };

/**
 * Adds a copy to the shared collection (Spec 2.2). The same card + variant + condition is one
 * row with a quantity: "ask" reports the duplicate, "increment" raises its quantity.
 * Runs with the member's session, so RLS applies.
 */
export async function addToCollection(
  supabase: SupabaseClient,
  input: AddItemInput,
): Promise<AddResult> {
  // Make sure the card is cached (FK target) and exists at TCGdex.
  const card = await getCardCached(supabase, input.cardLang, input.cardId);
  if (!card) return { status: "unknown-card" };

  const { data: existing, error: findError } = await supabase
    .from("collection_items")
    .select("*")
    .eq("card_lang", input.cardLang)
    .eq("card_id", input.cardId)
    .eq("variant", input.variant)
    .eq("condition", input.condition)
    .maybeSingle<CollectionItemRow>();
  if (findError) throw findError;

  if (existing) {
    if (input.onDuplicate === "ask") return { status: "duplicate", existing };
    const { data, error } = await supabase
      .from("collection_items")
      .update({ quantity: Math.min(99, existing.quantity + input.quantity) })
      .eq("id", existing.id)
      .select("*")
      .single<CollectionItemRow>();
    if (error) throw error;
    return { status: "incremented", item: data };
  }

  const { data, error } = await supabase
    .from("collection_items")
    .insert({
      card_lang: input.cardLang,
      card_id: input.cardId,
      quantity: input.quantity,
      condition: input.condition,
      variant: input.variant,
      purchase_price_eur: input.purchasePriceEur ?? null,
      notes: input.notes?.trim() || null,
      scan_stage: input.scanStage,
      expense_id: input.expenseId ?? null,
      // added_by defaults to auth.uid() in the database (and RLS checks it)
    })
    .select("*")
    .single<CollectionItemRow>();
  if (error) throw error;
  return { status: "created", item: data };
}

export async function updateCollectionItem(
  supabase: SupabaseClient,
  id: string,
  input: UpdateItemInput,
): Promise<CollectionItemRow | null> {
  const patch: Record<string, unknown> = {};
  if (input.quantity !== undefined) patch.quantity = input.quantity;
  if (input.condition !== undefined) patch.condition = input.condition;
  if (input.variant !== undefined) patch.variant = input.variant;
  if (input.purchasePriceEur !== undefined) patch.purchase_price_eur = input.purchasePriceEur;
  if (input.notes !== undefined) patch.notes = input.notes?.trim() || null;

  const { data, error } = await supabase
    .from("collection_items")
    .update(patch)
    .eq("id", id)
    .select("*")
    .maybeSingle<CollectionItemRow>();
  if (error) throw error;
  return data;
}

export async function deleteCollectionItem(supabase: SupabaseClient, id: string): Promise<boolean> {
  const { data, error } = await supabase
    .from("collection_items")
    .delete()
    .eq("id", id)
    .select("id");
  if (error) throw error;
  return (data?.length ?? 0) > 0;
}
