import type { Variant } from "@/lib/domain";
import type { ScanOutcome } from "@/lib/scan/types";

/** One captured card in a series scan. */
export interface QueueItem {
  id: string;
  status: "pending" | "sure" | "unsure" | "none";
  /** Small preview, kept in memory only (never stored, Spec 4.7) */
  thumb?: string;
  result?: ScanOutcome;
  /** Index into result.candidates, or null = do not add */
  chosenIndex: number | null;
  variant: Variant;
}

export const QUEUE_STORAGE_KEY = "pokescan:series-queue";

/** Applies a recognition result: pre-select the best candidate when the match is sure. */
export function withResult(item: QueueItem, result: ScanOutcome): QueueItem {
  const status = result.verdict;
  return {
    ...item,
    status,
    result,
    chosenIndex:
      status === "sure" ? 0 : status === "unsure" && result.candidates.length === 1 ? 0 : null,
  };
}

/** For localStorage: no photos, and unfinished scans cannot be resumed. */
export function serializeQueue(items: QueueItem[]): string {
  return JSON.stringify(
    items
      .filter((i) => i.status !== "pending")
      .map((i) => {
        const copy = { ...i };
        delete copy.thumb;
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
