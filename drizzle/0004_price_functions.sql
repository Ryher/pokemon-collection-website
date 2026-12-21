-- Price trend and value history (Spec 4.3), computed in SQL so the API never has to ship
-- thousands of snapshot rows. SECURITY INVOKER: RLS of price_snapshots/collection_items applies.

-- Value of one copy on one day: reverse holo uses the -holo prices, everything else the base price.
CREATE OR REPLACE FUNCTION "public"."copy_value"(variant text, trend numeric, trend_holo numeric, avg30 numeric, avg30_holo numeric)
RETURNS numeric LANGUAGE sql IMMUTABLE SET search_path = ''
AS $$
  SELECT CASE WHEN variant = 'reverse'
    THEN COALESCE(NULLIF(trend_holo, 0), NULLIF(avg30_holo, 0))
    ELSE COALESCE(NULLIF(trend, 0), NULLIF(avg30, 0))
  END
$$;
--> statement-breakpoint

-- Change of every collection copy's value over the last `days` days (oldest vs newest snapshot).
CREATE OR REPLACE FUNCTION "public"."price_trends"(days int DEFAULT 30)
RETURNS TABLE (item_id uuid, first_value numeric, last_value numeric, change_pct numeric)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
  WITH s AS (
    SELECT ci.id AS item_id, ps.date,
           public.copy_value(ci.variant, ps.trend, ps.trend_holo, ps.avg30, ps.avg30_holo) AS v
    FROM public.collection_items ci
    JOIN public.price_snapshots ps
      ON ps.card_lang = ci.card_lang AND ps.card_id = ci.card_id
    WHERE ps.date >= current_date - days
  ),
  ranked AS (
    SELECT item_id, v,
           row_number() OVER (PARTITION BY item_id ORDER BY date ASC) AS first_rank,
           row_number() OVER (PARTITION BY item_id ORDER BY date DESC) AS last_rank
    FROM s WHERE v IS NOT NULL
  )
  SELECT f.item_id, f.v, l.v,
         CASE WHEN f.v > 0 THEN ROUND((l.v - f.v) / f.v * 100, 1) END
  FROM ranked f JOIN ranked l ON l.item_id = f.item_id AND l.last_rank = 1
  WHERE f.first_rank = 1
$$;
--> statement-breakpoint

-- Total value of the CURRENT collection per day (quantities as they are today).
CREATE OR REPLACE FUNCTION "public"."collection_value_history"(days int DEFAULT 90)
RETURNS TABLE (day date, value numeric)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
  SELECT ps.date, ROUND(SUM(ci.quantity * COALESCE(
           public.copy_value(ci.variant, ps.trend, ps.trend_holo, ps.avg30, ps.avg30_holo), 0)), 2)
  FROM public.collection_items ci
  JOIN public.price_snapshots ps
    ON ps.card_lang = ci.card_lang AND ps.card_id = ci.card_id
  WHERE ps.date >= current_date - days
  GROUP BY ps.date
  ORDER BY ps.date
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION "public"."price_trends"(int) FROM PUBLIC, anon;
--> statement-breakpoint
REVOKE ALL ON FUNCTION "public"."collection_value_history"(int) FROM PUBLIC, anon;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION "public"."price_trends"(int) TO authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION "public"."collection_value_history"(int) TO authenticated;
