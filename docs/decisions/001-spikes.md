# 001 – Phase 0 spikes

Date: 2026-12-15 · Status: TCGdex, OCR and Vision done; Tricount open (needs share link)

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

## Tricount

Open: needs the share link in `.env.local` (`TRICOUNT_SHARE_LINK`). The spike will register an
installation, read the tricount, and create + delete one test entry – only after the user agrees.
