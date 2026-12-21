"use client";

/* eslint-disable @next/next/no-img-element -- TCGdex card images */
import { printedNumber } from "@/lib/cards/types";
import type { ScanCandidate } from "@/lib/scan/types";
import styles from "./scanner.module.css";

/** Up to three matches to choose from (Spec 2.2, step 4). */
export function CandidatePicker({
  candidates,
  onPick,
}: {
  candidates: ScanCandidate[];
  onPick: (c: ScanCandidate) => void;
}) {
  return (
    <ul className={styles.candidates}>
      {candidates.map((c) => (
        <li key={`${c.lang}-${c.id}`}>
          <button type="button" className={styles.candidate} onClick={() => onPick(c)}>
            {c.imageUrl ? (
              <img src={c.imageUrl} alt="" width={90} height={125} loading="lazy" />
            ) : (
              <span className={styles.noImage} />
            )}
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
