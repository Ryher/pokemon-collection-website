"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getMemberContext } from "@/lib/auth/member";
import { safeNextPath } from "@/lib/auth/paths";
import { isAvatarKey } from "@/lib/avatars";
import { createClient } from "@/lib/supabase/server";

/** `email` is echoed back so the form can keep it after React resets the form. */
export type FormState = { error?: string; success?: string; email?: string } | null;

const MIN_PASSWORD = 12;

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { email, error: "Bitte E-Mail und Passwort eingeben." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return {
      email,
      error:
        error.status === 429
          ? "Zu viele Versuche. Warte kurz und probiere es dann noch einmal."
          : "E-Mail oder Passwort stimmt nicht.",
    };
  }
  redirect(safeNextPath(String(formData.get("next") ?? "")));
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

async function siteOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export async function requestPasswordReset(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Bitte gib deine E-Mail-Adresse ein." };
  const supabase = await createClient();
  const origin = await siteOrigin();
  // Same answer whether the address exists or not (no account enumeration).
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=/konto/passwort`,
  });
  return {
    success:
      "Falls die Adresse zu einem Konto gehört, ist jetzt eine E-Mail mit einem Link unterwegs.",
  };
}

export async function updatePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const ctx = await getMemberContext();
  if (!ctx) return { error: "Bitte melde dich zuerst an." };
  const password = String(formData.get("password") ?? "");
  const repeat = String(formData.get("repeat") ?? "");
  if (password.length < MIN_PASSWORD) {
    return { error: `Das Passwort braucht mindestens ${MIN_PASSWORD} Zeichen.` };
  }
  if (password !== repeat) return { error: "Die beiden Passwörter sind nicht gleich." };
  const { error } = await ctx.supabase.auth.updateUser({ password });
  if (error) return { error: "Das hat nicht geklappt. Versuch es bitte noch einmal." };
  return { success: "Passwort gespeichert." };
}

export async function saveProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const ctx = await getMemberContext();
  if (!ctx) return { error: "Bitte melde dich zuerst an." };
  const displayName = String(formData.get("displayName") ?? "").trim();
  const avatar = String(formData.get("avatar") ?? "");
  if (displayName.length < 1 || displayName.length > 20) {
    return { error: "Der Name muss 1 bis 20 Zeichen lang sein." };
  }
  if (!isAvatarKey(avatar)) return { error: "Bitte wähle eine Farbe." };
  const { error } = await ctx.supabase
    .from("members")
    .update({ display_name: displayName, avatar })
    .eq("user_id", ctx.userId);
  if (error) return { error: "Speichern hat nicht geklappt." };
  redirect(safeNextPath(String(formData.get("next") ?? "/")));
}
