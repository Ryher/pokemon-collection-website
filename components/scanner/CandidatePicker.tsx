"use client";

import { CardImage } from "@/components/ui/CardImage";
import { printedNumber } from "@/lib/cards/types";
import type { ScanCandidate } from "@/lib/scan/types";
import styles from "./scanner.module.css";

/** Up to three matches to choose from (Spec 2.2, step 4). */
export function CandidatePicker({
  candidates,
  photo,
  onPick,
}: {
  candidates: ScanCandidate[];
  /** The photo just taken, for cards without an official image */
  photo?: string;
  onPick: (c: ScanCandidate) => void;
}) {
  return (
    <ul className={styles.candidates}>
      {candidates.map((c) => (
        <li key={`${c.lang}-${c.id}`}>
          <button type="button" className={styles.candidate} onClick={() => onPick(c)}>
            <CardImage
              src={c.imageUrl}
              photo={photo}
              lang={c.lang}
              width={90}
              height={125}
              placeholder={<span className={styles.noImage} />}
            />
            <span className={styles.candidateName}>{c.name}</span>
            <span className={styles.candidateMeta}>
              {c.setName} · {printedNumber(c.localId, c.setTotal)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
