-- Values follow the condition of the copy and use the 30-day average (Spec 4.3).
-- Must match lib/tcgdex/pricing.ts (copyValue, CONDITION_FACTORS); checked in migrations.test.ts.

CREATE OR REPLACE FUNCTION "public"."condition_factor"(condition text)
RETURNS numeric LANGUAGE sql IMMUTABLE SET search_path = ''
AS $$
  SELECT CASE condition
    WHEN 'NM' THEN 1 WHEN 'EX' THEN 0.85 WHEN 'GD' THEN 0.7
    WHEN 'LP' THEN 0.5 WHEN 'PL' THEN 0.35 ELSE 1 END
$$;
--> statement-breakpoint

-- Value of one copy on one day: 30-day average, else the trend; reverse holo uses the -holo prices.
CREATE OR REPLACE FUNCTION "public"."copy_value"(variant text, condition text, trend numeric, trend_holo numeric, avg30 numeric, avg30_holo numeric)
RETURNS numeric LANGUAGE sql IMMUTABLE SET search_path = ''
AS $$
  SELECT GREATEST(0.01, ROUND(public.condition_factor(condition) * CASE WHEN variant = 'reverse'
    THEN COALESCE(NULLIF(avg30_holo, 0), NULLIF(trend_holo, 0))
    ELSE COALESCE(NULLIF(avg30, 0), NULLIF(trend, 0))
  END, 2))
  WHERE CASE WHEN variant = 'reverse'
    THEN COALESCE(NULLIF(avg30_holo, 0), NULLIF(trend_holo, 0))
    ELSE COALESCE(NULLIF(avg30, 0), NULLIF(trend, 0))
  END IS NOT NULL
$$;
--> statement-breakpoint

CREATE OR REPLACE FUNCTION "public"."price_trends"(days int DEFAULT 30)
RETURNS TABLE (item_id uuid, first_value numeric, last_value numeric, change_pct numeric)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
  WITH s AS (
    -- the condition does not change the percentage, but would add rounding errors
    SELECT ci.id AS item_id, ps.date,
           public.copy_value(ci.variant, 'NM', ps.trend, ps.trend_holo, ps.avg30, ps.avg30_holo) AS v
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

CREATE OR REPLACE FUNCTION "public"."collection_value_history"(days int DEFAULT 90)
RETURNS TABLE (day date, value numeric)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
  WITH snap AS (
    SELECT ci.id, ps.date,
           public.copy_value(ci.variant, ci.condition, ps.trend, ps.trend_holo, ps.avg30, ps.avg30_holo) AS v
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
--> statement-breakpoint
DROP FUNCTION "public"."copy_value"(text, numeric, numeric, numeric, numeric);
