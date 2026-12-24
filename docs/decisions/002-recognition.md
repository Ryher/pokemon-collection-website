# 002 – Card recognition, second version

Date: 2026-12-24 · Status: done, real phone photos still to be tested

## Problem

The first version cut two fixed strips out of the camera frame and searched for the printed set code
and number. That only works when the card fills the frame exactly. On 70 simulated phone photos
(tilted, shifted, blurred, noisy, uneven light) it got **0** right.

## Decision

1. `detectCard.ts` finds the four edges of the card, `geometry.ts` straightens it to 1000 px width.
2. `readCard.ts` reads single lines (`textLines.ts`): name, number bottom left and right, each in two
   versions. Tesseract runs in single-line mode; it did not find lines in wide strips on its own.
3. `catalog.ts` ranks **all** cards of the language by fuzzy name and number (server memory, 12 h).
4. `fingerprint.ts` compares the photo with the pictures of the best hits, `decide.ts` accepts a card
   only when text and picture agree and no other hit is close. Otherwise: more readings, then Claude.

The set code is no longer needed: it is tiny, white on black, and was rarely read.

## Result

| Test | Sure and right | Sent to the AI | Wrong |
|---|---|---|---|
| Tuning photos, two sets of 80 | 73 / 76 | 7 / 4 | 0 |
| Photos never seen while tuning (seed 99, 120) | 119 | 1 | 0 |
| Images in `data/` (6) | 6 | 0 | 0 |

1–3.5 s per card in a phone-sized Chromium. **Limit:** the photos are simulated from official
images (`scripts/scan-photos.ts`). Sleeves, strong glare and fingers over the text are not covered,
so a test with real photos is still open: put them into `fixtures/private/` and run
`npm run scan:check -- fixtures/private`.
