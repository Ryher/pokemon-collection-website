import type { Metadata } from "next";
import { HallBackdrop } from "@/components/showroom/HallBackdrop";
import { HALL_KINDS } from "@/lib/showroom/hallKind";
import { PixelIcon } from "@/components/icons/PixelIcon";
import { PIXEL_ICONS, type PixelIconName } from "@/components/icons/pixelIcons";
import { PixelButton, PixelInput, PixelSelect } from "@/components/ui/forms";
import { PartySlot } from "@/components/ui/PartySlot";
import { PixelText } from "@/components/ui/PixelText";
import { Screen } from "@/components/ui/Screen";
import { TextBox } from "@/components/ui/TextBox";
import styles from "./styleguide.module.css";

export const metadata: Metadata = { title: "Styleguide · PokéScan" };

/** Living styleguide of the design system (Phase 1). Example data only. */
export default function StyleguidePage() {
  return (
    <Screen title="Styleguide" backHref="/">
      <div className={styles.page}>
        <section className={styles.section}>
          <PixelText as="h2" size="l">
            Schrift
          </PixelText>
          <div className={styles.darkPanel}>
            <PixelText size="xl">Pokémon</PixelText>
            <PixelText size="l">Showroom</PixelText>
            <PixelText size="m">Glutexo · KP 90</PixelText>
            <PixelText size="s">Äöü ß É – 0123456789 €</PixelText>
          </div>
        </section>

        <section className={styles.section}>
          <PixelText as="h2" size="l">
            Icons
          </PixelText>
          <div className={styles.icons}>
            {(Object.keys(PIXEL_ICONS) as PixelIconName[]).map((name) => (
              <figure key={name} className={styles.iconCell}>
                <PixelIcon name={name} size={72} />
                <figcaption>{name}</figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className={styles.section}>
          <PixelText as="h2" size="l">
            Ruhmeshalle je Typ
          </PixelText>
          <div className={styles.halls}>
            {HALL_KINDS.map((kind) => (
              <figure key={kind} className={styles.hall}>
                <HallBackdrop kind={kind} />
                <figcaption>{kind}</figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className={styles.section}>
          <PixelText as="h2" size="l">
            Textbox
          </PixelText>
          <TextBox
            pages={[
              "Ein wildes GLUTEXO erscheint! Zur Sammlung hinzufügen?",
              "Klick oder Enter blättert weiter.",
            ]}
          />
        </section>

        <section className={styles.section}>
          <PixelText as="h2" size="l">
            Team-Slots
          </PixelText>
          <div className={styles.partyPanel}>
            <PartySlot
              name="Glutexo"
              number="110/091"
              rarity="star"
              rarityLabel="Shiny Rare"
              imageUrl="https://assets.tcgdex.net/de/sv/sv04.5/110/low.webp"
              valueEur={12.6}
              trendPct={8.4}
              addedBy="Ash"
            />
            <PartySlot
              name="Schligdri"
              number="224/091"
              rarity="star"
              rarityLabel="Illustration Rare"
              imageUrl="https://assets.tcgdex.net/de/sv/sv04.5/224/low.webp"
              valueEur={1.25}
              trendPct={0.5}
              selected
            />
            <PartySlot
              name="Karte ohne Preis mit sehr langem Namen"
              number="001/193"
              valueEur={null}
              trendPct={-12}
            />
          </div>
        </section>

        <section className={styles.section}>
          <PixelText as="h2" size="l">
            Formulare
          </PixelText>
          <div className={styles.form}>
            <PixelInput label="Kartenname" placeholder="z. B. Glurak-ex" />
            <PixelSelect label="Zustand" defaultValue="NM">
              <option value="NM">Near Mint</option>
              <option value="EX">Excellent</option>
              <option value="GD">Good</option>
            </PixelSelect>
            <div className={styles.buttons}>
              <PixelButton variant="primary">Hinzufügen</PixelButton>
              <PixelButton>Abbrechen</PixelButton>
              <PixelButton variant="danger">Löschen</PixelButton>
              <PixelButton disabled>Gesperrt</PixelButton>
            </div>
            <PixelButton variant="slab">Weiter</PixelButton>
          </div>
        </section>
      </div>
    </Screen>
  );
}
