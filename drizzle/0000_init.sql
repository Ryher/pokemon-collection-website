CREATE TABLE "achievements" (
	"key" text PRIMARY KEY NOT NULL,
	"unlocked_at" timestamp with time zone DEFAULT now() NOT NULL,
	"unlocked_by" uuid
);
--> statement-breakpoint
CREATE TABLE "cards" (
	"lang" text NOT NULL,
	"id" text NOT NULL,
	"name" text NOT NULL,
	"set_id" text NOT NULL,
	"set_name" text NOT NULL,
	"local_id" text NOT NULL,
	"set_total" integer,
	"rarity" text,
	"category" text,
	"types" text[],
	"hp" integer,
	"image_url" text,
	"variants" jsonb,
	"pricing" jsonb,
	"pricing_updated_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cards_lang_id_pk" PRIMARY KEY("lang","id")
);
--> statement-breakpoint
CREATE TABLE "collection_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"card_lang" text NOT NULL,
	"card_id" text NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"condition" text DEFAULT 'NM' NOT NULL,
	"variant" text DEFAULT 'normal' NOT NULL,
	"purchase_price_eur" numeric(10, 2),
	"expense_id" uuid,
	"notes" text,
	"scan_stage" text,
	"added_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "collection_items_quantity_positive" CHECK ("collection_items"."quantity" > 0),
	CONSTRAINT "collection_items_lang" CHECK ("collection_items"."card_lang" in ('de', 'en', 'ja'))
);
--> statement-breakpoint
CREATE TABLE "expenses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_by" uuid NOT NULL,
	"title" text NOT NULL,
	"amount_eur" numeric(10, 2) NOT NULL,
	"paid_by_member_uuid" text NOT NULL,
	"split" jsonb NOT NULL,
	"tricount_entry_id" bigint,
	"sync_status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hall_of_fame" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"total_value" numeric(12, 2) NOT NULL,
	"entries" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "members" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"display_name" text,
	"avatar" text,
	"tricount_member_uuid" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "price_snapshots" (
	"card_lang" text NOT NULL,
	"card_id" text NOT NULL,
	"date" date NOT NULL,
	"trend" numeric(10, 2),
	"trend_holo" numeric(10, 2),
	"avg30" numeric(10, 2),
	"avg30_holo" numeric(10, 2),
	"low" numeric(10, 2),
	CONSTRAINT "price_snapshots_card_lang_card_id_date_pk" PRIMARY KEY("card_lang","card_id","date")
);
--> statement-breakpoint
CREATE TABLE "sets" (
	"lang" text NOT NULL,
	"id" text NOT NULL,
	"name" text NOT NULL,
	"code" text,
	"total_official" integer NOT NULL,
	"serie_id" text NOT NULL,
	"release_date" date,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sets_lang_id_pk" PRIMARY KEY("lang","id")
);
--> statement-breakpoint
CREATE TABLE "team" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"name" text DEFAULT 'Team PokéScan' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "team_single_row" CHECK ("team"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE "tricount_connection" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"app_id" text NOT NULL,
	"private_key" text NOT NULL,
	"public_key" text NOT NULL,
	"token" text,
	"tricount_user_id" bigint,
	"registry_id" bigint,
	"share_token" text,
	"joined" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tricount_connection_single_row" CHECK ("tricount_connection"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE "wishlist_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"card_lang" text NOT NULL,
	"card_id" text NOT NULL,
	"added_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "achievements" ADD CONSTRAINT "achievements_unlocked_by_members_user_id_fk" FOREIGN KEY ("unlocked_by") REFERENCES "public"."members"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_items" ADD CONSTRAINT "collection_items_added_by_members_user_id_fk" FOREIGN KEY ("added_by") REFERENCES "public"."members"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_items" ADD CONSTRAINT "collection_items_updated_by_members_user_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."members"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_items" ADD CONSTRAINT "collection_items_card_lang_card_id_cards_lang_id_fk" FOREIGN KEY ("card_lang","card_id") REFERENCES "public"."cards"("lang","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_created_by_members_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."members"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_snapshots" ADD CONSTRAINT "price_snapshots_card_lang_card_id_cards_lang_id_fk" FOREIGN KEY ("card_lang","card_id") REFERENCES "public"."cards"("lang","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wishlist_items" ADD CONSTRAINT "wishlist_items_added_by_members_user_id_fk" FOREIGN KEY ("added_by") REFERENCES "public"."members"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wishlist_items" ADD CONSTRAINT "wishlist_items_card_lang_card_id_cards_lang_id_fk" FOREIGN KEY ("card_lang","card_id") REFERENCES "public"."cards"("lang","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "cards_name_idx" ON "cards" USING btree ("name");--> statement-breakpoint
CREATE UNIQUE INDEX "collection_items_copy_uq" ON "collection_items" USING btree ("card_lang","card_id","variant","condition");--> statement-breakpoint
CREATE INDEX "sets_code_idx" ON "sets" USING btree ("lang","code");--> statement-breakpoint
CREATE UNIQUE INDEX "wishlist_items_card_uq" ON "wishlist_items" USING btree ("card_lang","card_id");