# Sports Monitor – Freie Tennisplätze in Bochum

Lokale Web-App, die die freien Platzzeiten der Bochumer Tennisvereine an einem Ort zeigt.
Gebucht wird nicht in der App, sondern per Link direkt im Buchungssystem des Vereins.
Architektur, Recherche und Fahrplan: [UMSETZUNGSPLAN.md](UMSETZUNGSPLAN.md).

## Voraussetzungen

- Node.js ≥ 22.12 (getestet mit 26, siehe `.nvmrc`; mit nvm-windows: `nvm use 26.15.1`)

## Starten

**Im Alltag (Windows):** Doppelklick auf `Tennis-starten.cmd` im Projektordner. Die Datei
findet Node 26 (nvm-windows) selbst, installiert und baut nur bei Bedarf, startet den Server
und öffnet den Browser. Läuft die App schon, öffnet sie nur den Browser. Beenden: Fenster
schließen.

Manuell:

```bash
npm install
npm run build
npm start            # http://localhost:3000
```

Zum Entwickeln: `npm run dev`. Vom Handy im selben WLAN: `npm start -- -H 0.0.0.0`, dann
`http://<PC-IP>:3000` aufrufen. Bitte nicht ins Internet freigeben.

## Befehle

| Befehl                    | Zweck                                                    |
| ------------------------- | -------------------------------------------------------- |
| `npm test`                | alle Tests                                               |
| `npm run test:coverage`   | Tests mit Coverage-Report (`coverage/index.html`)        |
| `npm run check`           | Typecheck + Lint + Tests mit Coverage-Schwellen          |
| `npm run check:providers` | Live-Prüfung aller angebundenen Quellen (`[YYYY-MM-DD]`) |
| `npm run format`          | Code formatieren (Prettier)                              |

## Konfiguration

- **Vereine, Gastregeln, Saisons:** `data/clubs/bochum.json`. Die Datei wird beim Start validiert; Tippfehler führen zu einer klaren Fehlermeldung.
- **Abrufverhalten:** Umgebungsvariablen, siehe `.env.example`.

## API

`GET /api/availability?date=YYYY-MM-DD&from=18&to=21&kind=indoor|outdoor|all&guests=only|all&min=60`
liefert dieselben Daten wie die Startseite als JSON.
