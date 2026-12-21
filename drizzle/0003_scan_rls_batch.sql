-- scan_log: members insert/read their own rows (rate limit of the vision fallback).
ALTER TABLE "public"."scan_log" ALTER COLUMN "user_id" SET DEFAULT auth.uid();
--> statement-breakpoint
ALTER TABLE "public"."scan_log" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL ON "public"."scan_log" FROM anon, authenticated;
--> statement-breakpoint
GRANT SELECT, INSERT ON "public"."scan_log" TO authenticated;
--> statement-breakpoint
CREATE POLICY "scan_log_select_own" ON "public"."scan_log" FOR SELECT TO authenticated
  USING ((SELECT public.is_member()) AND "user_id" = (SELECT auth.uid()));
--> statement-breakpoint
CREATE POLICY "scan_log_insert_own" ON "public"."scan_log" FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_member()) AND "user_id" = (SELECT auth.uid()));
--> statement-breakpoint

-- Adds many copies in ONE transaction (series scan, Spec 2.2). Same card + variant + condition
-- raises the quantity. SECURITY INVOKER: the caller's RLS rules apply.
-- items: [{"card_lang","card_id","variant","quantity","purchase_price_eur"?}]
CREATE OR REPLACE FUNCTION "public"."add_collection_items"(
  items jsonb,
  p_condition text DEFAULT 'NM',
  p_scan_stage text DEFAULT 'manual',
  p_expense_id uuid DEFAULT NULL
) RETURNS SETOF "public"."collection_items"
LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $$
  INSERT INTO public.collection_items
    (card_lang, card_id, variant, condition, quantity, purchase_price_eur, scan_stage, expense_id)
  -- the same card may appear several times in one batch: sum it up first
  SELECT card_lang, card_id, variant, p_condition, LEAST(99, SUM(qty)), ROUND(AVG(price), 2),
         p_scan_stage, p_expense_id
  FROM (
    SELECT
      i->>'card_lang' AS card_lang,
      i->>'card_id' AS card_id,
      COALESCE(i->>'variant', 'normal') AS variant,
      GREATEST(1, COALESCE((i->>'quantity')::int, 1)) AS qty,
      (i->>'purchase_price_eur')::numeric AS price
    FROM jsonb_array_elements(items) AS i
  ) AS x
  GROUP BY card_lang, card_id, variant
  ON CONFLICT (card_lang, card_id, variant, condition)
  DO UPDATE SET quantity = LEAST(99, public.collection_items.quantity + EXCLUDED.quantity)
  RETURNING *;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION "public"."add_collection_items"(jsonb, text, text, uuid) FROM PUBLIC, anon;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION "public"."add_collection_items"(jsonb, text, text, uuid) TO authenticated;
