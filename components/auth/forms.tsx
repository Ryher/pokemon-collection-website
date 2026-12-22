"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useState } from "react";
import {
  requestPasswordReset,
  saveProfile,
  signIn,
  updatePassword,
  type FormState,
} from "@/app/auth-actions";
import { PixelButton, PixelInput } from "@/components/ui/forms";
import { PixelAvatar } from "@/components/icons/PixelAvatar";
import { MemberBadge } from "@/components/ui/MemberBadge";
import { Notice } from "@/components/ui/Notice";
import { AVATARS } from "@/lib/avatars";
import styles from "./auth.module.css";

function Messages({ state }: { state: FormState }) {
  if (state?.error) return <Notice tone="error">{state.error}</Notice>;
  if (state?.success) return <Notice tone="success">{state.success}</Notice>;
  return null;
}

export function LoginForm() {
  const params = useSearchParams();
  const next = params.get("next") ?? "/";
  const [state, action, pending] = useActionState(signIn, null);
  return (
    <form action={action} className={styles.form}>
      <input type="hidden" name="next" value={next} />
      <PixelInput
        label="E-Mail"
        name="email"
        type="email"
        autoComplete="username"
        defaultValue={state?.email}
        required
      />
      <PixelInput
        label="Passwort"
        name="password"
        type="password"
        autoComplete="current-password"
        required
      />
      {!state && params.get("fehler") === "link" && (
        <Notice tone="error">
          Der Link aus der E-Mail ist abgelaufen oder wurde in einem anderen Browser geöffnet als
          angefordert. Fordere über „Passwort vergessen?“ einen neuen an.
        </Notice>
      )}
      <Messages state={state} />
      <PixelButton type="submit" variant="primary" disabled={pending}>
        {pending ? "Einen Moment …" : "Los geht's"}
      </PixelButton>
      <Link href="/passwort-vergessen" className={styles.link}>
        Passwort vergessen?
      </Link>
    </form>
  );
}

export function ResetForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, null);
  return (
    <form action={action} className={styles.form}>
      <PixelInput label="E-Mail" name="email" type="email" autoComplete="email" required />
      <Messages state={state} />
      <PixelButton type="submit" variant="primary" disabled={pending}>
        {pending ? "Wird gesendet …" : "Link senden"}
      </PixelButton>
      <Link href="/login" className={styles.link}>
        Zurück zum Login
      </Link>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, null);
  return (
    <form action={action} className={styles.form}>
      <PixelInput
        label="Neues Passwort"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={12}
        hint="Mindestens 12 Zeichen."
        required
      />
      <PixelInput
        label="Noch einmal"
        name="repeat"
        type="password"
        autoComplete="new-password"
        minLength={12}
        required
      />
      <Messages state={state} />
      <PixelButton type="submit" variant="primary" disabled={pending}>
        {pending ? "Speichert …" : "Speichern"}
      </PixelButton>
    </form>
  );
}

export function ProfileForm({
  initialName,
  initialAvatar,
  next,
}: {
  initialName: string;
  initialAvatar: string;
  next: string;
}) {
  const [state, action, pending] = useActionState(saveProfile, null);
  const [name, setName] = useState(initialName);
  const [avatar, setAvatar] = useState(initialAvatar || AVATARS[0].key);
  return (
    <form action={action} className={styles.form}>
      <input type="hidden" name="next" value={next} />
      <div className={styles.preview}>
        <MemberBadge name={name || "?"} avatar={avatar} size="l" />
      </div>
      <PixelInput
        label="Dein Name"
        name="displayName"
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={20}
        autoComplete="nickname"
        required
      />
      <fieldset className={styles.colors}>
        <legend className={styles.legend}>Avatar</legend>
        {AVATARS.map((a) => (
          <label key={a.key} className={styles.colorOption} title={a.label}>
            <input
              type="radio"
              name="avatar"
              value={a.key}
              checked={avatar === a.key}
              onChange={() => setAvatar(a.key)}
            />
            <span className={styles.swatch}>
              <PixelAvatar color={a.key} size={40} />
            </span>
            <span className="visually-hidden">{a.label}</span>
          </label>
        ))}
      </fieldset>
      <Messages state={state} />
      <PixelButton type="submit" variant="primary" disabled={pending}>
        {pending ? "Speichert …" : "Speichern"}
      </PixelButton>
    </form>
  );
}
