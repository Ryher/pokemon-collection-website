"use client";

/* eslint-disable @next/next/no-img-element -- local thumbnails */
import { useCallback, useEffect, useRef, useState } from "react";
import { AddCardDialog } from "@/components/collection/AddCardDialog";
import { CardSearch } from "@/components/collection/CardSearch";
import { Dialog } from "@/components/ui/Dialog";
import { PixelButton, PixelSelect } from "@/components/ui/forms";
import { Notice } from "@/components/ui/Notice";
import { TextBox } from "@/components/ui/TextBox";
import type { CardLang } from "@/lib/domain";
import { preloadOcr, toJpegDataUrl } from "@/lib/scan/browser";
import { resultText, runningText, type ScanProgress } from "@/lib/scan/progress";
import type { ScanCandidate, ScanOutcome } from "@/lib/scan/types";
import { CameraView } from "./CameraView";
import { CandidatePicker } from "./CandidatePicker";
import { recognizeCard } from "./pipeline";
import { ScanStatus } from "./ScanStatus";
import { SeriesReview } from "./SeriesReview";
import {
  deserializeQueue,
  QUEUE_STORAGE_KEY,
  queueCounts,
  serializeQueue,
  withResult,
  type QueueItem,
} from "./seriesQueue";
import styles from "./scanner.module.css";

/** Photo as shown and, for cards without official image, stored (about 100 KB) */
const cardPhoto = (card: HTMLCanvasElement) => toJpegDataUrl(card, 720, 0.75);

const MAX_PARALLEL = 2;
const LANGS: Record<CardLang, string> = { de: "Deutsch", en: "Englisch", ja: "Japanisch" };

type Single =
  | { kind: "idle" }
  | { kind: "working"; photo: string; progress: ScanProgress | null }
  | {
      kind: "result";
      photo: string;
      progress: ScanProgress | null;
      outcome: ScanOutcome;
      card: HTMLCanvasElement;
    };

/** Scanner screen (Spec 2.2): camera, staged recognition, single and series mode. */
export function ScannerApp() {
  const [mode, setMode] = useState<"single" | "series">("single");
  const [lang, setLang] = useState<CardLang>("de");
  const [single, setSingle] = useState<Single>({ kind: "idle" });
  const [picked, setPicked] = useState<{ c: ScanCandidate; stage: ScanOutcome["stage"] } | null>(
    null,
  );
  const added = useRef(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [reviewOpen, setReviewOpen] = useState(false);
  // captured cards waiting for recognition, with the language chosen at that moment
  const captures = useRef(new Map<string, { card: HTMLCanvasElement; lang: CardLang }>());
  const running = useRef(0);

  useEffect(() => {
    preloadOcr();
    // restore an unfinished series (matches only, no photos)
    const restored = deserializeQueue(localStorage.getItem(QUEUE_STORAGE_KEY));
    if (restored.length) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only storage
      setQueue(restored);
      setMode("series");
    }
  }, []);

  useEffect(() => {
    if (queue.length) localStorage.setItem(QUEUE_STORAGE_KEY, serializeQueue(queue));
    else localStorage.removeItem(QUEUE_STORAGE_KEY);
  }, [queue]);

  const updateItem = useCallback((item: QueueItem) => {
    setQueue((q) => q.map((i) => (i.id === item.id ? item : i)));
  }, []);

  // Series: recognize queued captures in the background, at most MAX_PARALLEL at a time.
  // Runs in an effect (not in a state updater) so every capture is recognized exactly once.
  const [tick, setTick] = useState(0);
  useEffect(() => {
    for (const item of queue) {
      if (running.current >= MAX_PARALLEL) break;
      const capture = item.status === "pending" ? captures.current.get(item.id) : undefined;
      if (!capture) continue;
      captures.current.delete(item.id);
      running.current++;
      void recognizeCard(capture.card, capture.lang, {
        onProgress: (p) =>
          setQueue((cur) =>
            cur.map((i) => (i.id === item.id ? { ...i, running: runningText(p) } : i)),
          ),
      })
        .then((outcome) => {
          const photo = outcome.candidates.some((c) => !c.imageUrl)
            ? cardPhoto(capture.card)
            : undefined;
          setQueue((cur) =>
            cur.map((i) => (i.id === item.id ? withResult({ ...i, photo }, outcome) : i)),
          );
        })
        .finally(() => {
          running.current--;
          setTick((t) => t + 1);
        });
    }
  }, [queue, tick]);

  async function onCapture(card: HTMLCanvasElement) {
    if (mode === "series") {
      const id = crypto.randomUUID();
      captures.current.set(id, { card, lang });
      setQueue((q) => [
        ...q,
        {
          id,
          status: "pending",
          thumb: toJpegDataUrl(card, 120, 0.7),
          chosenIndex: null,
          variant: "normal",
        },
      ]);
      return;
    }
    await recognizeSingle(card, cardPhoto(card), false);
  }

  async function recognizeSingle(card: HTMLCanvasElement, photo: string, forceVision: boolean) {
    let progress: ScanProgress | null = null;
    setSingle({ kind: "working", photo, progress });
    const outcome = await recognizeCard(card, lang, {
      forceVision,
      onProgress: (p) => {
        progress = p;
        setSingle({ kind: "working", photo, progress });
      },
    });
    setSingle({ kind: "result", photo, progress, outcome, card });
    if (outcome.verdict === "sure") setPicked({ c: outcome.candidates[0], stage: outcome.stage });
  }

  function closePicked() {
    setPicked(null);
    // card saved: back to the live camera for the next one
    if (added.current) setSingle({ kind: "idle" });
    added.current = false;
  }

  const counts = queueCounts(queue);
  const runningNow = queue.find((i) => i.status === "pending" && i.running)?.running;

  return (
    <div className={styles.scanner}>
      <div className={styles.toolbar}>
        <div className={styles.modes} role="radiogroup" aria-label="Modus">
          {(["single", "series"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mode === m}
              className={`${styles.mode} ${mode === m ? styles.modeActive : ""}`}
              onClick={() => setMode(m)}
            >
              {m === "single" ? "Einzeln" : "Serie"}
            </button>
          ))}
        </div>
        <PixelSelect
          label="Sprache"
          value={lang}
          onChange={(e) => setLang(e.target.value as CardLang)}
        >
          {(Object.keys(LANGS) as CardLang[]).map((l) => (
            <option key={l} value={l}>
              {LANGS[l]}
            </option>
          ))}
        </PixelSelect>
        <PixelButton onClick={() => setSearchOpen(true)}>Suchen</PixelButton>
      </div>

      <CameraView
        onCapture={onCapture}
        busy={mode === "single" && single.kind === "working"}
        photo={mode === "single" && single.kind !== "idle" ? single.photo : null}
        photoText={
          single.kind === "working"
            ? ((single.progress && runningText(single.progress)) ?? "Foto wird vorbereitet …")
            : single.kind === "result"
              ? resultText(single.outcome)
              : undefined
        }
        onNext={() => setSingle({ kind: "idle" })}
      />

      {mode === "single" && (
        <div className={styles.result} aria-live="polite">
          {single.kind === "idle" && (
            <TextBox pages="Halte die Karte in den Rahmen und drück den Auslöser." speed="fast" />
          )}
          {single.kind !== "idle" && single.progress && <ScanStatus progress={single.progress} />}
          {single.kind === "result" && (
            <>
              {single.outcome.note && <Notice tone="error">{single.outcome.note}</Notice>}
              {single.outcome.verdict === "none" ? (
                <TextBox pages="Diese Karte konnte ich nicht erkennen. Probier es noch einmal oder such sie manuell." />
              ) : (
                <>
                  <TextBox
                    pages={
                      single.outcome.verdict === "sure"
                        ? "Gefunden! Stimmt das?"
                        : "Welche dieser Karten ist es?"
                    }
                    speed="fast"
                  />
                  <CandidatePicker
                    candidates={single.outcome.candidates}
                    photo={single.photo}
                    onPick={(c) => setPicked({ c, stage: single.outcome.stage })}
                  />
                </>
              )}
              <div className={styles.buttons}>
                {single.outcome.stage === "ocr" && (
                  <PixelButton onClick={() => recognizeSingle(single.card, single.photo, true)}>
                    KI fragen
                  </PixelButton>
                )}
                <PixelButton onClick={() => setSearchOpen(true)}>Manuell suchen</PixelButton>
              </div>
            </>
          )}
        </div>
      )}

      {mode === "series" && (
        <div className={styles.series}>
          <ul className={styles.strip} aria-label="Gescannte Karten">
            {queue.map((i) => (
              <li key={i.id} className={`${styles.stripItem} ${styles[i.status]}`} title={i.status}>
                {i.thumb ? <img src={i.thumb} alt="" width={40} height={56} /> : <span />}
                {i.result && (
                  <span className={styles.stripTag}>{i.result.stage === "ocr" ? "OCR" : "KI"}</span>
                )}
              </li>
            ))}
          </ul>
          <div className={styles.seriesBar}>
            <span className={styles.counter}>
              {counts.total} gescannt · {counts.ready} bereit
              {counts.pending > 0 && ` · ${counts.pending} läuft`}
              {runningNow && <span className={styles.runningNow}>{runningNow}</span>}
            </span>
            <PixelButton
              variant="primary"
              disabled={counts.total === 0}
              onClick={() => setReviewOpen(true)}
            >
              Fertig
            </PixelButton>
          </div>
        </div>
      )}

      <Dialog open={picked !== null} onClose={closePicked} title="Karte hinzufügen">
        {picked && (
          <AddCardDialog
            key={picked.c.id}
            lang={picked.c.lang}
            cardId={picked.c.id}
            scanStage={picked.stage}
            photo={single.kind === "result" ? single.photo : undefined}
            onAdded={() => {
              added.current = true;
            }}
          />
        )}
      </Dialog>

      <Dialog open={searchOpen} onClose={() => setSearchOpen(false)} title="Manuell suchen">
        <CardSearch />
      </Dialog>

      <Dialog open={reviewOpen} onClose={() => setReviewOpen(false)} title="Serie prüfen">
        <SeriesReview
          items={queue}
          onChange={updateItem}
          onRemove={(id) => setQueue((q) => q.filter((i) => i.id !== id))}
          onAdded={(ids) => setQueue((q) => q.filter((i) => !ids.includes(i.id)))}
          onDone={() => setReviewOpen(false)}
        />
      </Dialog>
    </div>
  );
}
