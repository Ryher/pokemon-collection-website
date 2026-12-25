# CLAUDE.md – PokéScan

Pokémon card scanner and collection website with a UI styled after the Pokémon Black/White menus.
Used by exactly 3 friends who share ONE collection (each has their own login; `added_by` records who added a card).
Cards are ~99 % German, some Japanese and English.
- **What** to build: [Spec.md](Spec.md) (source of truth)
- **Order of work:** [plan.md](plan.md) (phases with checkboxes)
- **Repo:** https://github.com/Ryher/pokemon-collection-website (`main` = production, auto-deployed by Vercel)

## Working rules

- Before starting a task, find the matching phase and checkbox in `plan.md`. Tick it off only when the task is implemented **and** verified (tests, or seen in the browser).
- Do not start a later phase while an earlier phase has open "Fertig, wenn" criteria, unless the user asks.
- Changes to scope or decisions go into `Spec.md` (or `docs/decisions/NNN-title.md` for technical decisions), never only in chat.
- UI text is **German**. Code, identifiers, comments and commit messages are **English**.
- Talk to the user in German.

## Stack

Next.js 16 (App Router) + TypeScript · CSS Modules + CSS variables · Supabase (Postgres, email + password auth) · Drizzle ORM · TCGdex API (card data + Cardmarket prices) · Tesseract.js (in-browser OCR) with Claude Vision as fallback · unofficial Tricount HTTP API · GitHub (repo + Actions CI) → Vercel (hosting + cron) · Vitest + Playwright.

Out of scope for now (Spec 2.8): price alerts, trade list, booster stats, PWA/offline, sounds, graded cards, own recognition model. Do not build these unless the user asks.

**Next.js 16 differs from older versions** (e.g. middleware is now `proxy.ts`). Read [AGENTS.md](AGENTS.md) and the bundled docs in `node_modules/next/dist/docs/` before writing Next code.

## Commands

Node.js ≥ 24 (installed: 26). On this Windows machine Node may be missing from the Bash PATH: prefix with `export PATH="/c/Program Files/nodejs:$PATH";`.

```
npm run dev            # local dev server
npm run build          # production build
npm run lint           # eslint
npm run typecheck      # next typegen + tsc
npm test               # vitest (unit tests next to the code: *.test.ts)
npm run format         # prettier
npm run secrets:check  # secretlint over the repo
npm run spike:tcgdex   # Phase 0 spike, writes scripts/out/sets-de.json
npm run scan:photos    # recognition on simulated phone photos: -- <seed> <count>
npm run scan:check     # recognition on a folder of photos: -- <folder> [--camera]
npm run spike:vision   # Claude Vision on data/ (costs money, needs ANTHROPIC_API_KEY)
npm run spike:tricount # read-only tricount check (--write-test only with user consent)
npm run db:generate    # drizzle-kit generate (custom SQL: --custom), migrations in drizzle/
npm run db:migrate     # apply migrations (needs DATABASE_URL = postgresql://…)
npm run setup:members  # every Supabase auth user becomes a member
npm run check:rls      # live check: nothing readable without login
npm run test:e2e       # Playwright against `next dev` (port 3300)
```

Database tests: `lib/db/migrations.test.ts` applies every migration from the drizzle journal to PGlite with a Supabase stub (roles, `auth.uid()`) and checks the RLS rules. Add a test there for every new table, policy or SQL function.

UI without a database: dev-only previews with invented data live under `/styleguide/*` (public only under `next dev`, see `lib/auth/paths.ts`; fixtures in `lib/fixtures.ts`). Keep page components thin (data loading) and render presentational components there.

Supabase returns at most 1 000 rows per request: use `fetchAll` (`lib/supabase/fetchAll.ts`) for lists that can grow.

Pre-commit hook (husky + lint-staged) runs secretlint and prettier on staged files. CI (GitHub Actions) runs gitleaks, lint, typecheck, tests and build.

Camera access needs HTTPS (or `localhost`). To test on a phone, use `next dev --experimental-https` or the Vercel preview deployment.

## Project structure (target)

```
app/                    routes (/, /scanner, /pokedex, /showroom, /trainer, /kasse, /optionen)
app/api/                server routes (scan, cards, collection, cron, expenses)
components/ui/          design system: PixelText, MenuTile, StatusBar, TextBox, PartySlot, …
components/<feature>/   feature components
lib/tcgdex/             TCGdex client + mapping to our own types
lib/scan/               card detection, OCR lines, catalog match, picture comparison, vision fallback
lib/tricount/           unofficial Tricount client, balance calculation
lib/db/                 drizzle schema, queries
lib/collection/         collection queries, set progress, afterChange.ts (hall of fame + badges after every change)
lib/trainer/            profiles (own pass per member), badge rules and statistics
lib/apiClient.ts        api(): use it for every browser request to our own API (never throws, German messages)
styles/tokens.css       color palette and spacing tokens
public/icons/           self-made pixel icons (SVG)
scripts/                spikes and one-off scripts (output in scripts/out/, gitignored)
docs/decisions/         short decision records (001-spikes.md: recognition + pricing findings)
data/                   private test images (gitignored)
```

## Design rules (important)

- **As close as possible to the reference screens, but self-drawn:** the user keeps screenshots of Pokémon Black/White 2 in `design/` (gitignored, private: never commit or edit). Match their colors, proportions and patterns (Spec 3.1 maps screens to pages). Do not use sprites, fonts, music or other assets from the games: draw all icons, avatars, patterns and sounds yourself. Card images from the TCGdex API are fine.
- Use only the tokens in `styles/tokens.css` (measured from the screenshots). No hard-coded hex values in components.
- All screens are dark or colored, so default text is `--text` (white, grey hard shadow); on white/paper use `--ink`. Pick the background with `<Screen variant>` (menu, title, dex, info, hall, pass, bag, options).
- Font: Handjet for everything (`--font-display`, weight 500), plus our one-glyph font for an open zero (`app/fonts/`). It is narrow: 22–28 px for normal text, never below 17 px.
- Buttons: `PixelButton` (hexagon; `variant="slab"` for the title screen). Links that look like buttons: `composes: neutral from "…/ui/forms.module.css"` (`default` is not a valid name there).
- Clipped shapes (`clip-path`) go on pseudo elements, so the focus ring stays visible.
- Building blocks live in `components/ui/` (see `/styleguide`). Every page renders `<Screen>` in its `page.tsx` (not a layout) so the slide transition works; forward links use `transitionTypes={["nav-forward"]}`, back links `["nav-back"]`.
- Menu icons are 36×36 maps with three tones (`x` line, `o` half tone, `k` body), bar and button symbols small maps in `components/icons/pixelIcons.ts` (test checks size and pixels); use `PixelGlyph` instead of symbol characters. `npx tsx scripts/app-icon.ts` redraws the browser and home screen icon from the camera.
- Hall of fame backdrop: one motif per energy type (`lib/showroom/hallKind.ts`, `HallBackdrop.tsx`), always the same blues (`--hall-*`).
- Trainer pass designs: patterns and frames are pixel maps drawn in code (`lib/trainer/passArt.ts`, `pixelCanvas.ts`) and inked with tokens through CSS masks (`components/trainer/PassArt.tsx`). Patterns use only the two darker tones of the pass color, so every text color stays readable (`passArt.test.ts`).
- Check UI changes visually: `npm run build && npx next start -p 3100`, then `npx tsx scripts/screenshots.ts http://localhost:3100` (phone + desktop PNGs in `scripts/out/shots/`). Stop the server afterwards (find it by port 3100).
- Every interactive screen must work with the keyboard (arrows / Enter / Escape) and touch.
- Respect `prefers-reduced-motion` in every animation.
- Mobile first. Check every screen at 375 px width and on desktop.

## External APIs

- **TCGdex:** no key needed. `/v2/de/...`, `/v2/en/...`, `/v2/ja/...`. A card is identified by `{setId}-{localId}` (e.g. `sv02-001`). Printed set codes (e.g. `PAL`) map to set ids via `abbreviation.official` on the full set object (the `/sets` list does not include it, so build and cache the mapping). Japanese set ids equal the printed code (e.g. `S9`). About a quarter of the German cards have no `image`: `getCard` and `withEnglishImages()` fill it from the English data; show cards with `components/ui/CardImage.tsx`. Name search also returns TCG Pocket cards (serie `tcgp`, sets like `A1`): always filter them out. Prices are in `card.pricing.cardmarket` and may be `null`. `trend`/`avg30` price the card's standard print (also holo-only rares); `trend-holo`/`avg30-holo` are the REVERSE holo print. Always use `cardmarketValue()` from `lib/tcgdex`; render `null` as "—" and leave it out of rankings. A copy is worth `avg30` (fallback `trend`) times an estimated condition factor: `cardmarketValue(card, variant, condition)`. The SQL functions `condition_factor`/`copy_value` must compute the same (tested in `lib/db/migrations.test.ts`).
- **Recognition** (`docs/decisions/002-recognition.md`): find and straighten the card, OCR (Tesseract.js, `deu+eng`), fuzzy match against all cards, compare pictures (`lib/scan/decide.ts`). After every change there run `npm run scan:photos` (goal: 0 wrong). OCR first, Claude Vision only as fallback (and directly for Japanese cards). Vision runs server-side only (`ANTHROPIC_API_KEY`), model from `VISION_MODEL` (default `claude-haiku-5-5`). Validate model output with Zod. The user confirms every match.
- **Tricount:** there is **no official API**. We use the unofficial, reverse-engineered HTTP API (`https://api.tricount.bunq.com`, documented by the MIT project `elrandar/tricount-api`), implemented as our own TS client in `lib/tricount/`. The share token gives write access to the real shared tricount: keep it and all credentials server-side only. Never create test entries in the real tricount without deleting them again, and never edit or delete entries the app did not create. If the API breaks, show a clear error, queue expenses, and keep the rest of the app working. The User-Agent version is configurable via `TRICOUNT_USER_AGENT`.

## Security

The website is public on the internet and the repo may be public. Treat both accordingly (Spec 4.7 / 4.8):

- **Never commit** secrets (`.env*` except `.env.example`, API keys, Supabase service key, `CRON_SECRET`, Tricount credentials or share link), personal data (emails, real names), collection data, exports, DB dumps, scan photos or Tricount data. Real test photos go in the gitignored `fixtures/private/`. `.env.example` holds placeholders only. Production secrets live in Vercel env vars.
- Before every commit, check the staged diff for the above; gitleaks runs as pre-commit hook and in CI. If a secret was ever committed, tell the user to rotate it immediately.
- **Everything behind login:** Supabase Auth with email + password, sign-up disabled, the 3 accounts exist only in Supabase. `proxy.ts` (Next 16 name for middleware) redirects every page and API route without a session to `/login` (exceptions: `/login`, static assets, cron route with `CRON_SECRET`). Server routes additionally check that the user is in `members`.
- Supabase RLS on every table: read/write only for authenticated users listed in `members`; nothing for `anon`. `tricount_connection` is service-role only. Use the service role only in cron jobs and Tricount routes.
- Personal config (team name, members) lives in the database, not in code.
- Commit/push only when the user asks; stage explicit paths (never `git add -A`: the user keeps private files next to the code); work on a branch for larger changes (Vercel builds a preview per PR).
- Rate-limit `/api/scan`. Discard scan images after recognition. Only exception: `card_photos` keeps the photo of an added card that has no official image (Spec D11, enforced by RLS).
- Protect cron routes with `CRON_SECRET`.

## Definition of done (per task)

1. Types compile, lint passes, relevant tests pass.
2. Seen working in the browser (for UI: mobile width + desktop).
3. Checkbox in `plan.md` ticked; `Spec.md` updated if behaviour changed.
