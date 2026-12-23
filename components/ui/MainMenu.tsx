"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { DEX_INTRO_KEY, MENU } from "@/lib/nav";
import { GRID_KEYS, moveIndex } from "./gridNavigation";
import { MenuTile } from "./MenuTile";
import styles from "./MainMenu.module.css";

const COLUMNS = 2;
const STORAGE_KEY = "pokescan:menu-selected";

/** 2×3 main menu with D-pad navigation (arrows/Home/End, Enter opens). Remembers the last tile. */
export function MainMenu() {
  const [selected, setSelected] = useState(0);
  const refs = useRef<(HTMLAnchorElement | null)[]>([]);

  useEffect(() => {
    const stored = Number(sessionStorage.getItem(STORAGE_KEY));
    const saved = Number.isInteger(stored) && stored >= 0 && stored < MENU.length ? stored : 0;
    // Restore the last choice after returning from a sub screen (client-only storage).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelected(saved);
    // After a client navigation the previously focused element (e.g. the back button) is gone
    // and focus falls back to <body>; put it on the selected tile so keyboard users can go on.
    if (document.activeElement === document.body) {
      refs.current[saved]?.focus({ preventScroll: true });
    }
  }, []);

  function select(index: number, focus = false) {
    setSelected(index);
    sessionStorage.setItem(STORAGE_KEY, String(index));
    if (focus) refs.current[index]?.focus();
  }

  function onKeyDown(e: KeyboardEvent<HTMLElement>) {
    if (!GRID_KEYS.has(e.key)) return;
    e.preventDefault();
    select(moveIndex(selected, e.key, MENU.length, COLUMNS), true);
  }

  return (
    <nav className={styles.menu} aria-label="Hauptmenü" onKeyDown={onKeyDown}>
      {MENU.map((item, i) => (
        <MenuTile
          key={item.key}
          ref={(el) => {
            refs.current[i] = el;
          }}
          href={item.href}
          label={item.label}
          icon={item.key}
          selected={i === selected}
          tabIndex={i === selected ? 0 : -1}
          onFocus={() => select(i)}
          onMouseEnter={() => select(i)}
          onClick={
            item.key === "pokedex" ? () => sessionStorage.setItem(DEX_INTRO_KEY, "1") : undefined
          }
        />
      ))}
    </nav>
  );
}
