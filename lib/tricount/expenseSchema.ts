import { z } from "zod";

/** Body of POST /api/kasse/expenses (Spec 2.5). Amounts of custom shares in cents. */
export const ExpenseSchema = z.object({
  title: z.string().trim().min(1).max(80),
  amountEur: z.number().positive().max(10_000),
  paidByUuid: z.string().min(8).max(64),
  split: z.discriminatedUnion("mode", [
    z.object({
      mode: z.literal("equal"),
      members: z.array(z.string().min(8).max(64)).min(1).max(20),
    }),
    z.object({ mode: z.literal("custom"), shares: z.record(z.string(), z.number().int().min(0)) }),
  ]),
});
export type ExpenseInput = z.infer<typeof ExpenseSchema>;
