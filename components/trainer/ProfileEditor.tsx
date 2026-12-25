"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { PixelAvatar } from "@/components/icons/PixelAvatar";
import { PixelButton, PixelInput, PixelSelect } from "@/components/ui/forms";
import { Dialog } from "@/components/ui/Dialog";
import { Notice } from "@/components/ui/Notice";
import { api } from "@/lib/apiClient";
import { AVATARS } from "@/lib/avatars";
import type { HallKind } from "@/lib/showroom/hallKind";
import {
  MOTTO_MAX,
  NAME_MAX,
  PASS_COLORS,
  PASS_FRAMES,
  PASS_PATTERNS,
  PASS_TEXTS,
  TYPE_LABELS,
  type FavoriteCard,
  type PassColor,
  type PassFrame,
  type PassPattern,
  type PassText,
  type TrainerProfile,
} from "@/lib/trainer/profile";
import { PassArt } from "./PassArt";
import { FavoritePicker } from "./FavoritePicker";
import { TrainerPass } from "./TrainerPass";
import styles from "./trainer.module.css";

/** Edit form of the own profile with a live pass above it (Spec 2.6). */
export function ProfileEditor({
  initial,
  change7d,
  cards,
}: {
  initial: TrainerProfile;
  change7d: number | null;
  /** The whole collection, most valuable first */
  cards: FavoriteCard[];
}) {
  const router = useRouter();
  const [profile, setProfile] = useState(initial);
  const [back, setBack] = useState(false);
  const [slot, setSlot] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof TrainerProfile>(key: K, value: TrainerProfile[K]) =>
    setProfile((p) => ({ ...p, [key]: value }));

  function setFavorite(index: number, card: FavoriteCard | null) {
    set(
      "favorites",
      profile.favorites.map((old, i) =>
        // a card can stand in one place only: choosing it again moves it
        i === index ? card : card && old?.itemId === card.itemId ? null : old,
      ),
    );
    setBack(true);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await api("/api/profile", {
      method: "PUT",
      body: {
        name: profile.name,
        avatar: profile.avatar ?? AVATARS[0].key,
        motto: profile.motto,
        favoriteType: profile.favoriteType,
        color: profile.color,
        pattern: profile.pattern,
        frame: profile.frame,
        text: profile.text,
        favorites: profile.favorites.map((f) => f?.itemId ?? null),
      },
    });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    router.push(`/trainer/${profile.id}`, { transitionTypes: ["nav-back"] });
    router.refresh();
  }

  return (
    <>
      <TrainerPass profile={profile} change7d={change7d} own preview back={back} onFlip={setBack} />
      <form className={styles.editor} onSubmit={save}>
        <fieldset className={styles.choices}>
          <legend>Lieblingskarten</legend>
          <ol className={styles.slots}>
            {profile.favorites.map((card, i) => (
              <li key={i}>
                <button
                  type="button"
                  className={styles.slot}
                  onClick={() => setSlot(i)}
                  aria-label={
                    card ? `Platz ${i + 1}: ${card.name}, ändern` : `Platz ${i + 1}: Karte wählen`
                  }
                >
                  {card?.thumbUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- TCGdex card images
                    <img src={card.thumbUrl} alt="" width={90} height={126} />
                  ) : (
                    <span className={styles.emptySlot}>{card ? card.name : "+"}</span>
                  )}
                </button>
                {card && (
                  <button
                    type="button"
                    className={styles.remove}
                    onClick={() => setFavorite(i, null)}
                    aria-label={`${card.name} entfernen`}
                  >
                    Entfernen
                  </button>
                )}
              </li>
            ))}
          </ol>
        </fieldset>

        <PixelInput
          label="Spruch"
          value={profile.motto}
          onChange={(e) => set("motto", e.target.value)}
          maxLength={MOTTO_MAX}
          placeholder="Steht auf deinem Pass"
        />
        <Swatches
          legend="Farbe"
          name="color"
          options={Object.entries(PASS_COLORS) as [PassColor, string][]}
          value={profile.color}
          onChange={(v) => set("color", v)}
          render={(key) => <span className={`${styles.swatch} ${styles[key]}`} />}
        />
        <Swatches
          legend="Muster"
          name="pattern"
          options={Object.entries(PASS_PATTERNS) as [PassPattern, string][]}
          value={profile.pattern}
          onChange={(v) => set("pattern", v)}
          render={(key) => (
            <span className={`${styles.swatch} ${styles[profile.color]} ${styles[key] ?? ""}`}>
              <PassArt pattern={key} size="sample" />
            </span>
          )}
        />
        <Swatches
          legend="Rahmen"
          name="frame"
          options={Object.entries(PASS_FRAMES) as [PassFrame, string][]}
          value={profile.frame}
          onChange={(v) => set("frame", v)}
          render={(key) => (
            <span
              className={`${styles.swatch} ${styles.frameSample} ${styles[profile.color]} ${key === "classic" ? styles.classicSample : ""}`}
            >
              <PassArt frame={key} size="sample" />
            </span>
          )}
        />
        <Swatches
          legend="Schriftfarbe"
          name="text"
          options={Object.entries(PASS_TEXTS) as [PassText, string][]}
          value={profile.text}
          onChange={(v) => set("text", v)}
          render={(key) => (
            <span
              className={`${styles.swatch} ${styles.textSample} ${styles[profile.color]}`}
              style={{ color: `var(--pass-text-${key})` }}
              aria-hidden="true"
            >
              Aa
            </span>
          )}
        />
        <Swatches
          legend="Avatar"
          name="avatar"
          options={AVATARS.map((a) => [a.key, a.label] as const)}
          value={profile.avatar ?? AVATARS[0].key}
          onChange={(v) => set("avatar", v)}
          render={(key) => <PixelAvatar color={key} size={36} />}
        />
        <div className={styles.fieldPair}>
          <PixelInput
            label="Name"
            value={profile.name}
            onChange={(e) => set("name", e.target.value)}
            maxLength={NAME_MAX}
            autoComplete="nickname"
            required
          />
          <PixelSelect
            label="Lieblingstyp"
            value={profile.favoriteType ?? ""}
            onChange={(e) => set("favoriteType", (e.target.value || null) as HallKind | null)}
          >
            <option value="">Keiner</option>
            {Object.entries(TYPE_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </PixelSelect>
        </div>
        {error && <Notice tone="error">{error}</Notice>}
        <PixelButton type="submit" variant="primary" disabled={busy}>
          {busy ? "Speichert …" : "Speichern"}
        </PixelButton>
      </form>

      <Dialog open={slot !== null} onClose={() => setSlot(null)} title="Lieblingskarte">
        <FavoritePicker
          cards={cards}
          onPick={(card) => {
            if (slot !== null) setFavorite(slot, card);
            setSlot(null);
          }}
        />
      </Dialog>
    </>
  );
}

/** Radio group with pictures instead of texts. */
function Swatches<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
  render,
}: {
  legend: string;
  name: string;
  options: readonly (readonly [T, string])[];
  value: T | string;
  onChange: (value: T) => void;
  render: (value: T) => ReactNode;
}) {
  return (
    <fieldset className={styles.choices}>
      <legend>
        {legend}
        <span className={styles.chosen}>{options.find(([key]) => key === value)?.[1]}</span>
      </legend>
      <div className={styles.swatches}>
        {options.map(([key, label]) => (
          <label key={key} className={styles.option} title={label}>
            <input
              type="radio"
              name={name}
              value={key}
              checked={value === key}
              onChange={() => onChange(key)}
              aria-label={label}
            />
            {render(key)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
