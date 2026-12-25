# Plan: PokéScan

> Umsetzungsplan zu [Spec.md](Spec.md). Jede Phase endet mit einem lauffähigen Stand, der über GitHub → Vercel online geht.
> Hake Aufgaben `[x]` ab, sobald sie erledigt **und** geprüft sind.

## Übersicht

| Phase | Inhalt | Ergebnis |
|---|---|---|
| 0 | Setup, GitHub, Deployment & Spikes | Risiken geklärt, Projekt ist online |
| 1 | Design-System & Hauptmenü | B/W-Look steht, Navigation funktioniert |
| 2 | Datenbank, Login & Kartensuche | Karten manuell suchen und hinzufügen |
| 3 | Scanner | Karte per Kamera erkennen und importieren |
| 4 | Pokédex | Sammlung durchsuchen, filtern, Details, Gesehen/Gefangen |
| 5 | Preise & Verlauf | Tägliche Snapshots, Trends, Diagramme |
| 6 | Showroom | Ruhmeshalle der Top 10 |
| 7 | Trainer | Profile, Statistik, Erfolge |
| 8 | Kasse / Tricount | Verbundener Tricount, Ausgaben, Salden |
| 9 | Optionen & Feinschliff | Einstellungen, Tests, Qualität |

---

## Phase 0 – Setup, GitHub, Deployment & Spikes

**Ziel:** Projekt online bringen und die größten Unsicherheiten klären, bevor UI gebaut wird.

- [x] Next.js (App Router, TypeScript, ESLint, Prettier) im Projektordner anlegen (Next 16.5, Node 26)
- [x] **Repo-Schutz zuerst** (Spec 4.8): `.gitignore`, `.env.example` nur mit Platzhaltern, Pre-Commit-Hook (husky + lint-staged + secretlint; gitleaks läuft in CI)
- [x] `git init`, Remote `https://github.com/Ryher/pokemon-collection-website.git`, erster Push auf `main`
- [ ] Im GitHub-Repo Secret Scanning + Push Protection aktivieren *(manuell: GitHub → Settings → Code security)*
- [x] Ordnerstruktur nach [CLAUDE.md](CLAUDE.md) anlegen
- [x] GitHub Actions: Lint, Typecheck, Tests, Build und gitleaks bei Push/PR
- [x] Vercel-Projekt mit dem GitHub-Repo verbinden → Auto-Deploy von `main`, Vorschau für PRs
- [x] Supabase-Projekt anlegen, Verbindung testen (`npm run check:supabase`: Registrierung aus ✓; `DATABASE_URL` folgt in Phase 2)
- [x] **Spike TCGdex** (`scripts/spike-tcgdex.ts`):
  - [x] Set-Index (Kürzel + Gesamtzahl) aus allen DE-Sets bauen (`abbreviation.official`)
  - [x] Abfrage per Set + Nummer (DE, EN, JA) und per Name (TCG-Pocket-Sets herausfiltern)
  - [x] Preisfelder normal und holo prüfen → Befund: `-holo` = Reverse Holo
- [x] **Spike OCR** (`scripts/spike-ocr.ts`) mit den Galerie-Screenshots: 4/6 sicher, 0 falsch; Full-Arts scheitern → KI-Fallback
  - [ ] **Später:** 15–20 echte Handyfotos (DE alt/neu, Holo, EN, JA) – Pflicht vor Abschluss von Phase 3
- [x] **Spike Vision-Fallback** (`scripts/spike-vision.ts`): `claude-haiku-5-5` 6/6 sicher, ≈ 0,02 Cent pro Scan
- [x] **Spike Tricount** (`scripts/spike-tricount.ts`):
  - [x] Installation registrieren, Tricount über den Teilen-Link lesen, Mitglieder und Einträge auflisten
  - [x] Testausgabe (0,01 €) anlegen und wieder löschen – Schreiben braucht vorher einen Beitritt (`registry-synchronization`)
- [x] Ergebnisse in [docs/decisions/001-spikes.md](docs/decisions/001-spikes.md) festhalten

**Fertig, wenn:** Die Seite über die Vercel-URL erreichbar ist, alle vier Spikes ein dokumentiertes Ergebnis haben und Tricount lesend und schreibend funktioniert.

---

## Phase 1 – Design-System & Hauptmenü

- [x] Pixel-Schriften (OFL) über `next/font/google` (zur Build-Zeit selbst gehostet): **Jersey 15** für Beschriftungen/Zahlen, **Pixelify Sans** für Fließtext – nach Lesbarkeitsvergleich (Pixelify fett las „SCANNER“ wie „SOANNER“); seit der Neugestaltung ersetzt durch **Handjet** (Phase 9)
- [x] `styles/tokens.css` mit der Palette aus Spec 3.2
- [x] Hintergrund mit Kästchenraster (weiß für Menüs, dunkelblau für Team-Ansichten)
- [x] Basiskomponenten in `components/ui/`:
  - [x] `PixelText` (Schatten, Großbuchstaben)
  - [x] `MenuTile` (Reiter-Ecke über `clip-path`, Auswahlzustand cyan, Icon-Slot, Schrift skaliert per Container Query)
  - [x] `StatusBar` (Uhr, 3 Status-Lämpchen, Batterie) – Lämpchen/Batterie werden in späteren Phasen angebunden
  - [x] `BottomBar` (Zurück-Button, Titel, Aktionen, Escape = zurück)
  - [x] `TextBox` (Dialog, Schreibmaschinen-Effekt, ▼-Pfeil, Seiten)
  - [x] `PartySlot` (Slot im Stil des Team-Bildschirms mit „HP“-Balken = 30-Tage-Trend)
  - [x] `PixelButton`, `PixelInput`, `PixelSelect`
  - [x] `Screen` (Seitenrahmen mit Wisch-Übergang) und `ComingSoon` (Platzhalter)
- [x] 6 Pixel-Icons, selbst gezeichnet als 16×16-Pixelkarten (`components/icons/pixelIcons.ts`, mit Test)
- [x] Hauptmenü-Seite `/` mit 2×3-Raster
- [x] Tastatursteuerung (Pfeile/Home/End/Enter/Escape), Logik in `gridNavigation.ts` (getestet); letzte Auswahl wird gemerkt und nach der Rückkehr fokussiert
- [x] Seitenübergang (Wischen per React `<ViewTransition>`), `prefers-reduced-motion` beachten
- [x] Platzhalter-Seiten für alle 6 Bereiche
- [x] Desktop-Rahmen (zentrierter „Bildschirm“, max. 960 px)
- [x] Styleguide-Seite `/styleguide` mit allen Bausteinen; Screenshot-Skript `scripts/screenshots.ts` (Playwright)

**Fertig, wenn:** Das Menü am Handy und am Desktop wie die Screenshots wirkt und jede Kachel zu ihrer Seite führt.

---

## Phase 2 – Datenbank, Login & Kartensuche

- [x] Drizzle-Schema nach Spec 4.5 (`lib/db/schema.ts`) und Migration `drizzle/0000_init.sql` erzeugt
- [x] Migration auf Supabase anwenden (`npm run db:migrate`) (22.12.2026, `0000`–`0006`; `0006` gibt dem Server-Zugang die Rechte, die neue Supabase-Projekte nicht mehr automatisch vergeben)
- [x] Row Level Security (`drizzle/0001_rls.sql`): alles nur für eingeloggte Mitglieder (`is_member()`), nichts für `anon`, `tricount_connection` nur Service-Rolle, Preis-Snapshots nur lesbar
- [x] Test: ohne Login keine Tabelle lesbar/schreibbar (`npm run check:rls`) (gegen die echte Datenbank geprüft)
- [x] Supabase Auth: E-Mail + Passwort, Registrierung abgeschaltet (geprüft)
- [x] 3 Konten im Dashboard anlegen, `members` befüllen (`npm run setup:members`) (3 von 3 freigeschaltet, 23.12.2026)
- [x] Login-Seite im B/W-Stil (E-Mail bleibt nach Fehlversuch stehen), „Passwort vergessen“ (Link per Mail, `/auth/callback`), Passwort ändern, Abmelden
- [x] `proxy.ts`: jede Seite → `/login?next=…`, API → 401 (lokal geprüft); Server-Routen prüfen zusätzlich `members` (`requireMemberApi`), Nicht-Mitglieder → `/kein-zugriff`
- [x] `robots.txt` + `noindex`
- [x] Beim ersten Login Anzeigename und Farbe wählen (`/willkommen`; gezeichnete Avatare folgen in Phase 7)
- [x] `lib/tcgdex/`: `getCard`, `getSet`, `searchByName` (exakt/Teiltreffer), `findInSet`, Set-Index; TCG-Pocket-Filter
- [x] Caches: Tabellen `sets` (Kürzel, Gesamtzahl; 7 Tage) und `cards` (12 h), bei Bedarf befüllt (`lib/cards/repository.ts`)
- [x] API-Routen: `GET /api/cards/search`, `GET /api/cards/[lang]/[id]`, `POST /api/collection`, `PATCH/DELETE /api/collection/[id]`
- [x] UI: manuelle Kartensuche (`/scanner`: Name, „PAF 110“, „110/091“; DE/EN/JA) → Bestätigungsdialog mit Preisen → hinzufügen mit Fang-Animation; einfache Pokédex-Liste + Detailseite zum Bearbeiten/Löschen
- [x] Duplikat-Prüfung (gleiche Karte + Variante + Zustand → Rückfrage „Anzahl erhöhen?“, eindeutiger DB-Index)
- [x] Unit-Tests: Suchabfrage, Eingabe-Validierung, Varianten, Login-Pfade/Open-Redirect-Schutz
- [ ] Ende-zu-Ende-Test mit echtem Konto: Login → suchen → hinzufügen → bearbeiten → löschen *(nach Migration + Konten)*
- [x] Vercel: Umgebungsvariablen gesetzt, `main` ist live, Login funktioniert (23.12.2026)
- [ ] Supabase-Auth-URLs prüfen (Site URL + Redirect URLs), sonst führt „Passwort vergessen“ ins Leere *(manuell: Supabase → Authentication → URL Configuration)*

**Fertig, wenn:** Alle drei können sich einloggen, eine Karte suchen, mit Preis sehen, hinzufügen, bearbeiten und löschen, und ohne Login ist weder eine Seite noch eine API-Route noch die Datenbank erreichbar.

---

## Phase 3 – Scanner

- [x] Kamera-Komponente (`getUserMedia`, Rückkamera, Fehlerzustände: keine Berechtigung, keine Kamera) – mit Chromes Test-Kamera geprüft
- [x] Rahmen-Overlay 63:88, Auslöse-Button (auch Leertaste), Taschenlampe (wenn vom Gerät unterstützt)
- [x] Alternative: Bild-Upload aus der Galerie
- [x] Zuschnitt + Ausschnitte (Namenszeile, Infozeile) + Vorverarbeitung (Skalierung, Graustufen, Kontrast, Invertieren) per Canvas (`lib/scan/browser.ts`)
- [x] **Stufe 1:** Tesseract.js im Web Worker (Sprachdaten beim Öffnen des Scanners vorgeladen); im Browser an den Screenshots geprüft: 300–450 ms pro Karte, Kürzel teils gelesen
- [x] Abgleich (`lib/scan/resolve.ts` + `match.ts`): Kürzel + Nummer, sonst Gesamtzahl + Name; Kandidaten ohne Namensähnlichkeit (< 0,35) werden verworfen → KI-Fallback
- [x] **Stufe 2:** `POST /api/scan/vision` mit Claude Vision, strukturierte Ausgabe, Zod, Rate-Limit 100/Person/Tag (Tabelle `scan_log`), Bild wird nicht gespeichert; japanische Karten direkt Stufe 2
- [x] **Stufe 3:** „Manuell suchen“ jederzeit im Scanner (Suchdialog)
- [x] Trefferauswahl (bis zu 3 Kandidaten) → Bestätigungsdialog aus Phase 2; „KI fragen“ bei unsicheren OCR-Treffern
- [x] `scan_stage` am Exemplar speichern
- [x] Fang-Animation nach dem Hinzufügen
- [x] **Serien-Scan** (Spec 2.2):
  - [x] Schalter im Scanner; Kamera bleibt offen, Miniatur-Leiste mit Statusfarben und Zähler
  - [x] Erkennung im Hintergrund (max. 2 parallel, genau einmal pro Aufnahme)
  - [x] Sammelliste mit Status (sicher / unsicher / nicht erkannt), Kandidat wählen, Variante, Entfernen
  - [x] Gemeinsame Felder (Zustand, Kaufpreis gesamt → pro Karte aufgeteilt); „Alle hinzufügen“ in einer Transaktion (DB-Funktion `add_collection_items`, Duplikate werden addiert – PGlite-Test)
  - [x] Zusammenfassung (Anzahl, Gesamtwert); Warteschlange in `localStorage` (ohne Fotos)
  - [x] Ausgabe-Verknüpfung im Serien-Scan (mit Phase 8 umgesetzt)
- [x] Tests: Parser, Matching, Auflösung, Warteschlange (Fixtures aus den Spikes)
- [x] Rückmeldungen aus dem ersten Test (23.12.2026): Foto bleibt beim Einzel-Scan stehen, Status OCR/Claude sichtbar, Ersatzbilder (englisch, eigenes Foto), Licht-Knopf nur blau/nicht blau
- [ ] Eigenes Foto dauerhaft als Kartenbild, nur ohne offizielles Bild (Migration `0007`, Spec D11) *(live; Test mit echter Karte offen)*
- [x] Erkennung neu gebaut (24.12.2026, `docs/decisions/002-recognition.md`): Karte im Foto finden und entzerren, unscharfer Vergleich mit allen Karten, Bildvergleich. Vorher 0 von 70, jetzt 119 von 120 simulierten Handyfotos sicher und richtig, keine falsch; dazu `npm run scan:photos` und `scan:check`
- [ ] **Echtfoto-Test** mit 15–20 Handyfotos und Ende-zu-Ende mit Login *(braucht euch + Datenbank)*

**Fertig, wenn:** 10 echte deutsche Karten hintereinander gescannt werden, mindestens 9 ohne manuelle Korrektur richtig erkannt sind und mindestens die Hälfte schon in Stufe 1 (OCR). Ein Pack mit 10 Karten lässt sich im Serien-Scan in unter 2 Minuten erfassen.

---

## Phase 4 – Pokédex

- [x] Seite `/pokedex`: Listenansicht mit `PartySlot`; große Listen per `content-visibility: auto` (statt eigener Virtualisierung)
- [x] Avatar „hinzugefügt von“ am Slot
- [x] Rasteransicht umschaltbar
- [x] Suche, Filter (Set, Typ, Seltenheit, Preis, Sprache, Variante, Duplikate, hinzugefügt von), Sortierung (Wert, Name, Nummer, neu, Preisänderung); Zustand in der URL ohne Server-Neuladen (`lib/collection/filter.ts`, getestet)
- [x] Detailseite `/pokedex/[id]`: großes Bild mit Holo-Effekt (`HoloCard`), Metadaten, Exemplare, Kaufpreis vs. Wert
- [x] Wunschliste („Gesehen“): im Kartendialog merken/entfernen (`/api/wishlist`), Hinweis „Schon da: n×“
- [x] Set-Übersicht `/pokedex/sets` (Gefangen x / y, Gesehen) und Set-Detail mit Lückenansicht; Tippen auf eine Karte öffnet den Dialog zum Hinzufügen/Merken
- [x] 600 Testkarten (`/styleguide/pokedex/viele`, 23.12.2026): scrollt am PC in Handybreite mit 60 Bildern/s, Suche und Sortierung stimmen (E2E-Test); die Liste wird beim Tippen nachrangig gezeichnet
- [ ] Mit echten Daten prüfen *(braucht Datenbank; Darstellung mit Beispieldaten unter `/styleguide/pokedex` geprüft)*

**Fertig, wenn:** Eine Sammlung mit über 500 Testkarten flüssig scrollt, sich korrekt filtern und sortieren lässt.

---

## Phase 5 – Preise & Verlauf

- [x] Cron-Route `/api/cron/prices` (Vercel Cron täglich 05:00 UTC, `vercel.json`), mit `CRON_SECRET` abgesichert
- [x] Snapshots aller Karten der Sammlung und Wunschliste in `price_snapshots` (8 parallel, Kartendaten-Cache wird mit aktualisiert; Tag nach Berliner Zeit)
- [x] Preis je Exemplar nach Variante (SQL-Funktion `copy_value`: normal/holo → `trend`, reverse → `trend-holo`, Fallback `avg30`)
- [x] Trendberechnung (30 Tage) in SQL (`price_trends`) → Farbe des „HP-Balkens“ und Sortierung „Preisänderung“
- [x] Preisverlaufs-Diagramm auf der Detailseite (`LineChart`: Tooltip per Maus/Pfeiltasten, Tabellenansicht)
- [x] Gesamtwert der Sammlung pro Tag (`collection_value_history`, mit heutigen Stückzahlen)
- [x] Umgang mit `null`-Preisen („—“, aus dem Ranking ausschließen)
- [x] Abfragen über 1 000 Zeilen werden seitenweise geladen (`fetchAll`)
- [ ] `CRON_SECRET` in Vercel setzen und 3 echte Cron-Läufe abwarten *(braucht euch + Datenbank)*
- [x] Wert = 30-Tage-Schnitt × Faktor für den Zustand (24.12.2026, Spec 4.3, Migration `0008`); alle Cardmarket-Preise in Dialog und Kartendetail

**Fertig, wenn:** Nach 3 Cron-Läufen Verlauf und Trend sichtbar sind.

---

## Phase 6 – Showroom (Ruhmeshalle)

- [x] Ranking-Abfrage: Top 10 der Sammlung nach aktuellem Wert, ohne Karten ohne Preis (`lib/showroom/ranking.ts`, getestet)
- [x] Bühne: dunkler Hintergrund, Lichtkegel, Boden-Spiegelung
- [x] Sequenz Platz 10 → 1 mit Einfahren, Drehung, Holo-Glanz und Textbox
- [x] Champ-Auftritt mit Konfetti und goldenem Rahmen
- [x] Gruppenbild zum Schluss (Eintrag Nr., Datum, Gesamtwert)
- [x] Steuerung: Auto-Play (4 s, Champ 6,5 s), Pfeiltasten/Wischen, Pause (Leertaste), Neustart
- [x] Gyroskop-Neigung für den Holo-Effekt (nur Touch-Geräte; iOS-Erlaubnis per Knopf „Neigen“), sonst Maus
- [x] Ruhmeshallen-Einträge speichern, wenn sich die Top 10 ändern (nach dem Hinzufügen und im Preis-Cron), Historie unter `/showroom/historie`
- [x] Reduced-Motion-Variante (globale Regel: Animationen aus)
- [ ] Am Handy mit echten Daten prüfen *(Vorschau mit Beispieldaten unter `/styleguide/showroom` geprüft)*

**Fertig, wenn:** Die Sequenz am Handy ohne Ruckler durchläuft und Einträge in der Historie erscheinen.

---

## Phase 7 – Trainer: Profile, Statistik & Orden

- [x] Pass-Komponente (Vorder- und Rückseite, Umdrehen per ↔ mit 3D-Drehung)
- [x] Werte: Teamname, 3 Avatare, Sammler seit, GELD (Gesamtwert), POKÉDEX (einzigartige Karten), Stimmung (7-Tage-Trend), pro Person hinzugefügte Karten und „bester Zug“
- [x] Selbst gezeichneter Pixel-Avatar (Trainer mit Kappe) in 6 Farben; ersetzt die Initialen-Abzeichen
- [x] Orden-System: 9 Orden in `lib/trainer/stats.ts` (getestet), Prüfung nach dem Hinzufügen (Einzel und Serie) und im Cron, Hinweis „Neuer Orden“
- [x] Statistikseite: Wertverlauf (90 Tage), Verteilung nach Typ/Set/Seltenheit, Gewinner/Verlierer der Woche
- [x] Eigene Profile statt Team-Pass (24.12.2026, Spec 2.6, Migration `0009`): Übersicht, Pass je Mitglied, Rückseite mit 3 Lieblingskarten und Spruch, Editor (Farbe, Muster, Avatar, Lieblingstyp); Orden auf der Statistikseite; RLS-Tests
- [x] Pass-Designs wie die PC-Boxen (24.12.2026, Migration `0010`): 26 Muster, 10 Rahmen, 8 Schriftfarben, alles selbst gezeichnet; Vorschau unter `/styleguide/trainer`
- [ ] Mit echten Daten prüfen *(Vorschau unter `/styleguide/trainer` geprüft)*

**Fertig, wenn:** Die Trainerpässe echte Daten zeigen, alle drei die Pässe der anderen sehen und mindestens 6 Orden freischaltbar sind.

---

## Phase 8 – Kasse / Tricount

- [x] Tricount-Client ausgebaut: Beitritt vor dem Schreiben, **Sitzung wird gespeichert und wiederverwendet** (eine beigetretene Installation lässt sich nicht erneut registrieren – Befund), bei 401 neue Installation + erneuter Beitritt, verständliche Fehler (z. B. „Please update your app“)
- [x] Verbindung in `tricount_connection` (nur Service-Rolle); Teilen-Link aus `TRICOUNT_SHARE_LINK` (Änderung in den Optionen: Phase 9)
- [x] „Ich bin in Tricount …“: App-Nutzer ↔ Tricount-Mitglied (`/api/kasse/mapping`)
- [x] Kasse-Seite: Salden je Person (aus Einträgen berechnet, in Cent, getestet; an euren echten Daten geprüft: Summe exakt 0), letzte Ausgaben
- [x] Ausgabe anlegen: Titel, Betrag, Zahler:in, Aufteilung gleich (Cent-genau) oder individuell (Summe wird geprüft) → zuerst in `expenses`, dann `registry-entry`
- [x] Warteschlange: nicht gesendete Ausgaben (`failed`) erneut senden
- [x] Verknüpfung Ausgabe ↔ Karten im Serien-Scan (Kaufpreis der Ausgabe wird auf die Karten verteilt, `expense_id` am Exemplar)
- [x] Status-Lämpchen (TCG, SYNC, TRICOUNT) und Batterie (Set-Fortschritt der zuletzt geänderten Karte) über `/api/status`
- [ ] Ende-zu-Ende mit echter Datenbank: Ausgabe aus der App erscheint im Tricount *(braucht Datenbank)*

**Fertig, wenn:** Eine in der App angelegte Ausgabe im echten Tricount erscheint, die Salden mit denen in der Tricount-App übereinstimmen und die Karten aus diesem Kauf den anteiligen Kaufpreis tragen.

---

## Phase 9 – Optionen & Feinschliff

- [x] Optionen-Seite: Name/Avatar, Passwort ändern, Abmelden, Textgeschwindigkeit + Animationen reduzieren (pro Gerät), Teamname, Tricount-Link ändern, JSON-Export
- [x] Rechtlicher Hinweis (Spec 6) auf Login- und Optionen-Seite
- [x] E2E-Tests (Playwright, Handy + Desktop): Login-Schutz, 401 der API, Cron-Secret, Vorschauen aller Bereiche, Filter-URL, Showroom per Tastatur, Trainerpässe und Profil-Editor; voller Ablauf Login → Suche → Hinzufügen → Bearbeiten → Löschen → Showroom (läuft mit `E2E_EMAIL`/`E2E_PASSWORD`)
- [x] Barrierefreiheit mit axe (WCAG 2 A/AA): keine schweren Verstöße; Kontrast-Fixes (`--text-link`, `--text-good`, `--text-bad`, dunkleres `--text-muted`)
- [x] Lighthouse auf der Live-Seite, Login-Seite (23.12.2026): Leistung 90 (Handy) / 100 (Desktop), Barrierefreiheit 100, Best Practices 96; SEO 63 ist gewollt (Suchmaschinen sind ausgesperrt)
- [ ] Lighthouse für die Seiten hinter dem Login *(braucht euer Konto: Chrome → Entwicklertools → Lighthouse)*
- [ ] Test auf echten Geräten: iPhone (Safari) und Android (Chrome)
- [x] Neugestaltung nach den Referenz-Screenshots (23.12.2026): gemessene Farbpalette, Schrift Handjet, neue Umriss-Icons, Menükacheln, sechseckige Knöpfe, Hintergründe je Bereich, Öffnungsanimation des Pokédex, Optionen als Zeilen; Vorschauen `/styleguide/menu`, `/karte`, `/optionen`
- [x] Icons neu gezeichnet (23.12.2026): sechs Menü-Icons, Avatare, Pfeile/Sterne, Browser- und Homescreen-Symbol; Menüpunkt heißt „Options“ mit Handheld-Konsole
- [x] Showroom-Hintergrund nach Typ der Karte (elf Motive, eigene Anordnung fürs Handy; ältere Einträge der Historie holen den Typ aus der Kartentabelle)
- [x] Anleitung im README für die zwei Freunde
- [x] Code-Durchsicht aller Phasen (22.12.2026): Fehler in Erkennung (japanische Karten), Serien-Scan, Tricount-Warteschlange, Set-Fortschritt, Wertverlauf und Login-Weiterleitung behoben; Migration `0005`, Sicherheits-Header, CI auch für `dev`, E2E-Abläufe mit simulierten Server-Antworten

---

## Risiken

| Risiko | Auswirkung | Gegenmaßnahme |
|---|---|---|
| Tricount-Zugang bricht (App-Update, User-Agent veraltet) | Kasse fällt aus | User-Agent per Env-Variable, klare Fehlermeldung, Warteschlange für Ausgaben, Rest der App unabhängig |
| Teilen-Link gelangt nach außen | Fremde könnten euren Tricount ändern | Token nur serverseitig, nie im Client oder Repo |
| Geheimnis landet im öffentlichen Repo | Fremde erhalten Zugriff auf Daten/Dienste | gitleaks (Hook + CI), GitHub Push Protection; im Ernstfall Schlüssel sofort austauschen |
| Fremde erreichen die öffentliche Website | Einblick in eure Daten | Alles hinter Login, Registrierung aus, RLS, `noindex` |
| OCR liest kleine Schrift oder Holo-Karten schlecht | Mehr KI-Fallbacks | Vorverarbeitung justieren (Spike), Fallback kostet nur Cent-Bruchteile |
| Ältere Karten ohne Set-Kürzel | Mehrdeutige Treffer | Name + Nummer + Gesamtzahl, Auswahl aus Kandidaten |
| TCGdex-Preise fehlen | Lücken im Ranking | „—“-Anzeige, Fallback `avg30` |
| Kamera auf iOS (Safari-Eigenheiten) | Scanner geht nicht | Früh auf echtem iPhone testen, Galerie-Upload als Fallback |
| Supabase Free pausiert | App kurz nicht nutzbar | Täglicher Cron hält das Projekt aktiv |
