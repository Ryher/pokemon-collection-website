"use client";

/* eslint-disable @next/next/no-img-element -- TCGdex card images and the user's own photo */
import { useState, type ImgHTMLAttributes, type ReactNode } from "react";
import type { CardLang } from "@/lib/domain";
import styles from "./CardImage.module.css";

/**
 * Card picture that never stays empty without need: official image, else the team's own photo,
 * else the placeholder. A small tag says when it is not the official image of this print.
 */
export function CardImage({
  src,
  photo,
  lang,
  placeholder = null,
  ...img
}: {
  src: string | null | undefined;
  photo?: string | null;
  lang: CardLang;
  placeholder?: ReactNode;
} & Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "placeholder">) {
  const [broken, setBroken] = useState<string | null>(null);
  const official = src && src !== broken ? src : null;
  const shown = official ?? photo;
  if (!shown) return placeholder;
  const tag = !official
    ? "Eigenes Foto"
    : lang === "de" && official.includes("/en/")
      ? "Englisches Bild"
      : null;
  return (
    <span className={styles.wrap}>
      <img
        alt=""
        {...img}
        src={shown}
        onError={() => {
          if (official) setBroken(official);
        }}
      />
      {tag && <span className={styles.tag}>{tag}</span>}
    </span>
  );
}
