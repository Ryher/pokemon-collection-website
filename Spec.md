# Spec: PokéScan – Pokémon-Karten-Scanner & Sammlungs-Website

> Status: Entwurf v2 · Stand: 2026-12-15
> Quelle der Wahrheit für *was* gebaut wird. Das *wie/wann* steht in [plan.md](plan.md).

---

## 1. Ziel

Eine Web-App (mobil zuerst, läuft auch am Desktop), mit der **drei Freunde** ihre **gemeinsame** Pokémon-Sammlung pflegen: Karten mit der Handykamera scannen, in die Sammlung übernehmen und mit aktuellen Marktpreisen verfolgen. Gemeinsame Käufe landen in eurem bestehenden **Tricount**. Die Oberfläche ist an die Menüs aus **Pokémon Schwarz/Weiß** angelehnt: Pixel-Optik, dunkle Kacheln mit Reiter-Ecke, cyanfarbene Auswahl, Kästchenraster im Hintergrund.

- **Nutzer:innen:** genau 3 Personen (du und zwei Freunde) mit **einer gemeinsamen Sammlung**. Jede:r hat einen eigenen Login; gespeichert wird, wer eine Karte hinzugefügt hat.
- **Zugang:** Die Website ist öffentlich erreichbar, aber alle Inhalte und Daten sind nur nach Login sichtbar (siehe 4.7).
- **Code und Deployment:** GitHub-Repo `Ryher/pokemon-collection-website`, online über Vercel (siehe 4.6). Das Repo darf öffentlich sein; es enthält keine Geheimnisse und keine Sammlungsdaten.
- **Kartensprachen:** ca. 99 % Deutsch, einzelne japanische und englische Karten.
- **Nicht-Ziel:** Kein Marktplatz, kein Handel in der App, keine kommerzielle Nutzung.

---

## 2. Funktionsumfang

### 2.1 Hauptmenü (Startbildschirm)

Wie Screenshot 1: 2×3 Kacheln auf grauem Kästchenraster, darüber eine schwarze Statusleiste.

| Kachel | Icon (eigenes Pixel-Icon) | Ziel |
|---|---|---|
| **SCANNER** | Kamera mit großem Objektiv | Kamera öffnen, Karte scannen |
| **POKÉDEX** | rotes Handheld-Gerät mit Bildschirm und Linse | Die gemeinsame Sammlung |
| **SHOWROOM** | blauer Pokal | Ruhmeshalle der Top 10 |
| **TRAINER** | gelber Ausweis mit Porträt | Trainerpässe von euch dreien, Statistik, Orden |
| **KASSE** | violette Geldbörse mit Scheinen | Tricount: Ausgaben und Salden |
| **OPTIONS** | grüne, aufgeklappte Handheld-Konsole | Einstellungen |

**Statusleiste** (oben, schwarz): Uhrzeit links; in der Mitte drei Lämpchen `■ TCG  ■ SYNC  ■ TRICOUNT`, die leuchten, wenn der jeweilige Dienst erreichbar ist (wie `IR / ONLINE / WIRELESS`); rechts ein Batterie-Icon, das den Set-Fortschritt des zuletzt bearbeiteten Sets als Füllstand zeigt.

Bedienung: Touch/Klick sowie Pfeiltasten + Enter/Escape. Die ausgewählte Kachel ist blau mit hellblauem Rahmen.

### 2.2 Scanner – Karte scannen & importieren

**Ablauf:**
1. Kamera öffnen (Rückkamera, `getUserMedia`). Ein Rahmen-Overlay im Kartenformat 63×88 mm hilft beim Ausrichten. Alternativ: Bild aus der Galerie hochladen.
2. Auslösen → die Karte wird im Bild gesucht, ausgeschnitten und gerade gezogen. Beim Einzel-Scan bleibt das Foto stehen, bis die Karte gespeichert ist oder „Neues Foto“ gedrückt wird; das Kamerabild läuft so lange nicht sichtbar weiter.
3. **Erkennung in Stufen** (Details in 4.2):
   1. **OCR im Browser (kostenlos):** liest Namen und Kartennummer und vergleicht die besten Treffer mit den offiziellen Bildern.
   2. **KI-Fallback (Claude Vision):** nur wenn die OCR nichts Eindeutiges liefert.
   3. **Manuelle Suche:** Name, Set oder Nummer eintippen.
   - Die App zeigt live, welche Stufe gerade läuft, und danach, ob die OCR gereicht hat oder Claude gefragt wurde (auf dem Foto, als Statusliste, im Bestätigungsdialog und je Karte im Serien-Scan).
4. **Abgleich** mit TCGdex → bis zu 4 Treffer mit Bild zur Auswahl. Fehlt das deutsche Bild, erscheint das Bild der englischen Ausgabe, sonst das eben gemachte Foto (jeweils beschriftet). Nur in diesem letzten Fall wird das Foto beim Hinzufügen gespeichert und danach überall als Kartenbild gezeigt (D11).
5. **Bestätigungsdialog** im B/W-Textbox-Stil („Wildes GLURAK-ex erscheint! Zur Sammlung hinzufügen?“) mit:
   - Kartenbild, Name, Set, Nummer, Seltenheit, Typ, KP
   - **Wert** (30-Tage-Schnitt), der sich beim Ändern von Zustand und Variante sofort anpasst, dazu alle Cardmarket-Preise (30-, 7-, 1-Tages-Schnitt, Trend, günstigstes Angebot)
   - editierbar: Anzahl, Zustand (NM/EX/GD/LP/PL), Variante (Normal/Holo/Reverse), Sprache, Kaufpreis, Notiz
   - optional: „Gehört zu Ausgabe …“ (Verknüpfung mit einer Tricount-Ausgabe, siehe 2.5)
6. „Hinzufügen“ → kurze Fang-Animation (Ball wackelt 3×, *klick*) → Karte ist in der Sammlung.

**Serien-Scan:** Schalter im Scanner, z. B. für ein frisch geöffnetes Booster-Pack.
- Die Kamera bleibt offen. Nach jedem Auslösen landet die Karte in einer Warteschlange (Miniatur-Leiste unten mit Zähler); die Erkennung läuft im Hintergrund weiter, während schon die nächste Karte gescannt wird.
- „Fertig“ öffnet eine Sammelliste: je Karte der beste Treffer mit Bild und Preis, Status-Markierung (sicher / unsicher / nicht erkannt). Unsichere Treffer lassen sich per Tipp korrigieren (Kandidatenauswahl oder manuelle Suche), einzelne Karten entfernen.
- Gemeinsame Felder einmal für alle setzen: Zustand, Sprache, Ausgabe-Verknüpfung (Kaufpreis wird anteilig verteilt).
- „Alle hinzufügen“ übernimmt alles auf einmal (Duplikate erhöhen die Anzahl, der Kaufpreis wird nach Stückzahl gemittelt; hinzugefügte Karten verlassen die Liste sofort, nicht erkannte bleiben), danach eine Zusammenfassung: Anzahl Karten und Gesamtwert des Packs.
- Die Warteschlange übersteht ein Neuladen der Seite (im Browser zwischengespeichert, nur Treffer-Daten, keine Fotos).

**Duplikate:** Ist dieselbe Karte in derselben Variante, Sprache und demselben Zustand schon vorhanden, wird gefragt, ob die Anzahl erhöht werden soll.

### 2.3 Pokédex – die Sammlung

- Eine **gemeinsame Sammlung**; alle drei können Karten hinzufügen, bearbeiten und löschen. Jede Karte zeigt, wer sie hinzugefügt hat (kleiner Avatar).
- Standardansicht im Stil des **Team-Bildschirms** (Screenshot 2):
  - Slot mit cyanfarbenem Rahmen auf dunkelblauem Raster
  - Kartenminiatur statt Sprite
  - Name + Seltenheitssymbol (statt Geschlechtssymbol)
  - „HP-Balken“ = **Preistrend der letzten 30 Tage** (grün: steigt, gelb: stabil, rot: fällt)
  - `Lv.` → Kartennummer, `152/152` → aktueller Wert, z. B. `€ 42,50`
- Alternative Rasteransicht (nur Kartenbilder).
- **Suche** und **Filter**: Set, Typ, Seltenheit, Preisspanne, Sprache, Variante, Duplikate, hinzugefügt von.
- **Sortierung:** Wert, Name, Nummer, zuletzt hinzugefügt, Preisänderung.
- **Detailseite** je Karte: großes Bild mit Holo-Effekt, Metadaten, Wert im eingetragenen Zustand, alle Cardmarket-Preise, Preisverlauf als Diagramm, Kaufpreis vs. aktueller Wert (Gewinn/Verlust), Exemplare mit Zustand, Bearbeiten/Löschen.
- **Gesehen / Gefangen:** *Gefangen* = in der Sammlung, *Gesehen* = auf der Wunschliste (Karte merken, ohne sie zu besitzen). Pro Set eine Fortschrittsanzeige („Gefangen 87 / 193“) und eine Lückenansicht („Dir fehlen noch 11 Karten“). Für den Fortschritt zählen nur die regulär nummerierten Karten; Secret Rares erscheinen als Bonus („87 / 193 (+2)“) und machen ein Set nicht voll.

### 2.4 Showroom – die Ruhmeshalle

Inszenierung wie die **Ruhmeshalle nach dem Sieg über die Top Vier und den Champ**:

- Schwarze Bühne mit blauen Formen; die **10 wertvollsten Karten** (nach aktuellem Marktwert) werden einzeln präsentiert.
- **Reihenfolge:** Platz 10 → Platz 1. Jede Karte fährt ein, dreht sich mit Holo-Glanz und zeigt eine Textbox mit Name, Set und Wert.
- **Hintergrund nach Typ der Karte**, immer in denselben Blautönen: Pflanze = Blätter, Feuer = Flammen, Wasser = Blasen, Elektro = Blitze, Psycho = Ringe, Kampf = Einschläge, Unlicht = Mondsicheln, Metall = Sechskantmuttern, Drache = Zacken, Fee = Funkeln, Farblos und Karten ohne Typ (Trainer, Energie) = Windböen. Es zählt der erste Energietyp auf der Karte; das Gruppenbild behält den Hintergrund des Champs.
- **Platz 1 = „CHAMP“:** eigener Auftritt mit Konfetti/Funkeln und goldenem Rahmen.
- Zum Schluss das **Gruppenbild**: alle 10 Karten nebeneinander, darunter Datum und Gesamtwert („Ruhmeshallen-Eintrag Nr. X“).
- **Steuerung:** automatisch durchlaufen (4 s je Karte), manuell mit Pfeilen/Wischen, Pause. Am Handy reagiert der Holo-Effekt auf die Neigung (Gyroskop, mit Fallback auf Maus/Touch).
- **Historie:** Jedes Mal, wenn sich die Top 10 der Sammlung ändern, entsteht ein neuer Ruhmeshallen-Eintrag. Ältere Einträge lassen sich ansehen.

### 2.5 Kasse – Tricount-Anbindung

Ihr habt schon einen gemeinsamen Tricount; die App wird **mit ihm verbunden**. Dazu nutzt sie den **inoffiziellen, aus der Android-App nachgebauten Tricount-Zugang** (Details in 4.4).

**Funktionen:**
- **Verbinden:** In den Optionen einmalig den Teilen-Link des Tricounts (`tricount.com/tXXXX`) eintragen. Danach wird jede:r der drei App-Nutzer:innen einem Tricount-Mitglied zugeordnet.
- **Übersicht:** die letzten Ausgaben aus dem Tricount und die **Salden je Person** (werden aus den Einträgen berechnet).
- **Ausgabe anlegen:** Titel (z. B. „Display Prismatische Entwicklungen“), Betrag, wer bezahlt hat, Aufteilung (gleich oder individuell) → wird direkt im Tricount angelegt.
- **Ausgabe ↔ Karten:** Beim Scannen lässt sich eine Ausgabe auswählen; deren Betrag wird als Kaufpreis anteilig auf die so markierten Karten verteilt.

**Robustheit:**
- Der Zugang ist inoffiziell und kann bei App-Updates von Tricount brechen (z. B. Fehler „Please update your app“ → User-Agent-Version anheben). Die App zeigt dann eine verständliche Meldung, das Lämpchen „TRICOUNT“ geht aus, und alle anderen Funktionen laufen normal weiter.
- Ausgaben, die nicht gesendet werden konnten, bleiben in der Datenbank vorgemerkt und lassen sich erneut senden. Vor jedem erneuten Senden prüft die App, ob der Eintrag schon im Tricount steht, damit nichts doppelt gebucht wird.
- Der Teilen-Link gibt **Schreibzugriff** auf euren Tricount; er wird nur serverseitig gespeichert und nie an den Browser gegeben.

### 2.6 Trainer – Profile, Statistik & Orden

Jede:r hat einen **eigenen Trainerpass** (wie Screenshot 3). Alle Mitglieder können alle Pässe ansehen; ändern kann man nur den eigenen.

- **Übersicht:** Teamname und die drei Pässe klein (Avatar, Name, Spruch, Lieblingskarten). Tippen öffnet den Pass. Auch der Name unter „Hinzugefügt von“ im Pokédex führt dorthin.
- **Vorderseite:** Name, dabei seit, hinzugefügte Karten und deren Wert, Lieblingstyp, „bester Zug“ (wertvollste selbst hinzugefügte Karte), „Meine Stimmung ist …“ (Wertentwicklung der Sammlung in 7 Tagen).
- **Rückseite** (↔-Knopf): die **drei Lieblingskarten** (die erste groß) und der eigene Spruch.
- **Anpassen:** 3 Lieblingskarten aus der gemeinsamen Sammlung, Spruch (bis 60 Zeichen), 6 Farben, 26 Muster, 10 Rahmen, 8 Schriftfarben, Avatar, Name, Lieblingstyp; der Pass zeigt jede Änderung sofort. Verlässt eine Karte die Sammlung, wird ihr Platz frei.
- **Muster und Rahmen** folgen den Hintergründen der PC-Boxen: Motive Ton in Ton zur Passfarbe (z. B. Blumen, Karo, Bälle, Wellen, Weltraum), Landschaften am unteren Rand (Wald, Stadt, Wüste, Gebirge, Vulkan, Schnee, Höhle, Strand) und Rahmen mit eigenem Charakter (Lagerbox, Goldperlen, Spitze, Ranken, Zacken, Schachbrett, Filmstreifen, Stahlplatten, Hightech). Alles selbst gezeichnet. Jede Schriftfarbe ist auf jeder Passfarbe lesbar (per Test geprüft).
- **Statistikseite:** Sammlungswert über Zeit (Liniendiagramm), Verteilung nach Typ/Set/Seltenheit, Gewinner/Verlierer der Woche und die gemeinsamen **Orden** (Erfolge), z. B. erste Karte, 100 Karten, erstes komplettes Set, Karte über 100 €.

### 2.7 Optionen (im Menü „OPTIONS“ wie im Vorbild)

Tricount-Verbindung (Teilen-Link, Zuordnung der Mitglieder), Teamname, Link zum eigenen Profil, Passwort ändern, Textgeschwindigkeit der Textboxen, Animationen reduzieren, JSON-Export der Sammlung (als Backup), Abmelden.

### 2.8 Bewusst nicht im Umfang (vorerst)

Preisalarme, Tauschliste, Booster-Bilanz, PWA/Offline-Modus, Soundeffekte, gegradete Karten, eigenes Bilderkennungs-Modell. Kann später ergänzt werden.

---

## 3. Design

### 3.1 Leitbild

Eigene Oberfläche, die den Bildschirmen von Pokémon Schwarz/Weiß 2 **so nah wie möglich** kommt: gemessene Farben, gleiche Proportionen der Kacheln, Knöpfe und Leisten, gleiche Hintergrundmuster. Referenz sind die privaten Screenshots in `design/` (gitignored). Alle Icons, Avatare, Muster und Formen werden selbst gezeichnet (SVG/CSS). Sprites, Schriften und Musik aus den Spielen werden nicht übernommen. Kartenbilder kommen über die TCGdex-API.

| Bereich | Vorbild | Merkmale |
|---|---|---|
| Hauptmenü | Menü (C-Gear) | graues Raster, Aktenreiter-Kacheln 124:41, einfarbige schräge Umriss-Icons, Auswahl blau mit hellblau-weißer Linie |
| Login, Profil | Startbildschirm | dunkle Zeilen, großer Ball links, „Spielstand“-Feld, Balken-Knopf mit weißer Linie (aktiv türkis) |
| Pokédex, Sets | Pokédex | rotes Raster, schwarzer Kopf mit gelber Stufenlinie, Zähler auf Hellgrau, schwarze schräge Zeilen mit gelber Klammer, Auswahl braun mit gelber Schrift; Öffnungsanimation mit Ball |
| Karte (Detail, Dialog) | Pokémon-Info | blauer Titelstreifen, dunkelblaue Beschriftungen, Werte auf liniertem Papier |
| Showroom | Ruhmeshalle | schwarze Bühne, blaue Formen passend zum Typ der Karte (2.4), Titel und Name zwischen doppelten blauen Linien |
| Trainerpässe | Trainerpass | kräftiges Blau (oder eine von fünf anderen Farben), schwarzer Rahmen, gelbe Marken, Ring-Emblem (oder anderes Muster), Knopf mit Doppelpfeil |
| Kasse | Beutel | blaues Sternmuster, Einträge als Item-Balken mit Ball-Kappe |
| Optionen | Optionen | schwarz mit grünen Pluszeichen, türkis umrandete Zeilen, alle Möglichkeiten nebeneinander |
| Dialoge, Textboxen | Speichern | weiße Textbox mit grauem Rahmen, dunkles Feld, sechseckige JA/NEIN-Knöpfe |

### 3.2 Farbpalette (an den Screenshots gemessen)

Alle Werte stehen in `styles/tokens.css`. Die wichtigsten:

| Token | Hex | Verwendung |
|---|---|---|
| `--bg-grid` / `--bg-grid-line` | `#4A4A4A` / `#393939` | Menü-Raster |
| `--bar-black`, `--bar-line-1…4` | `#181818`, … | Statusleiste mit Metallkante |
| `--tile` / `--tile-2` / `--tile-line` | `#212121` / `#424242` / `#CECECE` | Menükachel |
| `--select` / `--select-2` / `--select-border` | `#215A7B` / `#103952` / `#84B5FF` | Auswahl |
| `--choice` / `--choice-line` | `#393952` / `#9C9CAD` | sechseckige Knöpfe |
| `--focus` / `--focus-light` | `#21DEC6` / `#B5FFEF` | Fokus, aktiver Balken |
| `--dex-red` / `--accent-yellow` | `#BD2110` / `#FFCE29` | Pokédex |
| `--paper` / `--navy` / `--strip-blue` | `#D6DEE7` / `#202841` / `#1094E7` | Karten-Info |
| `--card-blue` / `--card-blue-light` | `#295ADE` / `#4284EF` | Trainerpass (weitere Farben: `--pass-*`) |
| `--bag-blue` / `--bag-star` | `#216BD6` / `#005AAD` | Kasse |
| `--row-text` / `--row-line` / `--plus` | `#42DEE7` / `#63B5B5` / `#183931` | Optionen |
| `--hall-a…f`, `--hall-line` | Blautöne | Ruhmeshalle |
| `--hp-green/yellow/red` | `#58D058` / `#F8C830` / `#F04838` | Trend |

Menü-Icons in Kachel-Reihenfolge: Pfirsich, Rot, Blau, Gelb, Violett, Grün. Wo das Original zu wenig Kontrast hat (z. B. ausgeschaltete Lämpchen), ist die Farbe heller, damit WCAG AA eingehalten wird.

### 3.3 Typografie & Formen

- **Eine Pixel-Schrift für alles:** *Handjet* (OFL), schmal und hoch wie in den Spielen. Ihre durchgestrichene Null liest sich wie eine 8, darum kommt die „0“ aus einer eigenen Ein-Zeichen-Schrift (`app/fonts/`, aus Handjet abgeleitet). Titel und Knöpfe in Großbuchstaben, weiß mit hartem grauem Schatten; auf Weiß grau mit hellem Schatten.
- **Kacheln:** Reiter-Ecke oben links, 45°-Schräge, die als Diagonale in der Kachel weiterläuft.
- **Knöpfe:** Sechseck mit heller Linie; auf dem Startbildschirm breite Balken.
- **Fußleiste:** Titel links, rechts rotes Kreuz (Hauptmenü, auf Unterseiten) und blauer Pfeil (zurück).
- **Pixelgrafik:** Menü-Icons auf 36er-Raster (helle Linie, Halbton an den Treppenstufen, dunkler Körper, dicke Kante rechts und unten), Avatare auf 20er-Raster, Symbole klein, harte Schatten. Browser- und Homescreen-Symbol: die Kamera auf Blau.
- **Textboxen** für Dialoge: Text erscheint Zeichen für Zeichen (abschaltbar), ▼-Pfeil wippt zum Weiterklicken.

### 3.4 Animation

- Menü: Auswahlrahmen pulsiert leicht; Seitenwechsel mit horizontalem Wisch-Übergang.
- Scan-Erfolg: Fang-Animation (Ball wackelt 3×).
- Pokédex: Beim Öffnen aus dem Hauptmenü teilt sich ein großer Ball entlang der Diagonale.
- Showroom: blaue Formen fahren ein, Holo-Glanz (CSS-Verlauf + `mix-blend-mode`), Konfetti beim Champ.
- `prefers-reduced-motion` und die Option „Animationen reduzieren“ werden respektiert (dann nur Überblendungen).

### 3.5 Responsiveness

- **Mobil (Hochformat):** Menü 2×3, Statusleiste oben, Fußleiste mit Zurück-Button unten (wie der Touchscreen des DS).
- **Desktop:** zentrierter „Bildschirm“ mit max. 960 px Breite.

---

## 4. Technik

### 4.1 Stack

| Bereich | Wahl | Begründung |
|---|---|---|
| Frontend + Backend | **Next.js (App Router) + TypeScript** | Ein Projekt; Server-Routen halten Schlüssel und den Tricount-Zugang geheim |
| Styling | CSS Modules + CSS-Variablen | Volle Kontrolle für die Pixel-Optik |
| Datenbank/Auth | **Supabase** (Postgres, Login mit E-Mail + Passwort) | Gemeinsame Daten für 3 Personen, kostenloser Tarif reicht |
| ORM | Drizzle ORM | Typsicher, leichtgewichtig |
| Kartendaten & Preise | **TCGdex API** | Kostenlos, kein Schlüssel nötig, DE/EN/JA, Cardmarket-Preise in EUR (täglich aktualisiert) |
| OCR | **Tesseract.js** (im Browser, Web Worker) | Kostenlos, keine Serverlast |
| KI-Fallback | **Claude Vision API**, Modell per `VISION_MODEL` einstellbar, Standard `claude-haiku-5-5` | Nur, wenn die OCR nicht reicht; ca. 0,03 Cent pro Scan |
| Tricount | eigener TS-Client nach der inoffiziellen HTTP-Doku (4.4) | Läuft serverseitig in Next.js |
| Diagramme | Recharts oder uPlot | Preisverlauf |
| Hosting | **GitHub → Vercel** (Auto-Deploy bei jedem Push) | HTTPS für die Kamera, Server-Routen, Cron |
| CI | GitHub Actions (Lint, Typecheck, Tests) | Läuft bei jedem Push/PR |
| Tests | Vitest + Playwright | Unit- und E2E-Tests |

### 4.2 Kartenerkennung

**Was TCGdex zur eindeutigen Identifikation braucht:** die Karten-ID `{setId}-{localId}`, z. B. `sv02-001` → `GET /v2/de/cards/sv02-001`. Es reichen also **Set** und **Nummer im Set**. Die Variante (normal/holo/reverse) gehört nicht zur ID, sondern ist eine Eigenschaft des eigenen Exemplars und bestimmt, welcher Preis gilt.

**Was auf der Karte steht und wie es zugeordnet wird:**

| Kartenära | Aufdruck unten links | Zuordnung |
|---|---|---|
| Karmesin & Purpur (ab 2023) | `PAL DE 001/193` | Kürzel `PAL` → Set über `abbreviation.official` (Tabelle aus allen Sets, einmalig geladen und gecacht) + Nummer `001` → eindeutig |
| Ältere Karten (Schwert & Schild und früher) | Set-Symbol + `001/202` | Name + Nummer + Gesamtzahl (`cardCount.official`) → meist 1 Treffer, sonst Auswahl aus wenigen Kandidaten |
| Japanische Karten | Set-Code, z. B. `SV2a 001/165` | Code entspricht direkt der TCGdex-Set-ID unter `/v2/ja/` (z. B. `S9`) |
| Secret Rares | `201/193` (Nummer > Gesamtzahl) | wie oben, Nummer ist trotzdem gültig |

**Pipeline** (Details und Messwerte: `docs/decisions/002-recognition.md`):
1. **Karte finden:** Die vier Kanten der Karte werden im Foto gesucht, die Karte wird entzerrt und auf eine feste Größe gebracht. So stehen Name und Nummer immer an derselben Stelle.
2. **Stufe 1 – OCR (Tesseract.js, `deu+eng`, im Browser):** einzelne Zeilen (Name oben, Nummer unten links oder rechts) werden ausgeschnitten, vereinheitlicht und in zwei Fassungen gelesen.
   - `POST /api/scan/match` vergleicht die Texte unscharf mit **allen** Karten der Sprache (Liste im Speicher des Servers) und liefert die besten Treffer; steht offensichtlich eine englische Karte im Bild, wird dort gesucht.
   - Der Browser vergleicht die Bilder dieser Treffer mit dem Foto. Sicher ist ein Treffer nur, wenn Text **und** Bild passen und kein anderer Treffer nah dran ist. Sonst wird gründlicher gelesen.
3. **Stufe 2 – KI-Fallback** (`POST /api/scan/vision`), wenn Stufe 1 nichts Sicheres liefert: Bild an Claude Vision, Antwort als strukturiertes JSON, mit Zod validiert → derselbe Abgleich wie in Stufe 1.
4. **Stufe 3 – manuelle Suche**, wenn alles scheitert.
5. Die Nutzerin bzw. der Nutzer bestätigt **immer** den Treffer. Gespeichert wird, welche Stufe getroffen hat (für Statistik und Feinjustierung).

**Hinweise:**
- Die Namenssuche bei TCGdex liefert auch Karten aus dem digitalen *TCG Pocket* (Serie `tcgp`, Sets wie `A1`). Diese werden herausgefiltert.
- Japanische Karten: OCR für Japanisch ist schwach. Für `JA` springt die App direkt zum KI-Fallback.
- **Kosten des KI-Fallbacks** (Preise pro 1 Mio. Tokens; ein Kartenbild hat ca. 1 000–1 500 Tokens):

  | Modell | Input / Output | ca. pro Scan | 1 000 Scans |
  |---|---|---|---|
  | `claude-haiku-5-5` (Standard) | $0,10 / $0,50 | ~0,03 Cent | ~0,30 $ |
  | `claude-sonnet-5-5` | $2 / $10 | ~0,6 Cent | ~6 $ |
  | `claude-opus-5-5` | $4 / $20 | ~1 Cent | ~10 $ |

  Weil nur ein Teil der Scans den Fallback braucht, liegen die realen Kosten darunter. Ein API-Konto mit aufgeladenem Guthaben ist trotzdem nötig. Rate-Limit: 100 KI-Scans pro Person und Tag.

### 4.3 Preise

- Quelle: TCGdex `pricing.cardmarket` (`trend`, `avg1/7/30`, `low`, jeweils auch als `-holo`-Variante) und, falls vorhanden, `pricing.tcgplayer`.
- Marktpreis je Exemplar: der **30-Tage-Schnitt**. Normal und Holo → `avg30` (Fallback `trend`); **Reverse Holo** → `avg30-holo` (Fallback `trend-holo`). Laut Spike gilt der Basispreis für den Standarddruck der Karte, egal ob holo; die `-holo`-Felder sind der Reverse-Druck (Beispiel: Glutexo `sv04.5-110`, nur holo, Preis in `trend`).
- **Wert nach Zustand:** Cardmarket liefert über TCGdex keine Preise je Zustand. Der Wert ist darum eine **Schätzung**: Marktpreis × Faktor (NM 100 %, EX 85 %, GD 70 %, LP 50 %, PL 35 %), mindestens 1 Cent. Dieselbe Rechnung gilt überall: Dialog, Pokédex, Showroom, Statistik, Verlauf. Die Faktoren stehen in `lib/tcgdex/pricing.ts` und in der Datenbankfunktion `condition_factor` (ein Test vergleicht beide).
- **Täglicher Snapshot** (Vercel Cron) aller Karten der Sammlung → Tabelle `price_snapshots` → Grundlage für Verlauf, Trend-Balken, Showroom-Ranking und Statistik.
- Fehlt ein Preis (`null`), erscheint „—“, und die Karte zählt nicht zum Ranking.

### 4.4 Tricount (inoffizieller Zugang)

Grundlage: die reverse-engineerte HTTP-Doku des Projekts `elrandar/tricount-api` (MIT-Lizenz). Wir bauen einen kleinen eigenen TypeScript-Client danach.

- **Basis-URL:** `https://api.tricount.bunq.com`
- **Header bei jedem Request:** `User-Agent` (Android-App-Kennung, z. B. `com.bunq.tricount.android:RELEASE:<version>:…`, in `TRICOUNT_USER_AGENT` konfigurierbar), `app-id` (UUID der Installation), `X-Bunq-Client-Request-Id` (neue UUID je Request), `X-Bunq-Client-Authentication` (Token).
- **Einmalige Einrichtung:** App-ID (UUID) und RSA-2048-Schlüsselpaar (PEM, PKCS1) erzeugen → `POST /v1/session-registry-installation` → Token und User-ID speichern. Bei 401 neu registrieren.
- **Tricount verbinden:** `POST /v1/user/{userId}/registry-synchronization` mit dem Token aus dem Teilen-Link → Registry-ID; lesen über `GET /v1/user/{userId}/registry?public_identifier_token=…`.
- **Mitglieder:** aus `memberships` der Registry (UUID + Anzeigename) → Zuordnung zu den 3 App-Nutzer:innen.
- **Ausgabe anlegen:** `POST /v1/user/{userId}/registry/{registryId}/registry-entry` mit `amount` (negativ als Dezimal-String, EUR), `membership_uuid_owner` (Zahler:in), `allocations` (Typ `AMOUNT` oder `RATIO`), `type_transaction: "NORMAL"`, `date` im Format `YYYY-MM-DD HH:MM:SS.ffffff`. Kein Feld `type` mitsenden.
- **Salden:** gibt es nicht als Endpoint; sie werden aus `all_registry_entry` und den `allocations` berechnet.
- **Speicherung:** Installation (App-ID, Schlüssel, Token, User-ID) und Teilen-Token in einer Server-Tabelle `tricount_connection`, nur mit Service-Rolle lesbar.

### 4.5 Datenmodell (Kern)

Es gibt **eine** Sammlung. `user_id`-Felder bedeuten nur „wer hat das gemacht“, nicht „wem gehört das“.

```
members           user_id PK (Supabase Auth), display_name, avatar, tricount_member_uuid?,
                  motto?, favorite_type?, pass_color?, pass_pattern?, pass_frame?, pass_text?,
                  created_at                     -- genau 3 Einträge = wer Zugriff hat
team              id PK (eine Zeile), name, created_at
cards             id (tcgdex_id) PK, lang, name, set_id, set_name, set_code?, number,
                  set_total, rarity, types[], hp, image_url, updated_at   -- Cache aus TCGdex
sets              id PK, lang, name, abbreviation?, total_official, serie_id, updated_at
collection_items  id, card_id → cards, quantity, condition, variant, language,
                  purchase_price_eur?, expense_id?, notes, scan_stage, added_by → members,
                  created_at, updated_by?, updated_at
wishlist_items    id, card_id, added_by, created_at
price_snapshots   card_id, date, trend, trend_holo, avg30, avg30_holo, low
                  (PK: card_id + date)
card_photos       card_lang + card_id PK, image (JPEG, Base64), added_by, updated_at
                  -- nur Karten ohne offizielles Bild
profile_favorites user_id + slot (1–3) PK, item_id → collection_items
                  -- Lieblingskarten; alle Mitglieder lesen, nur die eigenen ändern
hall_of_fame      id, created_at, total_value, entries jsonb (10 × card_id + wert)
expenses          id, created_by, title, amount_eur, paid_by_member_uuid, split jsonb,
                  tricount_entry_id?, sync_status (pending|synced|failed), created_at
achievements      key PK, unlocked_at, unlocked_by?
tricount_connection  id, app_id, private_key, public_key, token, user_id, registry_id,
                  share_token, updated_at          -- nur serverseitig
```

### 4.6 Deployment über GitHub

- **Repo:** `https://github.com/Ryher/pokemon-collection-website` (Branch `main` = Produktion).
- **Vercel** ist mit dem Repo verbunden: Jeder Push auf `main` wird automatisch live geschaltet; Pull Requests bekommen eine Vorschau-URL.
- **Warum nicht nur GitHub Pages?** Pages liefert nur statische Dateien aus. Die App braucht aber Server-Code für den geheimen Tricount-Zugang, den API-Schlüssel und den täglichen Preis-Cron.
- **Öffentlich oder privat?** Für Vercel muss das Repo **nicht** öffentlich sein; ein privates Repo eines persönlichen GitHub-Kontos lässt sich genauso verbinden. Die Website ist in beiden Fällen öffentlich erreichbar. Die Regeln in 4.8 gelten trotzdem, damit das Repo jederzeit öffentlich sein könnte.
- **GitHub Actions:** Lint, Typecheck, Tests und Secret-Scan (gitleaks) bei jedem Push/PR.
- **Secrets:** in den Vercel-Umgebungsvariablen, nie im Repo.

### 4.7 Zugriffsschutz der Website

- **Login mit E-Mail + Passwort** (Supabase Auth). **Registrierung ist abgeschaltet**; die 3 Konten werden einmalig im Supabase-Dashboard angelegt. „Passwort vergessen“ läuft per E-Mail-Link.
- **Alles hinter dem Login:** Ein Next.js-Proxy (`proxy.ts`, früher „Middleware“) leitet jede Seite und jede API-Route ohne gültige Sitzung auf `/login` um (Ausnahmen: `/login`, statische Assets und die Cron-Route mit eigenem Secret). Ohne Login sieht man nur die Login-Seite.
- **Row Level Security in Supabase** auf jeder Tabelle: Lesen und Schreiben nur für eingeloggte Nutzer:innen, die in `members` stehen. Der öffentliche Supabase-Schlüssel (`anon key`) im Browser ist damit wertlos ohne Login.
- **Zweite Absicherung:** Server-Routen prüfen zusätzlich, ob die Sitzung zu einem Eintrag in `members` gehört.
- **Brute-Force-Schutz:** Supabase-Rate-Limits für Logins; Passwörter mit mindestens 12 Zeichen.
- `noindex` für Suchmaschinen (`robots.txt` + Meta-Tag).
- API-Schlüssel, Tricount-Zugangsdaten und Teilen-Token nur serverseitig.
- Scan-Bilder werden nach der Erkennung verworfen. Einzige Ausnahme: das Foto einer hinzugefügten Karte, für die es kein offizielles Bild gibt (nur für Mitglieder lesbar, D11).
- Cron-Routen sind mit `CRON_SECRET` geschützt.

### 4.8 Regeln für das (öffentliche) Repo

Was **nie** ins Repo darf:
- `.env`-Dateien, API-Schlüssel, Supabase-Service-Key, `CRON_SECRET`, Tricount-Zugangsdaten und Teilen-Link
- E-Mail-Adressen, Namen oder sonstige persönliche Daten von euch dreien
- Sammlungsdaten (Exporte, Datenbank-Dumps), Scan-Fotos, Tricount-Daten
- Test-Fixtures mit echten Daten (Fotos für OCR-Tests liegen in einem gitignorten Ordner `fixtures/private/`)

Wie das sichergestellt wird:
- `.gitignore` für `.env*` (außer `.env.example`), `fixtures/private/`, `exports/`, `*.dump`
- `.env.example` nur mit Platzhaltern
- **gitleaks** als Pre-Commit-Hook und in GitHub Actions
- GitHub **Secret Scanning + Push Protection** im Repo aktivieren
- Konfiguration, die personenbezogen ist (z. B. Teamname, Mitglieder), liegt in der Datenbank, nicht im Code
- Falls doch einmal ein Geheimnis committet wurde: sofort den Schlüssel austauschen (Löschen aus der Historie reicht nicht)

---

## 5. Nicht-funktionale Anforderungen

- **Performance:** Scan bis Ergebnis < 3 s mit OCR, < 5 s mit KI-Fallback (Median); Pokédex mit 2 000 Karten scrollt flüssig (Virtualisierung).
- **Kompatibilität:** aktuelle Chrome- und Safari-Versionen auf Android und iOS; Desktop Chrome/Firefox/Edge.
- **Barrierefreiheit:** Tastaturbedienung überall, Kontraste mindestens WCAG AA, Alt-Texte für Kartenbilder.
- **Sprache:** Oberfläche auf Deutsch; Kartendaten in der Sprache der Karte (meist DE).
- **Kosten:** Vercel Hobby + Supabase Free = 0 €; dazu nur der KI-Fallback (Cent-Beträge). Hinweis: Supabase pausiert inaktive Free-Projekte; der tägliche Preis-Cron hält es aktiv.

---

## 6. Rechtliches

Privates, nicht-kommerzielles Fanprojekt. „Pokémon“ ist eine Marke von Nintendo/Creatures/GAME FREAK/The Pokémon Company. Keine Spiel-Assets übernehmen, alles selbst gestalten. Im Footer steht ein Hinweis, dass keine Verbindung zu den Rechteinhabern besteht. Der Tricount-Zugang ist inoffiziell und nicht von Tricount/bunq unterstützt; ihr nutzt ihn auf eigenes Risiko und nur für euren eigenen Tricount.

---

## 7. Entscheidungen

| # | Entscheidung | Stand |
|---|---|---|
| D1 | 3 Nutzer:innen mit eigenem Login, **eine gemeinsame Sammlung** | entschieden |
| D7 | Alles hinter Login (E-Mail + Passwort, keine Registrierung), Repo enthält keine Geheimnisse/Daten | entschieden |
| D8 | Textgeschwindigkeit und „Animationen reduzieren“ werden pro Gerät gespeichert (localStorage), nicht in der Datenbank | entschieden |
| D9 | Tricount: Sitzung wird gespeichert und wiederverwendet; eine beigetretene Installation kann sich nicht neu registrieren, bei Ablauf entsteht eine neue Installation | entschieden (Befund Phase 8) |
| D10 | Wertverlauf der Sammlung rechnet mit den heutigen Stückzahlen (keine Historie der Stückzahlen). Fehlt für einen Tag ein Preis, gilt der nächstliegende bekannte, damit neue Karten nicht wie ein Kurssprung aussehen | entschieden |
| D11 | Eigene Kartenfotos werden nur dauerhaft gespeichert, wenn es weder ein Bild in der Kartensprache noch ein englisches gibt (per RLS erzwungen). Erscheint später ein offizielles Bild oder verlässt die Karte die Sammlung, löscht der tägliche Job das Foto. Ablage in Postgres (ca. 100 KB je Karte), damit dieselben Zugriffsregeln gelten | entschieden |
| D12 | Kein Team-Pass: jede:r hat ein eigenes, für alle Mitglieder sichtbares Profil. Die Orden gehören der gemeinsamen Sammlung und stehen auf der Statistikseite | entschieden |
| D13 | Kartenwert = 30-Tage-Schnitt × geschätzter Faktor für den Zustand (4.3) | entschieden, Faktoren jederzeit anpassbar |
| D2 | Tricount über inoffiziellen Zugang, bestehender Tricount wird verbunden | entschieden |
| D3 | Erkennung: OCR zuerst (kostenlos), Claude Vision nur als Fallback, Standardmodell `claude-haiku-5-5` | Vorschlag, Modell jederzeit per Env-Variable änderbar |
| D4 | Hosting: Code auf GitHub, Auto-Deploy auf Vercel | Vorschlag |
| D5 | Kartensprachen DE (Standard), EN und JA unterstützt | entschieden |
| D6 | Extras aus 2.8 zurückgestellt; Serien-Scan ist im Umfang | entschieden |
