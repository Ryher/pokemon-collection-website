"use client";

import { useEffect } from "react";
import { useSettings } from "@/lib/settings";

/** Applies device settings to the document (reduced motion as data attribute for CSS). */
export function SettingsApplier() {
  const { reduceMotion } = useSettings();
  useEffect(() => {
    document.documentElement.dataset.reduceMotion = reduceMotion ? "1" : "0";
  }, [reduceMotion]);
  return null;
}
