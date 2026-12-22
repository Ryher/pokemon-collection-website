-- 1) Adding a copy that already exists used to drop its purchase price and expense link.
--    Now the price becomes the average per copy, weighted by quantity.
CREATE OR REPLACE FUNCTION "public"."add_collection_items"(
  items jsonb,
  p_condition text DEFAULT 'NM',
  p_scan_stage text DEFAULT 'manual',
  p_expense_id uuid DEFAULT NULL
) RETURNS SETOF "public"."collection_items"
LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $$
  INSERT INTO public.collection_items AS ci
    (card_lang, card_id, variant, condition, quantity, purchase_price_eur, scan_stage, expense_id)
  -- the same card may appear several times in one batch: sum it up first
  SELECT card_lang, card_id, variant, p_condition, LEAST(99, SUM(qty)),
         ROUND(SUM(price * qty) / NULLIF(SUM(qty) FILTER (WHERE price IS NOT NULL), 0), 2),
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
  DO UPDATE SET
    quantity = LEAST(99, ci.quantity + EXCLUDED.quantity),
    purchase_price_eur = CASE
      WHEN EXCLUDED.purchase_price_eur IS NULL THEN ci.purchase_price_eur
      WHEN ci.purchase_price_eur IS NULL THEN EXCLUDED.purchase_price_eur
      ELSE ROUND((ci.purchase_price_eur * ci.quantity
                  + EXCLUDED.purchase_price_eur * EXCLUDED.quantity)
                 / (ci.quantity + EXCLUDED.quantity), 2)
    END,
    expense_id = COALESCE(EXCLUDED.expense_id, ci.expense_id)
  RETURNING *;
$$;
--> statement-breakpoint

-- 2) Value history: a card without a snapshot on some day (added later, or TCGdex was down)
--    counted as 0 € there, which looked like a price jump. Gaps now use the last known value,
--    days before the first snapshot use the first one – so the curve shows price changes only.
CREATE OR REPLACE FUNCTION "public"."collection_value_history"(days int DEFAULT 90)
RETURNS TABLE (day date, value numeric)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
  WITH snap AS (
    SELECT ci.id, ps.date,
           public.copy_value(ci.variant, ps.trend, ps.trend_holo, ps.avg30, ps.avg30_holo) AS v
    FROM public.collection_items ci
    JOIN public.price_snapshots ps
      ON ps.card_lang = ci.card_lang AND ps.card_id = ci.card_id
    WHERE ps.date >= current_date - days
  ),
  filled AS (
    SELECT i.id, i.quantity, d.date, s.v,
           count(s.v) OVER (PARTITION BY i.id ORDER BY d.date) AS seen
    FROM (SELECT DISTINCT date FROM snap) d
    CROSS JOIN public.collection_items i
    LEFT JOIN snap s ON s.id = i.id AND s.date = d.date
  ),
  carried AS (
    SELECT quantity, date, seen,
           max(v) OVER (PARTITION BY id, seen) AS last_known,
           max(v) FILTER (WHERE seen = 1) OVER (PARTITION BY id) AS first_known
    FROM filled
  )
  SELECT date,
         ROUND(SUM(quantity * COALESCE(CASE WHEN seen = 0 THEN first_known ELSE last_known END, 0)), 2)
  FROM carried
  GROUP BY date
  ORDER BY date
$$;
