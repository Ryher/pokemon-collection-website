"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { PixelButton, PixelInput } from "@/components/ui/forms";
import { Notice } from "@/components/ui/Notice";
import type { TextSpeed } from "@/components/ui/TextBox";
import { api } from "@/lib/apiClient";
import { useSettings, writeSettings } from "@/lib/settings";
import styles from "./options.module.css";

/** One settings row like the options of the games: label, then all choices side by side. */
function ChoiceRow<T extends string>({
  label,
  value,
  choices,
  onChange,
}: {
  label: string;
  value: T;
  choices: Record<T, string>;
  onChange: (value: T) => void;
}) {
  const keys = Object.keys(choices) as T[];
  const labelId = useId();

  /** Radio group keys: arrows move the choice, only the active one is in the tab order. */
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const step =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? 1
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? -1
          : 0;
    if (!step) return;
    e.preventDefault();
    const next = (keys.indexOf(value) + step + keys.length) % keys.length;
    onChange(keys[next]);
    (e.currentTarget.children[next] as HTMLElement).focus();
  }

  return (
    <div className={styles.row}>
      <span id={labelId} className={styles.rowLabel}>
        {label}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className={styles.choices}
        onKeyDown={onKeyDown}
      >
        {keys.map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={value === k}
            tabIndex={value === k ? 0 : -1}
            className={styles.choice}
            onClick={() => onChange(k)}
          >
            {choices[k]}
          </button>
        ))}
      </div>
    </div>
  );
}

const TEXT_SPEEDS: Record<TextSpeed, string> = {
  slow: "Langsam",
  normal: "Normal",
  fast: "Schnell",
  instant: "Sofort",
};

/** Text speed and reduced motion for this device (Spec 2.7). */
export function DeviceSettingsForm() {
  const settings = useSettings();
  return (
    <div className={styles.rows}>
      <ChoiceRow
        label="Texttempo"
        value={settings.textSpeed}
        choices={TEXT_SPEEDS}
        onChange={(textSpeed) => writeSettings({ textSpeed })}
      />
      <ChoiceRow
        label="Animationen"
        value={settings.reduceMotion ? "off" : "on"}
        choices={{ on: "An", off: "Reduziert" }}
        onChange={(v) => writeSettings({ reduceMotion: v === "off" })}
      />
    </div>
  );
}

function useSave() {
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function save(url: string, body: unknown, ok: string) {
    setBusy(true);
    const res = await api(url, { method: "PATCH", body });
    setBusy(false);
    setMsg(res.ok ? { tone: "success", text: ok } : { tone: "error", text: res.error });
    return res.ok;
  }
  return { msg, busy, save };
}

export function TeamNameForm({ initial }: { initial: string }) {
  const [name, setName] = useState(initial);
  const { msg, busy, save } = useSave();
  return (
    <form
      className={styles.fields}
      onSubmit={(e) => {
        e.preventDefault();
        void save("/api/team", { name }, "Teamname gespeichert.");
      }}
    >
      <PixelInput
        label="Teamname"
        value={name}
        maxLength={40}
        onChange={(e) => setName(e.target.value)}
      />
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <PixelButton type="submit" disabled={busy || !name.trim()}>
        Speichern
      </PixelButton>
    </form>
  );
}

export function TricountLinkForm() {
  const [link, setLink] = useState("");
  const { msg, busy, save } = useSave();
  return (
    <form
      className={styles.fields}
      onSubmit={(e) => {
        e.preventDefault();
        void save("/api/kasse/link", { link }, "Tricount verbunden.").then((ok) => {
          if (ok) setLink("");
        });
      }}
    >
      <PixelInput
        label="Anderen Tricount verbinden"
        type="url"
        placeholder="https://tricount.com/t…"
        value={link}
        onChange={(e) => setLink(e.target.value)}
        hint="Der Link gibt Schreibzugriff auf euren Tricount. Er wird nur auf dem Server gespeichert."
      />
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <PixelButton type="submit" disabled={busy || link.length < 10}>
        Verbinden
      </PixelButton>
    </form>
  );
}
