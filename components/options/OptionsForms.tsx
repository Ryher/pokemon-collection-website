"use client";

import { useState } from "react";
import { PixelButton, PixelInput, PixelSelect } from "@/components/ui/forms";
import { Notice } from "@/components/ui/Notice";
import type { TextSpeed } from "@/components/ui/TextBox";
import { useSettings, writeSettings } from "@/lib/settings";
import styles from "./options.module.css";

/** Text speed and reduced motion for this device (Spec 2.7). */
export function DeviceSettingsForm() {
  const settings = useSettings();
  return (
    <div className={styles.fields}>
      <PixelSelect
        label="Textgeschwindigkeit"
        value={settings.textSpeed}
        onChange={(e) => writeSettings({ textSpeed: e.target.value as TextSpeed })}
      >
        <option value="slow">Langsam</option>
        <option value="normal">Normal</option>
        <option value="fast">Schnell</option>
        <option value="instant">Sofort</option>
      </PixelSelect>
      <label className={styles.check}>
        <input
          type="checkbox"
          checked={settings.reduceMotion}
          onChange={(e) => writeSettings({ reduceMotion: e.target.checked })}
        />
        Animationen reduzieren
      </label>
    </div>
  );
}

function useSave() {
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function save(url: string, body: unknown, ok: string) {
    setBusy(true);
    const res = await fetch(url, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    setMsg(
      res.ok
        ? { tone: "success", text: ok }
        : { tone: "error", text: json.error ?? "Hat nicht geklappt." },
    );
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
        void save("/api/kasse/link", { link }, "Tricount verbunden.");
        setLink("");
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
