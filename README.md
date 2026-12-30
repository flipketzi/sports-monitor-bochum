# 🎾 Sports Monitor – Freie Tennisplätze in Bochum

**Wann ist heute Abend irgendwo in Bochum ein Platz frei?** Statt neun Buchungsseiten
nacheinander abzuklappern, zeigt Sports Monitor die freien Zeiten von **14 Vereinen mit
23 Anlagen** – Halle und Freiplatz – auf einer Seite. Gebucht wird nicht in der App, sondern
mit einem Klick direkt im Buchungssystem des Vereins.

Architektur, Recherche und Fahrplan: [UMSETZUNGSPLAN.md](UMSETZUNGSPLAN.md).

## Was die App kann

| Ansicht                     | Wofür                                                                                                        |
| --------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **Tag** (`/`)               | Freie Zeiten aller Vereine an einem Tag, gefiltert nach Uhrzeit, Halle/Freiplatz, Gastspiel und Mindestdauer |
| **Woche** (`/woche`)        | 15 Tage × alle Vereine für deine Wunschzeit – wo klappt es am Donnerstag?                                    |
| **Verein** (`/verein/<id>`) | Anlagen, Gastregeln, Saison und 14-Tage-Vorschau eines Vereins                                               |
| **Status** (`/status`)      | Welche Quelle antwortet gerade, welche hakt                                                                  |

Dazu:

- ⭐ **Favoriten** – Lieblingsvereine nach oben holen oder nur sie anzeigen
- 📍 **Entfernung** – Startpunkt (Stadtteil oder „Mein Standort“) wählen, nach Nähe sortieren, Route öffnen
- 💶 **Preise** – €/h, sofern das Buchungssystem sie ohne Anmeldung zeigt; nach Preis sortieren
- 🌧️ **Regenrisiko** – Open-Meteo-Vorhersage direkt an den Freiplätzen
- 🔗 **Deep Links** – jeder freie Slot führt direkt zur Buchungsseite

Angebunden sind BookAndPlay, eBuSy, ActiveCourt und tennisclubnet. Vereine ohne Online-System
erscheinen mit ihren Kontaktinfos.

## Schnellstart

Voraussetzung: **Node.js ≥ 22.12** (getestet mit 26, siehe `.nvmrc`; mit nvm-windows:
`nvm use 26.15.1`).

**Passwort festlegen:** Die App ist durch eine Passwortmaske geschützt. Lege dafür eine Datei
`.env.local` an (wird nicht committet):

```bash
SPORTS_MONITOR_PASSWORD=dein-passwort
```

Nach der Eingabe bleibt der Browser 400 Tage entsperrt. Wird das Passwort geändert, müssen
alle Browser es neu eingeben. Ohne gesetztes Passwort bleibt die App gesperrt.

**Im Alltag (Windows):** Doppelklick auf `Tennis-starten.cmd`. Das Skript findet Node selbst,
installiert und baut nur bei Bedarf, startet den Server und öffnet den Browser. Läuft die App
schon, öffnet es nur den Browser. Beenden: Fenster schließen.

Manuell:

```bash
npm install
npm run build
npm start            # http://localhost:3000
```

Zum Entwickeln: `npm run dev`.

**Ohne Internet ausprobieren:** `SPORTS_MONITOR_DEMO=1 npm start` nutzt erfundene,
reproduzierbare Daten und fragt keine echte Quelle ab.

## Rücksichtsvoll abrufen

Die App ist für den **privaten Gebrauch** gedacht:

- Abgerufen wird nur, wenn du eine Seite öffnest – kein Vorab-Crawling.
- Pro Host gilt ein Ratenlimit, Antworten werden zwischengespeichert.
- Personenbezogene Daten aus Buchungsplänen werden weder gespeichert noch geloggt.

Auf einem Server die App nur über HTTPS betreiben (z. B. hinter Caddy oder nginx) und
`SPORTS_MONITOR_PASSWORD` als Umgebungsvariable setzen. Das Zugangs-Cookie wird dann nur über
HTTPS gesendet.

## Befehle

| Befehl                    | Zweck                                                    |
| ------------------------- | -------------------------------------------------------- |
| `npm test`                | alle Unit- und Komponententests (Vitest)                 |
| `npm run test:coverage`   | Tests mit Coverage-Report (`coverage/index.html`)        |
| `npm run check`           | Typecheck + Lint + Tests mit Coverage-Schwellen (95 %)   |
| `npm run e2e`             | Build + Playwright-Tests im Demo-Modus (Edge)            |
| `npm run check:providers` | Live-Prüfung aller angebundenen Quellen (`[YYYY-MM-DD]`) |
| `npm run format`          | Code formatieren (Prettier)                              |

## Konfiguration

- **Vereine, Anlagen, Gastregeln, Saisons, Koordinaten, Startpunkte:** `data/clubs/bochum.json`.
  Die Datei wird beim Start validiert; Tippfehler führen zu einer klaren Fehlermeldung.
- **Passwort, Abrufverhalten** (Ratenlimit, Timeout …): Umgebungsvariablen, siehe `.env.example`.

## Aufbau

```
src/
  app/         Seiten, Server Actions, API-Route
  components/  UI (testbar ohne Next-Laufzeit)
  server/      Abruf-Service, Cache, Wetter, Cookies
  providers/   ein Adapter je Buchungssystem (+ Demo)
  domain/      reine Logik: Slots, Filter, Woche, Entfernung, Preise
  config/      Schema und Laden der Vereinsdaten
```

Abhängigkeiten zeigen nur nach unten: `app → components → server → providers → domain/config`.
Ein neues Buchungssystem ist ein neuer Adapter in `src/providers/` plus ein Eintrag in der
Registry.

## API

`GET /api/availability?date=YYYY-MM-DD&from=18&to=21&kind=indoor|outdoor|all&guests=only|all&min=60`
liefert dieselben Daten wie die Startseite als JSON.
