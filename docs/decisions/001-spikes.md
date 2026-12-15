# 001 – Phase 0 spikes

Date: 2026-12-15 · Status: done (real phone photos for OCR still to come before Phase 3 ends)

## TCGdex (`npm run spike:tcgdex`)

- 155 physical DE sets (TCG Pocket excluded), 147 of them have a printed set code
  (`abbreviation.official`). Building the index takes ~1.5 s (one request per set) → cache it.
- Lookup by printed code + number works: `PAF 110` → `sv04.5-110` Glutexo. Single requests ~70 ms.
- Only 62 of 155 sets have a unique printed total, so "total only" needs the card name to decide.
- Name search returns TCG Pocket cards; filtering via `/series/tcgp` works.
- Japanese: set id = printed code (`S9-001`), Cardmarket prices exist.
- **Pricing finding:** `trend`/`avg30` price the card's standard print, also for holo-only rares
  (Glutexo shiny rare: `trend` 12.60, `trend-holo` null). The `-holo` fields are the reverse holo
  print. → `cardmarketValue()`: normal/holo → `trend`, reverse → `trend-holo`. Spec 4.3 updated.

## OCR, stage 1 (`npm run spike:ocr`)

Test set: 6 screenshots of German cards from the official card gallery (`data/`, not in repo).
No real phone photos yet; that test is required before Phase 3 is done.

- Result: **4/6 sure, 0 wrong**, ~0.5 s per card in Node.
- The set code is white on a black box and is mostly not read; the number line is read well.
  Matching therefore uses (a) a dictionary match of known set codes, only in the text *before*
  the number, and (b) the printed total + fuzzy name score as fallback.
- Fails on full-art cards: white text with black outline on artwork (2/6). Threshold/invert
  variants did not help. → these go to stage 2.
- Real-world bug found and fixed: trailing OCR noise "Ss" was taken as set code "SS".

## Vision, stage 2 (`npm run spike:vision`)

- `claude-haiku-5-5`, effort `low`, structured output (Zod), image resized to ≤ 1024 px JPEG.
- Result: **6/6 sure**, including both full-arts; set code, number and total all correct.
- ~1 950 input + ~52 output tokens per card → **≈ $0.00022 per scan** (0.02 cent), 0.6–2.2 s.
- Decision: keep the staged pipeline (OCR first, Haiku fallback). Given the tiny cost, Phase 3 may
  also offer "always use AI" as an option if real photos show OCR is often unreliable.

## Supabase (`npm run check:supabase`)

- Connection ok with the new key format (publishable + secret key).
- Sign-up is disabled, email login enabled, 0 users so far.
- Data API root answers 401 with the public key → nothing readable without login (as intended).
- `DATABASE_URL` not set yet; needed for Drizzle migrations in Phase 2.

## Tricount (`npm run spike:tricount`)

- **Read access works**: new installation registered (~1.3 s), our tricount loaded by share
  token (~0.3 s), status `READ_WRITE`, 3 active members, 63 expenses with 3 allocations each.
- Response shapes match the reverse-engineered docs (`RegistryMembershipNonUser`, `RegistryEntry`,
  `allocations`). No balance endpoint → compute from entries (Phase 8).
- Default User-Agent `…:14.10.1:…` was accepted.
- **Write access works** (run with user consent on 2026-12-15): creating an entry first failed with
  404 "Registry … not found" – writing requires joining via `registry-synchronization` (reading
  does not). After joining (member count unchanged: 3), a 0.01 € test entry was created, was
  visible, and was deleted again. Afterwards: 63 entries, same total, same last entry as before.
- Decision: the production installation joins once during setup (Phase 8). Never use "leave"
  (`all_registry_deleted`); its effect on the shared tricount is unverified.
- Names of members are personal data → never written to the repo.
