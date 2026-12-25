/**
 * Database schema (Spec 4.5). One shared collection for the three members.
 * `added_by` / `created_by` say who did something, not who owns it.
 * Row Level Security policies live in drizzle/0001_rls.sql (custom migration).
 */
import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { CONDITIONS, SCAN_STAGES, SYNC_STATUSES, VARIANTS } from "../domain";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

/** The three people with access. user_id references auth.users (FK in 0001_rls.sql). */
export const members = pgTable("members", {
  userId: uuid("user_id").primaryKey(),
  displayName: text("display_name"),
  avatar: text("avatar"),
  tricountMemberUuid: text("tricount_member_uuid"),
  createdAt: createdAt(),
  /** Trainer profile (Spec 2.6); allowed values in lib/trainer/profile.ts */
  motto: text("motto"),
  favoriteType: text("favorite_type"),
  passColor: text("pass_color"),
  passPattern: text("pass_pattern"),
  passFrame: text("pass_frame"),
  passText: text("pass_text"),
});

/** Single row with team settings. */
export const team = pgTable(
  "team",
  {
    id: integer("id").primaryKey().default(1),
    name: text("name").notNull().default("Team PokéScan"),
    createdAt: createdAt(),
  },
  (t) => [check("team_single_row", sql`${t.id} = 1`)],
);

/** Cache of TCGdex sets incl. printed code and total (for scan matching). */
export const sets = pgTable(
  "sets",
  {
    lang: text("lang").notNull(),
    id: text("id").notNull(),
    name: text("name").notNull(),
    code: text("code"),
    totalOfficial: integer("total_official").notNull(),
    serieId: text("serie_id").notNull(),
    releaseDate: date("release_date"),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.lang, t.id] }), index("sets_code_idx").on(t.lang, t.code)],
);

/** Cache of TCGdex cards (filled on demand). */
export const cards = pgTable(
  "cards",
  {
    lang: text("lang").notNull(),
    id: text("id").notNull(),
    name: text("name").notNull(),
    setId: text("set_id").notNull(),
    setName: text("set_name").notNull(),
    localId: text("local_id").notNull(),
    setTotal: integer("set_total"),
    rarity: text("rarity"),
    category: text("category"),
    types: text("types").array(),
    hp: integer("hp"),
    imageUrl: text("image_url"),
    variants: jsonb("variants"),
    /** Latest raw Cardmarket pricing block from TCGdex */
    pricing: jsonb("pricing"),
    pricingUpdatedAt: timestamp("pricing_updated_at", { withTimezone: true }),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.lang, t.id] }), index("cards_name_idx").on(t.name)],
);

export const collectionItems = pgTable(
  "collection_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    cardLang: text("card_lang").notNull(),
    cardId: text("card_id").notNull(),
    quantity: integer("quantity").notNull().default(1),
    condition: text("condition", { enum: CONDITIONS }).notNull().default("NM"),
    variant: text("variant", { enum: VARIANTS }).notNull().default("normal"),
    purchasePriceEur: numeric("purchase_price_eur", { precision: 10, scale: 2 }),
    expenseId: uuid("expense_id"),
    notes: text("notes"),
    scanStage: text("scan_stage", { enum: SCAN_STAGES }),
    addedBy: uuid("added_by")
      .notNull()
      .references(() => members.userId),
    createdAt: createdAt(),
    updatedBy: uuid("updated_by").references(() => members.userId),
    updatedAt: updatedAt(),
  },
  (t) => [
    foreignKey({ columns: [t.cardLang, t.cardId], foreignColumns: [cards.lang, cards.id] }),
    // Same card + variant + condition = one row with a quantity (Spec 2.2 duplicates)
    uniqueIndex("collection_items_copy_uq").on(t.cardLang, t.cardId, t.variant, t.condition),
    check("collection_items_quantity_positive", sql`${t.quantity} > 0`),
    check("collection_items_lang", sql`${t.cardLang} in ('de', 'en', 'ja')`),
  ],
);

export const wishlistItems = pgTable(
  "wishlist_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    cardLang: text("card_lang").notNull(),
    cardId: text("card_id").notNull(),
    addedBy: uuid("added_by")
      .notNull()
      .references(() => members.userId),
    createdAt: createdAt(),
  },
  (t) => [
    foreignKey({ columns: [t.cardLang, t.cardId], foreignColumns: [cards.lang, cards.id] }),
    uniqueIndex("wishlist_items_card_uq").on(t.cardLang, t.cardId),
  ],
);

/**
 * The team's own photo of a card, only for cards without any official image (enforced by RLS in
 * 0007). Small JPEG as base64; goes away once an official image exists (prune_card_photos).
 */
export const cardPhotos = pgTable(
  "card_photos",
  {
    cardLang: text("card_lang").notNull(),
    cardId: text("card_id").notNull(),
    image: text("image").notNull(),
    addedBy: uuid("added_by")
      .notNull()
      .references(() => members.userId),
    updatedAt: updatedAt(),
  },
  (t) => [
    primaryKey({ columns: [t.cardLang, t.cardId] }),
    foreignKey({ columns: [t.cardLang, t.cardId], foreignColumns: [cards.lang, cards.id] }),
    check("card_photos_size", sql`length(${t.image}) <= 420000`),
  ],
);

export const priceSnapshots = pgTable(
  "price_snapshots",
  {
    cardLang: text("card_lang").notNull(),
    cardId: text("card_id").notNull(),
    date: date("date").notNull(),
    trend: numeric("trend", { precision: 10, scale: 2 }),
    trendHolo: numeric("trend_holo", { precision: 10, scale: 2 }),
    avg30: numeric("avg30", { precision: 10, scale: 2 }),
    avg30Holo: numeric("avg30_holo", { precision: 10, scale: 2 }),
    low: numeric("low", { precision: 10, scale: 2 }),
  },
  (t) => [
    primaryKey({ columns: [t.cardLang, t.cardId, t.date] }),
    foreignKey({ columns: [t.cardLang, t.cardId], foreignColumns: [cards.lang, cards.id] }),
  ],
);

export const hallOfFame = pgTable("hall_of_fame", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: createdAt(),
  totalValue: numeric("total_value", { precision: 12, scale: 2 }).notNull(),
  entries: jsonb("entries").notNull(),
});

export const expenses = pgTable("expenses", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdBy: uuid("created_by")
    .notNull()
    .references(() => members.userId),
  title: text("title").notNull(),
  amountEur: numeric("amount_eur", { precision: 10, scale: 2 }).notNull(),
  paidByMemberUuid: text("paid_by_member_uuid").notNull(),
  split: jsonb("split").notNull(),
  tricountEntryId: bigint("tricount_entry_id", { mode: "number" }),
  syncStatus: text("sync_status", { enum: SYNC_STATUSES }).notNull().default("pending"),
  createdAt: createdAt(),
});

export const achievements = pgTable("achievements", {
  key: text("key").primaryKey(),
  unlockedAt: timestamp("unlocked_at", { withTimezone: true }).notNull().defaultNow(),
  unlockedBy: uuid("unlocked_by").references(() => members.userId),
});

/** Unofficial Tricount installation + linked tricount. Service role only (no RLS policies). */
export const tricountConnection = pgTable(
  "tricount_connection",
  {
    id: integer("id").primaryKey().default(1),
    appId: text("app_id").notNull(),
    privateKey: text("private_key").notNull(),
    publicKey: text("public_key").notNull(),
    token: text("token"),
    tricountUserId: bigint("tricount_user_id", { mode: "number" }),
    registryId: bigint("registry_id", { mode: "number" }),
    shareToken: text("share_token"),
    joined: boolean("joined").notNull().default(false),
    updatedAt: updatedAt(),
  },
  (t) => [check("tricount_connection_single_row", sql`${t.id} = 1`)],
);

/** One row per recognition attempt: rate limit for the paid vision fallback (Spec 4.2). */
export const scanLog = pgTable(
  "scan_log",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    userId: uuid("user_id")
      .notNull()
      .references(() => members.userId),
    stage: text("stage", { enum: SCAN_STAGES }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("scan_log_user_day_idx").on(t.userId, t.createdAt)],
);

/** The up to three cards a member shows on the back of their trainer pass (Spec 2.6). */
export const profileFavorites = pgTable(
  "profile_favorites",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => members.userId, { onDelete: "cascade" }),
    slot: integer("slot").notNull(),
    itemId: uuid("item_id")
      .notNull()
      .references(() => collectionItems.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.slot] }),
    uniqueIndex("profile_favorites_item_uq").on(t.userId, t.itemId),
    check("profile_favorites_slot", sql`${t.slot} between 1 and 3`),
  ],
);
