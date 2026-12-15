"use client";

/* eslint-disable @next/next/no-img-element -- TCGdex card images */
import { useEffect, useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { PixelInput, PixelSelect } from "@/components/ui/forms";
import { Notice } from "@/components/ui/Notice";
import { printedNumber, type CardHit } from "@/lib/cards/types";
import type { CardLang } from "@/lib/domain";
import { AddCardDialog } from "./AddCardDialog";
import styles from "./collection.module.css";

const LANG_LABELS: Record<CardLang, string> = { de: "Deutsch", en: "Englisch", ja: "Japanisch" };

/** Manual search (Spec 2.2 stage 3): name, "PAF 110" or "110/091". */
export function CardSearch() {
  const [query, setQuery] = useState("");
  const [lang, setLang] = useState<CardLang>("de");
  const [hits, setHits] = useState<CardHit[]>([]);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [selected, setSelected] = useState<CardHit | null>(null);
  const [searched, setSearched] = useState("");

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setState("loading");
      try {
        const res = await fetch(`/api/cards/search?lang=${lang}&q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error();
        setHits((await res.json()).hits);
        setSearched(q);
        setState("idle");
      } catch {
        if (!controller.signal.aborted) setState("error");
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, lang]);

  const showHits = query.trim().length >= 2;

  return (
    <div className={styles.search}>
      <div className={styles.searchBar}>
        <PixelInput
          label="Karte suchen"
          type="search"
          placeholder="Name, „PAF 110“ oder „110/091“"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoComplete="off"
          enterKeyHint="search"
        />
        <PixelSelect
          label="Sprache"
          value={lang}
          onChange={(e) => setLang(e.target.value as CardLang)}
        >
          {(Object.keys(LANG_LABELS) as CardLang[]).map((l) => (
            <option key={l} value={l}>
              {LANG_LABELS[l]}
            </option>
          ))}
        </PixelSelect>
      </div>

      <p className={styles.status} aria-live="polite">
        {state === "loading" && "Suche läuft …"}
        {state === "idle" && showHits && searched && `${hits.length} Treffer für „${searched}“`}
      </p>
      {state === "error" && (
        <Notice tone="error">Die Suche hat nicht geklappt. Versuch es noch einmal.</Notice>
      )}

      {showHits && (
        <ul className={styles.hits}>
          {hits.map((hit) => (
            <li key={`${hit.lang}-${hit.id}`}>
              <button type="button" className={styles.hit} onClick={() => setSelected(hit)}>
                {hit.imageUrl ? (
                  <img src={hit.imageUrl} alt="" loading="lazy" width={120} height={167} />
                ) : (
                  <span className={styles.noImage} />
                )}
                <span className={styles.hitName}>{hit.name}</span>
                <span className={styles.hitMeta}>
                  {hit.setName} · {printedNumber(hit.localId, hit.setTotal)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={selected !== null} onClose={() => setSelected(null)} title="Karte hinzufügen">
        {selected && <AddCardDialog key={selected.id} lang={selected.lang} cardId={selected.id} />}
      </Dialog>
    </div>
  );
}
