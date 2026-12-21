import styles from "./LegalNote.module.css";

/** Legal note (Spec 6): private fan project, no affiliation. */
export function LegalNote() {
  return (
    <p className={styles.note}>
      Privates, nicht-kommerzielles Fanprojekt. „Pokémon“ ist eine Marke von Nintendo, Creatures,
      GAME FREAK und The Pokémon Company. Keine Verbindung zu den Rechteinhabern. Kartendaten und
      -bilder: TCGdex. Tricount-Anbindung inoffiziell und ohne Unterstützung durch Tricount/bunq.
    </p>
  );
}
