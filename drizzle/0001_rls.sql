-- Row Level Security and privileges (Spec 4.7).
-- Nothing for anon. Logged-in users only if they are in public.members.
-- tricount_connection: service role only. price_snapshots: written by the cron (service role).

ALTER TABLE "public"."members"
  ADD CONSTRAINT "members_user_id_auth_fk"
  FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;
--> statement-breakpoint

CREATE OR REPLACE FUNCTION "public"."is_member"() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.members WHERE user_id = (SELECT auth.uid()))
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION "public"."is_member"() FROM PUBLIC, anon;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION "public"."is_member"() TO authenticated;
--> statement-breakpoint

-- updated_at / updated_by maintenance
CREATE OR REPLACE FUNCTION "public"."touch_updated"() RETURNS trigger
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  IF TG_TABLE_NAME = 'collection_items' THEN
    NEW.updated_by := (SELECT auth.uid());
  END IF;
  RETURN NEW;
END
$$;
--> statement-breakpoint
CREATE TRIGGER "collection_items_touch" BEFORE UPDATE ON "public"."collection_items"
  FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated"();
--> statement-breakpoint
CREATE TRIGGER "cards_touch" BEFORE UPDATE ON "public"."cards"
  FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated"();
--> statement-breakpoint
CREATE TRIGGER "sets_touch" BEFORE UPDATE ON "public"."sets"
  FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated"();
--> statement-breakpoint
CREATE TRIGGER "tricount_connection_touch" BEFORE UPDATE ON "public"."tricount_connection"
  FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated"();
--> statement-breakpoint

-- "who did it" defaults to the logged-in user
ALTER TABLE "public"."collection_items" ALTER COLUMN "added_by" SET DEFAULT auth.uid();
--> statement-breakpoint
ALTER TABLE "public"."wishlist_items" ALTER COLUMN "added_by" SET DEFAULT auth.uid();
--> statement-breakpoint
ALTER TABLE "public"."expenses" ALTER COLUMN "created_by" SET DEFAULT auth.uid();
--> statement-breakpoint

-- Enable RLS everywhere
ALTER TABLE "public"."members" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "public"."team" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "public"."sets" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "public"."cards" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "public"."collection_items" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "public"."wishlist_items" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "public"."price_snapshots" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "public"."hall_of_fame" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "public"."expenses" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "public"."achievements" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "public"."tricount_connection" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

-- Privileges: start from nothing, then grant what the app needs
REVOKE ALL ON ALL TABLES IN SCHEMA "public" FROM anon, authenticated;
--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA "public" REVOKE ALL ON TABLES FROM anon;
--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA "public" REVOKE ALL ON FUNCTIONS FROM anon;
--> statement-breakpoint
GRANT SELECT ON "public"."members" TO authenticated;
--> statement-breakpoint
GRANT UPDATE ("display_name", "avatar", "tricount_member_uuid") ON "public"."members" TO authenticated;
--> statement-breakpoint
GRANT SELECT ON "public"."team" TO authenticated;
--> statement-breakpoint
GRANT UPDATE ("name") ON "public"."team" TO authenticated;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON "public"."sets", "public"."cards" TO authenticated;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON "public"."collection_items", "public"."wishlist_items" TO authenticated;
--> statement-breakpoint
GRANT SELECT ON "public"."price_snapshots" TO authenticated;
--> statement-breakpoint
GRANT SELECT, INSERT ON "public"."hall_of_fame", "public"."achievements" TO authenticated;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON "public"."expenses" TO authenticated;
--> statement-breakpoint

-- Policies (all require membership)
CREATE POLICY "members_select" ON "public"."members" FOR SELECT TO authenticated
  USING ((SELECT public.is_member()));
--> statement-breakpoint
CREATE POLICY "members_update_own" ON "public"."members" FOR UPDATE TO authenticated
  USING ("user_id" = (SELECT auth.uid())) WITH CHECK ("user_id" = (SELECT auth.uid()));
--> statement-breakpoint
CREATE POLICY "team_select" ON "public"."team" FOR SELECT TO authenticated
  USING ((SELECT public.is_member()));
--> statement-breakpoint
CREATE POLICY "team_update" ON "public"."team" FOR UPDATE TO authenticated
  USING ((SELECT public.is_member())) WITH CHECK ((SELECT public.is_member()));
--> statement-breakpoint
CREATE POLICY "sets_rw" ON "public"."sets" FOR ALL TO authenticated
  USING ((SELECT public.is_member())) WITH CHECK ((SELECT public.is_member()));
--> statement-breakpoint
CREATE POLICY "cards_rw" ON "public"."cards" FOR ALL TO authenticated
  USING ((SELECT public.is_member())) WITH CHECK ((SELECT public.is_member()));
--> statement-breakpoint
CREATE POLICY "collection_select" ON "public"."collection_items" FOR SELECT TO authenticated
  USING ((SELECT public.is_member()));
--> statement-breakpoint
CREATE POLICY "collection_insert" ON "public"."collection_items" FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_member()) AND "added_by" = (SELECT auth.uid()));
--> statement-breakpoint
CREATE POLICY "collection_update" ON "public"."collection_items" FOR UPDATE TO authenticated
  USING ((SELECT public.is_member())) WITH CHECK ((SELECT public.is_member()));
--> statement-breakpoint
CREATE POLICY "collection_delete" ON "public"."collection_items" FOR DELETE TO authenticated
  USING ((SELECT public.is_member()));
--> statement-breakpoint
CREATE POLICY "wishlist_select" ON "public"."wishlist_items" FOR SELECT TO authenticated
  USING ((SELECT public.is_member()));
--> statement-breakpoint
CREATE POLICY "wishlist_insert" ON "public"."wishlist_items" FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_member()) AND "added_by" = (SELECT auth.uid()));
--> statement-breakpoint
CREATE POLICY "wishlist_delete" ON "public"."wishlist_items" FOR DELETE TO authenticated
  USING ((SELECT public.is_member()));
--> statement-breakpoint
CREATE POLICY "price_snapshots_select" ON "public"."price_snapshots" FOR SELECT TO authenticated
  USING ((SELECT public.is_member()));
--> statement-breakpoint
CREATE POLICY "hall_of_fame_select" ON "public"."hall_of_fame" FOR SELECT TO authenticated
  USING ((SELECT public.is_member()));
--> statement-breakpoint
CREATE POLICY "hall_of_fame_insert" ON "public"."hall_of_fame" FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_member()));
--> statement-breakpoint
CREATE POLICY "achievements_select" ON "public"."achievements" FOR SELECT TO authenticated
  USING ((SELECT public.is_member()));
--> statement-breakpoint
CREATE POLICY "achievements_insert" ON "public"."achievements" FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_member()));
--> statement-breakpoint
CREATE POLICY "expenses_select" ON "public"."expenses" FOR SELECT TO authenticated
  USING ((SELECT public.is_member()));
--> statement-breakpoint
CREATE POLICY "expenses_insert" ON "public"."expenses" FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_member()) AND "created_by" = (SELECT auth.uid()));
--> statement-breakpoint
CREATE POLICY "expenses_update" ON "public"."expenses" FOR UPDATE TO authenticated
  USING ((SELECT public.is_member())) WITH CHECK ((SELECT public.is_member()));
--> statement-breakpoint

-- Single team row
INSERT INTO "public"."team" ("id") VALUES (1) ON CONFLICT DO NOTHING;
