CREATE TABLE "card_photos" (
	"card_lang" text NOT NULL,
	"card_id" text NOT NULL,
	"image" text NOT NULL,
	"added_by" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "card_photos_card_lang_card_id_pk" PRIMARY KEY("card_lang","card_id"),
	CONSTRAINT "card_photos_size" CHECK (length("card_photos"."image") <= 420000)
);
--> statement-breakpoint
ALTER TABLE "card_photos" ADD CONSTRAINT "card_photos_added_by_members_user_id_fk" FOREIGN KEY ("added_by") REFERENCES "public"."members"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "card_photos" ADD CONSTRAINT "card_photos_card_lang_card_id_cards_lang_id_fk" FOREIGN KEY ("card_lang","card_id") REFERENCES "public"."cards"("lang","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "public"."card_photos" ALTER COLUMN "added_by" SET DEFAULT auth.uid();
--> statement-breakpoint
CREATE TRIGGER "card_photos_touch" BEFORE UPDATE ON "public"."card_photos"
  FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated"();
--> statement-breakpoint
ALTER TABLE "public"."card_photos" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL ON "public"."card_photos" FROM anon, authenticated;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON "public"."card_photos" TO authenticated;
--> statement-breakpoint
CREATE POLICY "card_photos_select" ON "public"."card_photos" FOR SELECT TO authenticated
  USING ((SELECT public.is_member()));
--> statement-breakpoint
-- Own photos only for cards that have no official image (user decision, Spec D11)
CREATE POLICY "card_photos_insert" ON "public"."card_photos" FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_member()) AND "added_by" = (SELECT auth.uid()) AND EXISTS (
    SELECT 1 FROM public.cards c
    WHERE c.lang = card_lang AND c.id = card_id AND c.image_url IS NULL));
--> statement-breakpoint
CREATE POLICY "card_photos_update" ON "public"."card_photos" FOR UPDATE TO authenticated
  USING ((SELECT public.is_member()))
  WITH CHECK ((SELECT public.is_member()) AND "added_by" = (SELECT auth.uid()) AND EXISTS (
    SELECT 1 FROM public.cards c
    WHERE c.lang = card_lang AND c.id = card_id AND c.image_url IS NULL));
--> statement-breakpoint

-- Daily cleanup (cron): photos that are no longer needed, because an official image appeared or
-- the card left the collection. Photos shown in an old hall-of-fame entry stay.
CREATE FUNCTION "public"."prune_card_photos"() RETURNS int
LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $$
  WITH gone AS (
    DELETE FROM public.card_photos p
    USING public.cards c
    WHERE c.lang = p.card_lang AND c.id = p.card_id
      AND (c.image_url IS NOT NULL OR (
        NOT EXISTS (SELECT 1 FROM public.collection_items i
                    WHERE i.card_lang = p.card_lang AND i.card_id = p.card_id)
        AND NOT EXISTS (SELECT 1 FROM public.hall_of_fame h
                        WHERE h.entries @> jsonb_build_array(
                          jsonb_build_object('cardLang', p.card_lang, 'cardId', p.card_id)))
      ))
    RETURNING 1
  )
  SELECT count(*)::int FROM gone;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION "public"."prune_card_photos"() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION "public"."prune_card_photos"() TO service_role;
