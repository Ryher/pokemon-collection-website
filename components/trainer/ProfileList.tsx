import Link from "next/link";
import { PixelAvatar } from "@/components/icons/PixelAvatar";
import type { TrainerProfile } from "@/lib/trainer/profile";
import { PassArt, passStyle } from "./PassArt";
import styles from "./trainer.module.css";

/** The passes of all members to open, the own one first (Spec 2.6). */
export function ProfileList({
  teamName,
  profiles,
  ownId,
  hrefFor = (id) => `/trainer/${id}`,
}: {
  teamName: string;
  profiles: TrainerProfile[];
  ownId: string;
  hrefFor?: (id: string) => string;
}) {
  const sorted = [...profiles].sort((a, b) => Number(b.id === ownId) - Number(a.id === ownId));
  return (
    <>
      <h2 className={styles.teamName}>{teamName}</h2>
      <ul className={styles.profiles}>
        {sorted.map((p) => (
          <li key={p.id}>
            <Link
              href={hrefFor(p.id)}
              transitionTypes={["nav-forward"]}
              className={`${styles.mini} ${styles[p.color]} ${styles[p.pattern] ?? ""}`}
              style={passStyle(p, "mini")}
            >
              <PassArt pattern={p.pattern} frame={p.frame} size="mini" />
              <span className={styles.miniPortrait}>
                <PixelAvatar color={p.avatar} size={64} />
              </span>
              <span className={styles.miniName}>
                {p.name}
                {p.id === ownId && <span className={styles.you}>Du</span>}
              </span>
              <span className={styles.miniLine}>{p.motto ? `„${p.motto}“` : "Trainerpass"}</span>
              <span className={styles.miniCards} aria-hidden="true">
                {p.favorites.map((c, i) =>
                  c?.thumbUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- TCGdex card images
                    <img key={i} src={c.thumbUrl} alt="" width={36} height={50} loading="lazy" />
                  ) : null,
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
