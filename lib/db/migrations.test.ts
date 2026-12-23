/**
 * Applies drizzle/*.sql to an in-memory Postgres (PGlite) that mimics Supabase
 * (roles, auth.uid(), permissive default grants) and checks the RLS rules of Spec 4.7.
 */
import { PGlite, type Transaction } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";

const MEMBER_A = "11111111-1111-1111-1111-111111111111";
const MEMBER_B = "22222222-2222-2222-2222-222222222222";
const STRANGER = "33333333-3333-3333-3333-333333333333";

const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  grant usage on schema public to anon, authenticated, service_role;
  -- Worst case of both Supabase defaults: older projects grant everything on new tables to the
  -- API roles (must be revoked), newer ones grant nothing to the service role (must be granted).
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
`;

let db: PGlite;

function migrationStatements(file: string): string[] {
  return readFileSync(`drizzle/${file}`, "utf8")
    .split("--> statement-breakpoint")
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Runs fn as an API role (like PostgREST does) and rolls back afterwards. */
async function as<T>(
  role: "anon" | "authenticated" | "service_role",
  userId: string | null,
  fn: (tx: Transaction) => Promise<T>,
): Promise<T> {
  let result!: T;
  await db
    .transaction(async (tx) => {
      await tx.exec(`set local role ${role}`);
      await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userId ?? ""]);
      result = await fn(tx);
      await tx.rollback();
    })
    .catch((e) => {
      if (!String(e).includes("rollback")) throw e;
    });
  return result;
}

/** Like `as`, but returns the error message (or "ok"). */
async function attempt(
  role: "anon" | "authenticated" | "service_role",
  userId: string | null,
  sql: string,
  params: unknown[] = [],
): Promise<string> {
  try {
    await as(role, userId, (tx) => tx.query(sql, params));
    return "ok";
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_STUB);
  // every migration, in the order drizzle applies them
  const journal = JSON.parse(readFileSync("drizzle/meta/_journal.json", "utf8")) as {
    entries: { tag: string }[];
  };
  for (const file of journal.entries.map((e) => `${e.tag}.sql`)) {
    for (const stmt of migrationStatements(file)) await db.exec(stmt);
  }
  // fixtures (as superuser, like setup-members / the card cache)
  await db.exec(`
    insert into auth.users (id) values ('${MEMBER_A}'), ('${MEMBER_B}'), ('${STRANGER}');
    insert into members (user_id) values ('${MEMBER_A}'), ('${MEMBER_B}');
    insert into cards (lang, id, name, set_id, set_name, local_id)
      values ('de', 'sv04.5-110', 'Glutexo', 'sv04.5', 'Paldeas Schicksale', '110');
    insert into collection_items (card_lang, card_id, added_by)
      values ('de', 'sv04.5-110', '${MEMBER_B}');
  `);
}, 60_000);

describe("migrations", () => {
  it("enable RLS on every public table", async () => {
    const { rows } = await db.query<{ relname: string; relrowsecurity: boolean }>(
      `select c.relname, c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind = 'r'`,
    );
    expect(rows.length).toBe(13);
    expect(rows.filter((r) => !r.relrowsecurity)).toEqual([]);
  });

  it("create the single team row", async () => {
    const { rows } = await db.query(`select id, name from team`);
    expect(rows).toEqual([{ id: 1, name: "Team PokéScan" }]);
  });
});

describe("anon (public key, no login)", () => {
  it("cannot read any table", async () => {
    for (const table of ["collection_items", "members", "cards", "tricount_connection"]) {
      expect(await attempt("anon", null, `select * from ${table}`)).toMatch(/permission denied/);
    }
  });

  it("cannot write and cannot call is_member()", async () => {
    expect(
      await attempt(
        "anon",
        null,
        `insert into collection_items (card_lang, card_id, added_by) values ('de','sv04.5-110',$1)`,
        [MEMBER_A],
      ),
    ).toMatch(/permission denied/);
    expect(await attempt("anon", null, `select public.is_member()`)).toMatch(/permission denied/);
  });
});

describe("logged in, but not a member", () => {
  it("sees nothing and cannot add cards", async () => {
    const rows = await as(
      "authenticated",
      STRANGER,
      async (tx) => (await tx.query(`select * from collection_items`)).rows,
    );
    expect(rows).toEqual([]);
    expect(
      await attempt(
        "authenticated",
        STRANGER,
        `insert into collection_items (card_lang, card_id) values ('de','sv04.5-110')`,
      ),
    ).toMatch(/row-level security/);
  });
});

describe("member", () => {
  it("sees the shared collection (also cards added by others)", async () => {
    const rows = await as(
      "authenticated",
      MEMBER_A,
      async (tx) =>
        (await tx.query<{ added_by: string }>(`select added_by from collection_items`)).rows,
    );
    expect(rows).toEqual([{ added_by: MEMBER_B }]);
  });

  it("adds a card; added_by defaults to the user and cannot be faked", async () => {
    const added = await as("authenticated", MEMBER_A, async (tx) => {
      const { rows } = await tx.query<{ added_by: string }>(
        `insert into collection_items (card_lang, card_id, variant) values ('de','sv04.5-110','holo') returning added_by`,
      );
      return rows[0].added_by;
    });
    expect(added).toBe(MEMBER_A);
    expect(
      await attempt(
        "authenticated",
        MEMBER_A,
        `insert into collection_items (card_lang, card_id, variant, added_by) values ('de','sv04.5-110','reverse',$1)`,
        [MEMBER_B],
      ),
    ).toMatch(/row-level security/);
  });

  it("edits and deletes; updated_by is set automatically", async () => {
    const result = await as("authenticated", MEMBER_A, async (tx) => {
      const upd = await tx.query<{ quantity: number; updated_by: string }>(
        `update collection_items set quantity = 3 returning quantity, updated_by`,
      );
      const del = await tx.query(`delete from collection_items returning id`);
      return { upd: upd.rows[0], deleted: del.rows.length };
    });
    expect(result.upd).toEqual({ quantity: 3, updated_by: MEMBER_A });
    expect(result.deleted).toBe(1);
  });

  it("cannot store the same card/variant/condition twice", async () => {
    expect(
      await attempt(
        "authenticated",
        MEMBER_A,
        `insert into collection_items (card_lang, card_id) values ('de','sv04.5-110')`,
      ),
    ).toMatch(/duplicate key|collection_items_copy_uq/);
  });

  it("cannot read Tricount credentials or write price snapshots", async () => {
    expect(await attempt("authenticated", MEMBER_A, `select * from tricount_connection`)).toMatch(
      /permission denied/,
    );
    expect(
      await attempt(
        "authenticated",
        MEMBER_A,
        `insert into price_snapshots (card_lang, card_id, date) values ('de','sv04.5-110', current_date)`,
      ),
    ).toMatch(/permission denied/);
  });

  it("edits only their own profile, and only name/avatar/tricount fields", async () => {
    const own = await as(
      "authenticated",
      MEMBER_A,
      async (tx) =>
        (
          await tx.query(
            `update members set display_name = 'A' where user_id = $1 returning user_id`,
            [MEMBER_A],
          )
        ).rows.length,
    );
    const other = await as(
      "authenticated",
      MEMBER_A,
      async (tx) =>
        (
          await tx.query(
            `update members set display_name = 'X' where user_id = $1 returning user_id`,
            [MEMBER_B],
          )
        ).rows.length,
    );
    expect(own).toBe(1);
    expect(other).toBe(0);
    expect(
      await attempt(
        "authenticated",
        MEMBER_A,
        `update members set user_id = $1 where user_id = $2`,
        [STRANGER, MEMBER_A],
      ),
    ).toMatch(/permission denied/);
  });
});

describe("series scan batch (add_collection_items)", () => {
  const batch = JSON.stringify([
    { card_lang: "de", card_id: "sv04.5-110", variant: "reverse", quantity: 1 },
    { card_lang: "de", card_id: "sv04.5-110", variant: "reverse", quantity: 2 },
  ]);

  it("sums duplicates inside one batch and on conflict", async () => {
    const quantities = await as("authenticated", MEMBER_A, async (tx) => {
      const first = await tx.query<{ quantity: number }>(
        `select quantity from add_collection_items($1::jsonb, 'NM', 'ocr')`,
        [batch],
      );
      const second = await tx.query<{ quantity: number; added_by: string }>(
        `select quantity, added_by from add_collection_items($1::jsonb, 'NM', 'ocr')`,
        [batch],
      );
      return [first.rows[0].quantity, second.rows[0].quantity, second.rows[0].added_by];
    });
    expect(quantities).toEqual([3, 6, MEMBER_A]);
  });

  it("is not callable without login and adds nothing for non-members", async () => {
    expect(await attempt("anon", null, `select add_collection_items($1::jsonb)`, [batch])).toMatch(
      /permission denied/,
    );
    expect(
      await attempt("authenticated", STRANGER, `select add_collection_items($1::jsonb)`, [batch]),
    ).toMatch(/row-level security/);
  });
});

describe("scan_log", () => {
  it("members log their own scans only", async () => {
    expect(
      await attempt("authenticated", MEMBER_A, `insert into scan_log (stage) values ('vision')`),
    ).toBe("ok");
    expect(
      await attempt(
        "authenticated",
        MEMBER_A,
        `insert into scan_log (user_id, stage) values ($1, 'vision')`,
        [MEMBER_B],
      ),
    ).toMatch(/row-level security/);
    expect(await attempt("anon", null, `select * from scan_log`)).toMatch(/permission denied/);
  });
});

describe("price functions", () => {
  it("compute the 30-day trend per copy and the value history", async () => {
    await db.exec(`
      insert into price_snapshots (card_lang, card_id, date, trend, trend_holo) values
        ('de','sv04.5-110', current_date - 20, 10, 2),
        ('de','sv04.5-110', current_date - 5, 11, 2.5),
        ('de','sv04.5-110', current_date, 12.5, 3),
        ('de','sv04.5-110', current_date - 60, 1, 1);
    `);
    const result = await as("authenticated", MEMBER_A, async (tx) => {
      // existing copy (normal, by B) + a reverse copy, so both price columns are used
      await tx.query(
        `insert into collection_items (card_lang, card_id, variant, quantity) values ('de','sv04.5-110','reverse',2)`,
      );
      const trends = await tx.query<{ change_pct: string }>(
        `select change_pct from price_trends(30) order by change_pct`,
      );
      const history = await tx.query<{ day: string; value: string }>(
        `select day::text, value from collection_value_history(30) order by day`,
      );
      return {
        trends: trends.rows.map((r) => Number(r.change_pct)),
        history: history.rows.map((r) => Number(r.value)),
      };
    });
    // normal: 10 -> 12.5 = +25 %, reverse: 2 -> 3 = +50 %
    expect(result.trends).toEqual([25, 50]);
    // 1×normal + 2×reverse per day: 10+4, 11+5, 12.5+6
    expect(result.history).toEqual([14, 16, 18.5]);
  });

  it("are not callable without login", async () => {
    expect(await attempt("anon", null, `select * from price_trends(30)`)).toMatch(
      /permission denied/,
    );
  });
});

describe("purchase prices and value history (0005)", () => {
  const add = (tx: Transaction, quantity: number, price: number | null) =>
    tx.query<{ quantity: number; purchase_price_eur: string | null }>(
      `select quantity, purchase_price_eur from add_collection_items($1::jsonb)`,
      [
        JSON.stringify([
          {
            card_lang: "de",
            card_id: "sv04.5-110",
            variant: "reverse",
            quantity,
            purchase_price_eur: price,
          },
        ]),
      ],
    );

  it("averages the purchase price over all copies instead of dropping it", async () => {
    const rows = await as("authenticated", MEMBER_A, async (tx) => {
      const first = await add(tx, 1, 4);
      const second = await add(tx, 3, 2); // (1×4 + 3×2) / 4
      const third = await add(tx, 1, null); // unknown price keeps the average
      return [first, second, third].map((r) => [
        r.rows[0].quantity,
        Number(r.rows[0].purchase_price_eur),
      ]);
    });
    expect(rows).toEqual([
      [1, 4],
      [4, 2.5],
      [5, 2.5],
    ]);
  });

  it("a newly added card or a missing day does not look like a price change", async () => {
    await db.exec(`
      insert into cards (lang, id, name, set_id, set_name, local_id) values
        ('de', 'sv02-001', 'Hoppspross', 'sv02', 'Entwicklungen in Paldea', '001');
      -- only today: the card was added today
      insert into price_snapshots (card_lang, card_id, date, trend) values
        ('de','sv02-001', current_date, 100);
    `);
    const history = await as("authenticated", MEMBER_A, async (tx) => {
      await tx.query(`insert into collection_items (card_lang, card_id) values ('de','sv02-001')`);
      const { rows } = await tx.query<{ value: string }>(
        `select value from collection_value_history(30) order by day`,
      );
      return rows.map((r) => Number(r.value));
    });
    // existing card: 10 → 11 → 12.5; the new one counts 100 on every day
    expect(history).toEqual([110, 111, 112.5]);

    await db.exec(`update price_snapshots set trend = null, trend_holo = null
                   where card_id = 'sv04.5-110' and date = current_date - 5`);
    const gap = await as("authenticated", MEMBER_A, async (tx) => {
      const { rows } = await tx.query<{ value: string }>(
        `select value from collection_value_history(30) order by day`,
      );
      return rows.map((r) => Number(r.value));
    });
    expect(gap).toEqual([10, 10, 12.5]);
  });
});

describe("service role (cron, Tricount, setup)", () => {
  it("can read and write every table", async () => {
    const { rows } = await db.query<{ t: string; ok: boolean }>(`
      select c.relname as t,
        has_table_privilege('service_role', c.oid, 'select')
        and has_table_privilege('service_role', c.oid, 'insert')
        and has_table_privilege('service_role', c.oid, 'update')
        and has_table_privilege('service_role', c.oid, 'delete') as ok
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r'`);
    expect(rows.length).toBeGreaterThan(10);
    expect(rows.filter((r) => !r.ok)).toEqual([]);
    expect(await attempt("service_role", null, "select * from tricount_connection")).toBe("ok");
  });

  it("does not open anything for visitors without login", async () => {
    expect(await attempt("anon", null, "select * from members")).toMatch(/permission denied/);
    expect(await attempt("authenticated", MEMBER_A, "select * from tricount_connection")).toMatch(
      /permission denied/,
    );
  });
});

describe("own card photos (0007)", () => {
  const put = `insert into card_photos (card_lang, card_id, image) values ('de', $1, 'AAAA')
               on conflict (card_lang, card_id) do update set image = excluded.image, added_by = excluded.added_by`;
  beforeAll(async () => {
    await db.exec(`
      insert into cards (lang, id, name, set_id, set_name, local_id, image_url) values
        ('de', 'pic-1', 'Mit Bild', 'pic', 'Test', '1', 'https://example.org/1'),
        ('de', 'pic-2', 'Ohne Bild', 'pic', 'Test', '2', null),
        ('de', 'pic-3', 'Ohne Bild, nicht gesammelt', 'pic', 'Test', '3', null);
    `);
  });

  it("are accepted only for cards without official image, and replaceable by any member", async () => {
    expect(await attempt("authenticated", MEMBER_A, put, ["pic-2"])).toBe("ok");
    expect(await attempt("authenticated", MEMBER_A, put, ["pic-1"])).toMatch(/row-level security/);
    await db.query(
      `insert into card_photos (card_lang, card_id, image, added_by) values ('de','pic-2','BBBB',$1)`,
      [MEMBER_B],
    );
    expect(await attempt("authenticated", MEMBER_A, put, ["pic-2"])).toBe("ok");
    await db.exec(`delete from card_photos`);
  });

  it("are invisible without membership", async () => {
    expect(await attempt("anon", null, `select * from card_photos`)).toMatch(/permission denied/);
    expect(await attempt("authenticated", STRANGER, put, ["pic-2"])).toMatch(/row-level security/);
  });

  it("are pruned when not needed any more, only by the service role", async () => {
    const left = await as("service_role", null, async (tx) => {
      await tx.query(
        `insert into card_photos (card_lang, card_id, image, added_by)
         select 'de', id, 'AAAA', $1 from cards where id like 'pic-%'`,
        [MEMBER_A],
      );
      await tx.query(
        `insert into collection_items (card_lang, card_id, added_by)
         select 'de', id, $1 from cards where id in ('pic-1', 'pic-2')`,
        [MEMBER_A],
      );
      const pruned = await tx.query<{ n: number }>(`select prune_card_photos() as n`);
      const rows = await tx.query<{ card_id: string }>(`select card_id from card_photos`);
      return [pruned.rows[0].n, rows.rows.map((r) => r.card_id)];
    });
    // pic-1 has an official image, pic-3 is not in the collection
    expect(left).toEqual([2, ["pic-2"]]);
    expect(await attempt("authenticated", MEMBER_A, `select prune_card_photos()`)).toMatch(
      /permission denied/,
    );
  });
});
