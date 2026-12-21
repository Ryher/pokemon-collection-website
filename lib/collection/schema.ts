import { z } from "zod";
import { CARD_LANGS, CONDITIONS, SCAN_STAGES, VARIANTS } from "@/lib/domain";

const price = z
  .number()
  .min(0)
  .max(100_000)
  .transform((v) => Math.round(v * 100) / 100);

/** Body of POST /api/collection (Spec 2.2, step 5). */
export const AddItemSchema = z.object({
  cardLang: z.enum(CARD_LANGS),
  cardId: z.string().min(3).max(40),
  quantity: z.number().int().min(1).max(99).default(1),
  condition: z.enum(CONDITIONS).default("NM"),
  variant: z.enum(VARIANTS).default("normal"),
  purchasePriceEur: price.nullable().optional(),
  notes: z.string().max(500).nullable().optional(),
  scanStage: z.enum(SCAN_STAGES).default("manual"),
  /** Purchase this copy belongs to (Kasse, Spec 2.5) */
  expenseId: z.uuid().nullable().optional(),
  /** What to do if the same card/variant/condition already exists */
  onDuplicate: z.enum(["ask", "increment"]).default("ask"),
});
export type AddItemInput = z.infer<typeof AddItemSchema>;

/** Body of PATCH /api/collection/:id */
export const UpdateItemSchema = z
  .object({
    quantity: z.number().int().min(1).max(99),
    condition: z.enum(CONDITIONS),
    variant: z.enum(VARIANTS),
    purchasePriceEur: price.nullable(),
    notes: z.string().max(500).nullable(),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Nichts zu ändern");
export type UpdateItemInput = z.infer<typeof UpdateItemSchema>;

export const CONDITION_LABELS: Record<(typeof CONDITIONS)[number], string> = {
  NM: "Near Mint",
  EX: "Excellent",
  GD: "Good",
  LP: "Light Played",
  PL: "Played",
};

export const VARIANT_LABELS: Record<(typeof VARIANTS)[number], string> = {
  normal: "Normal",
  holo: "Holo",
  reverse: "Reverse Holo",
};

/**
 * Variants a card exists in (from TCGdex `variants`). Falls back to all if unknown.
 * Holo-only rares offer just "holo".
 */
export function variantOptions(
  variants: { normal?: boolean; holo?: boolean; reverse?: boolean } | null | undefined,
): (typeof VARIANTS)[number][] {
  if (!variants) return [...VARIANTS];
  const list = VARIANTS.filter((v) => variants[v]);
  return list.length ? list : [...VARIANTS];
}
