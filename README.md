# PokéScan

Private Web-App für eine gemeinsame Pokémon-Sammelkarten-Sammlung, im Stil der Menüs aus Pokémon Schwarz/Weiß.
Privates, nicht-kommerzielles Fanprojekt – keine Verbindung zu Nintendo, Creatures, GAME FREAK oder The Pokémon Company.

<img width="1762" height="1473" alt="image" src="https://github.com/user-attachments/assets/e3a2da29-36f0-44ac-b721-b243267fb3f7" />

## Für das Team: so funktioniert's

1. **Anmelden** mit deiner E-Mail-Adresse und deinem Passwort. Beim ersten Mal wählst du Namen und Avatar.
   <img width="1773" height="1494" alt="image" src="https://github.com/user-attachments/assets/51a2d524-7c48-4f27-b994-829c352e1544" />
2. **Scanner** – Karte in den Rahmen halten, Auslöser drücken (oder Leertaste). Die App liest Namen und
   Kartennummer, vergleicht das Bild und schlägt die Karte vor. Klappt das nicht, fragt sie automatisch die KI.
   Unsicher? Unter „Suchen“ geht's auch per Name, „PAF 110“ oder „110/091“.
   - **Serie:** für ganze Booster – alle Karten nacheinander scannen, am Ende prüfen und alle auf einmal hinzufügen.
   <img width="1737" height="1462" alt="image" src="https://github.com/user-attachments/assets/1957d975-45fb-4f73-8160-96ee86f2d816" />

3. **Pokédex** – eure gemeinsame Sammlung mit Filtern, Rasteransicht und Set-Fortschritt („Gefangen / Gesehen“).
   Gesehen = auf der Wunschliste.
   <img width="1716" height="1450" alt="image" src="https://github.com/user-attachments/assets/f057bd81-a5b2-468c-8e5c-fdfe687aa72c" />

4. **Showroom** – die Ruhmeshalle eurer 10 wertvollsten Karten. Am Handy reagiert der Holo-Glanz aufs Neigen.
   <img width="1735" height="1459" alt="image" src="https://github.com/user-attachments/assets/97de6d68-3816-42f1-ba06-bae1ad86088a" />

5. **Trainer** – jede:r hat einen eigenen Pass: Farbe, Muster, Rahmen, Schriftfarbe, Spruch und drei Lieblingskarten auf der Rückseite.
   Tippe auf einen Freund, um seinen Pass zu sehen. Dazu Statistik und Orden der Sammlung.
   <img width="1736" height="1454" alt="image" src="https://github.com/user-attachments/assets/875a211a-ec0f-4748-8ac8-43926164681b" />

6. **Kasse** – euer Tricount: Salden ansehen und gemeinsame Käufe direkt eintragen.
    
7. **Options** – dein Profil, Passwort, Textgeschwindigkeit, Animationen, Teamname, JSON-Backup, Abmelden.
    <img width="1748" height="1463" alt="image" src="https://github.com/user-attachments/assets/3cac2fcd-43cf-44ba-a796-10d7f8bf5a9f" />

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
