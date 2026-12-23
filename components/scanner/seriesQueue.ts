import { VARIANTS, type Variant } from "@/lib/domain";
import type { ScanCandidate, ScanOutcome } from "@/lib/scan/types";

/** One captured card in a series scan. */
export interface QueueItem {
  id: string;
  status: "pending" | "sure" | "unsure" | "none";
  /** Small preview, kept in memory only (never stored, Spec 4.7) */
  thumb?: string;
  /** Photo for a card without official image: stored when the card is added */
  photo?: string;
  /** Live status while pending, e.g. "Claude KI wird gefragt …" */
  running?: string | null;
  result?: ScanOutcome;
  /** Index into result.candidates, or null = do not add */
  chosenIndex: number | null;
  variant: Variant;
}

export const QUEUE_STORAGE_KEY = "pokescan:series-queue";

export function chosenCandidate(item: QueueItem): ScanCandidate | undefined {
  return item.chosenIndex === null ? undefined : item.result?.candidates[item.chosenIndex];
}

/** Prints to offer for a candidate (older stored queues have none: offer all). */
export function variantsOf(candidate: ScanCandidate | undefined): Variant[] {
  return candidate?.variants?.length ? candidate.variants : [...VARIANTS];
}

/** Chooses a candidate and the print it exists in: a holo-only rare must not be saved as "normal". */
export function choose(item: QueueItem, chosenIndex: number | null): QueueItem {
  const next = { ...item, chosenIndex };
  const variants = variantsOf(chosenCandidate(next));
  return { ...next, variant: variants.includes("normal") ? "normal" : variants[0] };
}

/** Applies a recognition result: pre-select the best candidate when the match is sure. */
export function withResult(item: QueueItem, result: ScanOutcome): QueueItem {
  const status = result.verdict;
  const preselect =
    status === "sure" || (status === "unsure" && result.candidates.length === 1) ? 0 : null;
  return choose({ ...item, status, result, running: null }, preselect);
}

/** Photos to store: one per chosen card that has no official image (Spec D11). */
export function photosToSave(items: QueueItem[]) {
  const photos = new Map<string, { lang: ScanCandidate["lang"]; id: string; photo: string }>();
  for (const item of items) {
    const c = chosenCandidate(item);
    if (c && !c.imageUrl && item.photo)
      photos.set(`${c.lang}:${c.id}`, { lang: c.lang, id: c.id, photo: item.photo });
  }
  return [...photos.values()];
}

/** The batch API takes at most this many cards; a whole display is sent in several parts. */
export const BATCH_SIZE = 50;

/** Splits cards and the total price into batches; the price shares follow the card counts. */
export function toBatches<T>(items: T[], totalPriceEur: number | null, size = BATCH_SIZE) {
  const batches: { items: T[]; totalPriceEur: number | null }[] = [];
  for (let i = 0; i < items.length; i += size) {
    const part = items.slice(i, i + size);
    batches.push({
      items: part,
      totalPriceEur:
        totalPriceEur === null
          ? null
          : Math.round(((totalPriceEur * part.length) / items.length) * 100) / 100,
    });
  }
  return batches;
}

/** For localStorage: no photos, and unfinished scans cannot be resumed. */
export function serializeQueue(items: QueueItem[]): string {
  return JSON.stringify(
    items
      .filter((i) => i.status !== "pending")
      .map((i) => {
        const copy = { ...i };
        delete copy.thumb;
        delete copy.photo;
        return copy;
      }),
  );
}

export function deserializeQueue(raw: string | null): QueueItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QueueItem[]) : [];
  } catch {
    return [];
  }
}

export function queueCounts(items: QueueItem[]) {
  return {
    total: items.length,
    pending: items.filter((i) => i.status === "pending").length,
    ready: items.filter((i) => i.chosenIndex !== null).length,
  };
}
