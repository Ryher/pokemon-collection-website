# PokéScan

Private Web-App für eine gemeinsame Pokémon-Sammelkarten-Sammlung, im Stil der Menüs aus Pokémon Schwarz/Weiß.
Privates, nicht-kommerzielles Fanprojekt – keine Verbindung zu Nintendo, Creatures, GAME FREAK oder The Pokémon Company.

## Für das Team: so funktioniert's

1. **Anmelden** mit deiner E-Mail-Adresse und deinem Passwort. Beim ersten Mal wählst du Namen und Avatar.
2. **Scanner** – Karte in den Rahmen halten, Auslöser drücken (oder Leertaste). Die App liest Namen und
   Kartennummer, vergleicht das Bild und schlägt die Karte vor. Klappt das nicht, fragt sie automatisch die KI.
   Unsicher? Unter „Suchen“ geht's auch per Name, „PAF 110“ oder „110/091“.
   - **Serie:** für ganze Booster – alle Karten nacheinander scannen, am Ende prüfen und alle auf einmal hinzufügen.
3. **Pokédex** – eure gemeinsame Sammlung mit Filtern, Rasteransicht und Set-Fortschritt („Gefangen / Gesehen“).
   Gesehen = auf der Wunschliste.
4. **Showroom** – die Ruhmeshalle eurer 10 wertvollsten Karten. Am Handy reagiert der Holo-Glanz aufs Neigen.
5. **Trainer** – jede:r hat einen eigenen Pass: Farbe, Muster, Rahmen, Schriftfarbe, Spruch und drei Lieblingskarten auf der Rückseite.
   Tippe auf einen Freund, um seinen Pass zu sehen. Dazu Statistik und Orden der Sammlung.
6. **Kasse** – euer Tricount: Salden ansehen und gemeinsame Käufe direkt eintragen.
7. **Options** – dein Profil, Passwort, Textgeschwindigkeit, Animationen, Teamname, JSON-Backup, Abmelden.

Preise kommen täglich von Cardmarket (über TCGdex). Als Wert zählt der 30-Tage-Schnitt; für schlechtere Zustände
wird er geschätzt (z. B. EX 85 %). Karten ohne Preis zeigen „—“.

## Entwicklung

- Was gebaut wird: [Spec.md](Spec.md) · Reihenfolge: [plan.md](plan.md) · Arbeitsregeln: [CLAUDE.md](CLAUDE.md)
- Next.js 16, TypeScript, Supabase (Postgres + Auth), Drizzle, TCGdex, Tesseract.js, Claude Vision, Vercel.

```
npm install
cp .env.example .env.local   # Werte eintragen, niemals committen
npm run db:migrate           # Tabellen + Zugriffsregeln in Supabase anlegen
npm run setup:members        # alle Supabase-Konten werden Team-Mitglieder
npm run check:rls            # prüft: ohne Login ist nichts erreichbar
npm run dev
npm test                     # Unit- und Datenbank-Tests (PGlite)
npm run test:e2e             # Playwright (E2E_EMAIL/E2E_PASSWORD für den Login-Ablauf)
```
