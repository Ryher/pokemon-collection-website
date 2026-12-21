"use client";

import { useSyncExternalStore } from "react";
import type { TextSpeed } from "@/components/ui/TextBox";

/** Per-device settings (Spec 2.7), stored in localStorage – nothing personal leaves the device. */
export interface DeviceSettings {
  textSpeed: TextSpeed;
  reduceMotion: boolean;
}

const KEY = "pokescan:settings";
const DEFAULTS: DeviceSettings = { textSpeed: "normal", reduceMotion: false };
const listeners = new Set<() => void>();
let cache: DeviceSettings | null = null;

export function readSettings(): DeviceSettings {
  if (cache) return cache;
  try {
    cache = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    cache = DEFAULTS;
  }
  return cache!;
}

export function writeSettings(patch: Partial<DeviceSettings>) {
  cache = { ...readSettings(), ...patch };
  localStorage.setItem(KEY, JSON.stringify(cache));
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useSettings(): DeviceSettings {
  return useSyncExternalStore(subscribe, readSettings, () => DEFAULTS);
}
