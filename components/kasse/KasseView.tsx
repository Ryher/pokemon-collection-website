"use client";

import { useCallback, useEffect, useState } from "react";
import { PixelButton, PixelInput, PixelSelect } from "@/components/ui/forms";
import { Notice } from "@/components/ui/Notice";
import { parsePrice } from "@/components/collection/CopyFields";
import { api } from "@/lib/apiClient";
import { formatEur } from "@/lib/format";
import type { ExpenseRow } from "@/lib/tricount/expenses";
import type { TricountOverview } from "@/lib/tricount/service";
import styles from "./kasse.module.css";

export interface KasseData {
  connected: boolean;
  error?: string;
  overview?: TricountOverview;
  queued: ExpenseRow[];
  myTricountUuid: string | null;
}

const day = (s: string) =>
  new Date(s.replace(" ", "T") + (s.includes("Z") ? "" : "Z")).toLocaleDateString("de-DE");

/** Shared purse (Spec 2.5): tricount balances, new expense, recent entries, retry queue. */
export function KasseView({ initial }: { initial?: KasseData }) {
  const [data, setData] = useState<KasseData | null>(initial ?? null);
  const [message, setMessage] = useState<{
    tone: "success" | "error" | "info";
    text: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await api<KasseData>("/api/kasse");
    if (res.ok) setData(res.data);
    else setMessage({ tone: "error", text: res.error });
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial load from the API
    if (!initial) void load();
  }, [initial, load]);

  if (!data) {
    if (!message) return <p className={styles.loading}>Kasse wird geöffnet …</p>;
    return (
      <div className={styles.page}>
        <Notice tone="error">{message.text}</Notice>
        <PixelButton
          onClick={() => {
            setMessage(null);
            void load();
          }}
        >
          Noch einmal
        </PixelButton>
      </div>
    );
  }

  const ov = data.overview;
  const nameOf = (uuid: string | null) => ov?.members.find((m) => m.uuid === uuid)?.name ?? "?";

  async function setMapping(uuid: string) {
    const res = await api("/api/kasse/mapping", {
      method: "PATCH",
      body: { tricountMemberUuid: uuid || null },
    });
    if (!res.ok) return setMessage({ tone: "error", text: res.error });
    setData((d) => (d ? { ...d, myTricountUuid: uuid || null } : d));
  }

  async function retry() {
    setBusy(true);
    const res = await api<{ tried: number; synced: number }>("/api/kasse/retry", {
      method: "POST",
    });
    setBusy(false);
    setMessage(
      res.ok
        ? { tone: "info", text: `${res.data.synced} von ${res.data.tried} Ausgaben gesendet.` }
        : { tone: "error", text: res.error },
    );
    void load();
  }

  return (
    <div className={styles.page}>
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      {!data.connected && (
        <Notice tone="error">{data.error ?? "Tricount ist nicht verbunden."}</Notice>
      )}

      {ov && (
        <section className={styles.panel}>
          <h2 className={styles.title}>{ov.title}</h2>
          <ul className={styles.balances}>
            {ov.balances.map((b) => (
              <li key={b.uuid} className={b.uuid === data.myTricountUuid ? styles.me : undefined}>
                <span className={styles.who}>{nameOf(b.uuid)}</span>
                <span className={b.cents >= 0 ? styles.plus : styles.minus}>
                  {b.cents >= 0 ? "bekommt " : "schuldet "}
                  {formatEur(Math.abs(b.cents) / 100)}
                </span>
              </li>
            ))}
          </ul>
          <PixelSelect
            label="Ich bin in Tricount"
            value={data.myTricountUuid ?? ""}
            onChange={(e) => setMapping(e.target.value)}
          >
            <option value="">– bitte wählen –</option>
            {ov.members.map((m) => (
              <option key={m.uuid} value={m.uuid}>
                {m.name}
              </option>
            ))}
          </PixelSelect>
        </section>
      )}

      {ov && (
        <NewExpense
          members={ov.members}
          defaultPayer={data.myTricountUuid ?? ov.members[0]?.uuid ?? ""}
          onDone={(text, ok) => {
            setMessage({ tone: ok ? "success" : "error", text });
            void load();
          }}
        />
      )}

      {data.queued.length > 0 && (
        <section className={styles.panel}>
          <h2 className={styles.title}>Noch nicht gesendet</h2>
          <ul className={styles.entries}>
            {data.queued.map((q) => (
              <li key={q.id}>
                <span>{q.title}</span>
                <span>{formatEur(Number(q.amount_eur))}</span>
              </li>
            ))}
          </ul>
          <PixelButton onClick={retry} disabled={busy}>
            Erneut senden
          </PixelButton>
        </section>
      )}

      {ov && (
        <section className={styles.panel}>
          <h2 className={styles.title}>Letzte Ausgaben</h2>
          <ul className={styles.entries}>
            {ov.recent.map((e) => (
              <li key={e.id}>
                <span className={styles.entryTitle}>{e.description || "Ohne Titel"}</span>
                <span className={styles.entryMeta}>
                  {day(e.date)} · {nameOf(e.payerUuid)}
                </span>
                <span>{formatEur(e.amountCents / 100)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function NewExpense({
  members,
  defaultPayer,
  onDone,
}: {
  members: { uuid: string; name: string }[];
  defaultPayer: string;
  onDone: (text: string, ok: boolean) => void;
}) {
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [payer, setPayer] = useState(defaultPayer);
  const [mode, setMode] = useState<"equal" | "custom">("equal");
  const [included, setIncluded] = useState<string[]>(members.map((m) => m.uuid));
  const [custom, setCustom] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const total = parsePrice(amount);
    if (!title.trim()) return setError("Bitte gib einen Titel ein.");
    if (total === null || Number.isNaN(total) || total <= 0)
      return setError("Bitte gib einen gültigen Betrag ein.");
    let split;
    if (mode === "equal") {
      if (included.length === 0) return setError("Mindestens eine Person muss beteiligt sein.");
      split = { mode: "equal" as const, members: included };
    } else {
      const shares: Record<string, number> = {};
      for (const m of members) {
        const v = parsePrice(custom[m.uuid] ?? "");
        if (Number.isNaN(v)) return setError(`Ungültiger Anteil bei ${m.name}.`);
        if (v) shares[m.uuid] = Math.round(v * 100);
      }
      split = { mode: "custom" as const, shares };
    }
    setError(null);
    setBusy(true);
    const res = await api("/api/kasse/expenses", {
      method: "POST",
      body: { title: title.trim(), amountEur: total, paidByUuid: payer, split },
    });
    setBusy(false);
    if (res.ok) {
      // also when only queued (202): the expense is saved, a second tap must not add it again
      setTitle("");
      setAmount("");
      setCustom({});
    }
    if (res.status === 201) {
      onDone("Ausgabe ist im Tricount.", true);
    } else if (res.status === 202) {
      onDone(
        "Tricount war nicht erreichbar. Die Ausgabe ist gespeichert – tippe später auf „Erneut senden“.",
        false,
      );
    } else {
      setError(res.error);
    }
  }

  return (
    <form className={styles.panel} onSubmit={submit}>
      <h2 className={styles.title}>Neue Ausgabe</h2>
      <div className={styles.grid}>
        <PixelInput
          label="Titel"
          value={title}
          maxLength={80}
          placeholder="z. B. Display Prismatische Entwicklungen"
          onChange={(e) => setTitle(e.target.value)}
        />
        <PixelInput
          label="Betrag (€)"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <PixelSelect label="Bezahlt von" value={payer} onChange={(e) => setPayer(e.target.value)}>
          {members.map((m) => (
            <option key={m.uuid} value={m.uuid}>
              {m.name}
            </option>
          ))}
        </PixelSelect>
        <PixelSelect
          label="Aufteilung"
          value={mode}
          onChange={(e) => setMode(e.target.value as "equal" | "custom")}
        >
          <option value="equal">Gleich</option>
          <option value="custom">Individuell</option>
        </PixelSelect>
      </div>
      {mode === "equal" ? (
        <fieldset className={styles.people}>
          <legend>Beteiligt</legend>
          {members.map((m) => (
            <label key={m.uuid} className={styles.person}>
              <input
                type="checkbox"
                checked={included.includes(m.uuid)}
                onChange={(e) =>
                  setIncluded((xs) =>
                    e.target.checked ? [...xs, m.uuid] : xs.filter((x) => x !== m.uuid),
                  )
                }
              />
              {m.name}
            </label>
          ))}
        </fieldset>
      ) : (
        <div className={styles.grid}>
          {members.map((m) => (
            <PixelInput
              key={m.uuid}
              label={`Anteil ${m.name} (€)`}
              inputMode="decimal"
              value={custom[m.uuid] ?? ""}
              onChange={(e) => setCustom((c) => ({ ...c, [m.uuid]: e.target.value }))}
            />
          ))}
        </div>
      )}
      {error && <Notice tone="error">{error}</Notice>}
      <PixelButton type="submit" variant="primary" disabled={busy}>
        {busy ? "Wird gesendet …" : "In Tricount eintragen"}
      </PixelButton>
    </form>
  );
}
