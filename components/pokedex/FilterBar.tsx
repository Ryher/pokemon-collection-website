"use client";

import Link from "next/link";
import { useState } from "react";
import { PixelInput, PixelSelect } from "@/components/ui/forms";
import { VARIANT_LABELS } from "@/lib/collection/schema";
import { SORTS, type CollectionQuery, type SortKey } from "@/lib/collection/filter";
import styles from "./pokedex.module.css";

/** Writes one filter into the URL without a server round trip (history API, Next syncs it). */
function setParam(key: string, value: string | undefined) {
  const url = new URL(window.location.href);
  if (value) url.searchParams.set(key, value);
  else url.searchParams.delete(key);
  window.history.replaceState(null, "", url.toString());
}

export function FilterBar({
  query,
  options,
}: {
  query: CollectionQuery;
  options: { sets: string[]; types: string[]; rarities: string[]; adders: string[] };
}) {
  const [open, setOpen] = useState(false);
  const active =
    [
      query.set,
      query.type,
      query.rarity,
      query.lang,
      query.variant,
      query.min,
      query.max,
      query.by,
    ].filter((v) => v !== undefined).length + (query.dupes ? 1 : 0);

  return (
    <div className={styles.filterBar}>
      <div className={styles.tabs}>
        <div className={styles.viewSwitch} role="radiogroup" aria-label="Ansicht">
          {(["list", "grid"] as const).map((v) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={query.view === v}
              className={`${styles.tab} ${query.view === v ? styles.tabOn : ""}`}
              onClick={() => setParam("view", v === "list" ? undefined : v)}
            >
              {v === "list" ? "Liste" : "Raster"}
            </button>
          ))}
        </div>
        <Link href="/pokedex/sets" transitionTypes={["nav-forward"]} className={styles.tab}>
          Sets
        </Link>
        <button
          type="button"
          className={`${styles.tab} ${open ? styles.tabOn : ""}`}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          Filter{active > 0 ? ` (${active})` : ""}
        </button>
      </div>
      <div className={styles.filterRow}>
        <PixelInput
          label="Suchen"
          type="search"
          defaultValue={query.q ?? ""}
          placeholder="Name, Set, Nummer"
          onChange={(e) => setParam("q", e.target.value)}
        />
        <PixelSelect
          label="Sortieren"
          value={query.sort}
          onChange={(e) =>
            setParam("sort", e.target.value === "value" ? undefined : e.target.value)
          }
        >
          {(Object.keys(SORTS) as SortKey[]).map((k) => (
            <option key={k} value={k}>
              {SORTS[k]}
            </option>
          ))}
        </PixelSelect>
      </div>

      {open && (
        <div className={styles.filterGrid}>
          <Select label="Set" value={query.set} options={options.sets} param="set" />
          <Select label="Typ" value={query.type} options={options.types} param="type" />
          <Select
            label="Seltenheit"
            value={query.rarity}
            options={options.rarities}
            param="rarity"
          />
          <Select label="Hinzugefügt von" value={query.by} options={options.adders} param="by" />
          <PixelSelect
            label="Sprache"
            value={query.lang ?? ""}
            onChange={(e) => setParam("lang", e.target.value || undefined)}
          >
            <option value="">Alle</option>
            <option value="de">Deutsch</option>
            <option value="en">Englisch</option>
            <option value="ja">Japanisch</option>
          </PixelSelect>
          <PixelSelect
            label="Variante"
            value={query.variant ?? ""}
            onChange={(e) => setParam("variant", e.target.value || undefined)}
          >
            <option value="">Alle</option>
            {(Object.keys(VARIANT_LABELS) as (keyof typeof VARIANT_LABELS)[]).map((v) => (
              <option key={v} value={v}>
                {VARIANT_LABELS[v]}
              </option>
            ))}
          </PixelSelect>
          <PixelInput
            label="Wert ab (€)"
            inputMode="decimal"
            defaultValue={query.min ?? ""}
            onChange={(e) => setParam("min", e.target.value || undefined)}
          />
          <PixelInput
            label="Wert bis (€)"
            inputMode="decimal"
            defaultValue={query.max ?? ""}
            onChange={(e) => setParam("max", e.target.value || undefined)}
          />
          <label className={styles.check}>
            <input
              type="checkbox"
              checked={!!query.dupes}
              onChange={(e) => setParam("dupes", e.target.checked ? "1" : undefined)}
            />
            Nur Duplikate
          </label>
        </div>
      )}
    </div>
  );
}

function Select({
  label,
  value,
  options,
  param,
}: {
  label: string;
  value?: string;
  options: string[];
  param: string;
}) {
  return (
    <PixelSelect
      label={label}
      value={value ?? ""}
      onChange={(e) => setParam(param, e.target.value || undefined)}
    >
      <option value="">Alle</option>
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </PixelSelect>
  );
}
