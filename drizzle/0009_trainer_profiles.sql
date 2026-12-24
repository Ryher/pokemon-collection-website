CREATE TABLE "profile_favorites" (
	"user_id" uuid NOT NULL,
	"slot" integer NOT NULL,
	"item_id" uuid NOT NULL,
	CONSTRAINT "profile_favorites_user_id_slot_pk" PRIMARY KEY("user_id","slot"),
	CONSTRAINT "profile_favorites_slot" CHECK ("profile_favorites"."slot" between 1 and 3)
);
--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "motto" text;--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "favorite_type" text;--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "pass_color" text;--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "pass_pattern" text;--> statement-breakpoint
ALTER TABLE "profile_favorites" ADD CONSTRAINT "profile_favorites_user_id_members_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."members"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_favorites" ADD CONSTRAINT "profile_favorites_item_id_collection_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."collection_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "profile_favorites_item_uq" ON "profile_favorites" USING btree ("user_id","item_id");--> statement-breakpoint

-- Profiles (Spec 2.6): every member sees all of them and changes only their own.
ALTER TABLE "members" ADD CONSTRAINT "members_motto_length" CHECK (char_length("motto") <= 60);
--> statement-breakpoint
GRANT UPDATE ("motto", "favorite_type", "pass_color", "pass_pattern") ON "public"."members" TO authenticated;
--> statement-breakpoint
ALTER TABLE "public"."profile_favorites" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL ON "public"."profile_favorites" FROM anon, authenticated;
--> statement-breakpoint
GRANT SELECT, INSERT, DELETE ON "public"."profile_favorites" TO authenticated;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON "public"."profile_favorites" TO service_role;
--> statement-breakpoint
CREATE POLICY "profile_favorites_select" ON "public"."profile_favorites" FOR SELECT TO authenticated
  USING ((SELECT public.is_member()));
--> statement-breakpoint
CREATE POLICY "profile_favorites_insert" ON "public"."profile_favorites" FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_member()) AND "user_id" = (SELECT auth.uid()));
--> statement-breakpoint
CREATE POLICY "profile_favorites_delete" ON "public"."profile_favorites" FOR DELETE TO authenticated
  USING ((SELECT public.is_member()) AND "user_id" = (SELECT auth.uid()));
--> statement-breakpoint

-- Replaces the own favorites in one step; the position in the array is the slot, NULL = empty.
CREATE FUNCTION "public"."set_profile_favorites"(item_ids uuid[]) RETURNS void
LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $$
  DELETE FROM public.profile_favorites WHERE user_id = (SELECT auth.uid());
  INSERT INTO public.profile_favorites (user_id, slot, item_id)
  SELECT (SELECT auth.uid()), t.slot, t.id
  FROM unnest(item_ids) WITH ORDINALITY AS t(id, slot)
  WHERE t.id IS NOT NULL;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION "public"."set_profile_favorites"(uuid[]) FROM PUBLIC, anon;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION "public"."set_profile_favorites"(uuid[]) TO authenticated;
