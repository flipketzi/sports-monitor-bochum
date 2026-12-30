# Umsetzungsplan: Sports Monitor – Tennisplatz-Verfügbarkeit Bochum

> Stand: 30.12.2026 · Status: **Phasen 1–5 abgeschlossen** (eBuSy, BookAndPlay, Active-Court live: 12 Vereine; Redesign „Platztafel“; Wochenübersicht, Status- und Vereinsseite, Favoriten, Entfernung, Preise, Regenvorhersage; E2E-Tests) · Offen: optional RUB-Hochschulsport, Phase 6

## 1. Ziel und Scope

Eine schlanke Webanwendung, die **freie Tennisplatz-Zeiten der Bochumer Vereine an einem Ort bündelt**.
Die Buchung selbst erfolgt **nicht** in der App, sondern per Deep-Link im jeweiligen Vereinssystem.

**Im Scope (MVP)**

- Übersicht freier Slots pro Tag über alle angebundenen Vereine
- Filter: Datum, Zeitfenster, Halle/Freiplatz, Belag, „Gäste können buchen“
- Pro Verein: Infos (Adresse, Gastregeln, Preis, falls bekannt) + Link „Beim Verein buchen“
- Vereine ohne Online-System erscheinen als **Info-Eintrag** (Telefon/E-Mail/Website)

**Bewusst außerhalb des Scopes (vorerst)**

- Buchung, Bezahlung, Nutzerkonten
- Speichern von Belegungsdaten über die Zwischenspeicherung hinaus (keine Historie)
- Andere Städte (Architektur ist aber darauf ausgelegt)

## 2. Rechercheergebnisse

### 2.1 Vereine und Buchungssysteme in Bochum

| #   | Verein                                           | Stadtteil    | Buchungssystem                                                                                            | Belegung öffentlich            | Gäste                                          | Plätze                          |
| --- | ------------------------------------------------ | ------------ | --------------------------------------------------------------------------------------------------------- | ------------------------------ | ---------------------------------------------- | ------------------------------- |
| 1   | TG Bochum 1949 (TG 49)                           | Ostfeldmark  | **eBuSy** – `tg49.ebusy.de/halle`, `/aussen`                                                              | ja (verifiziert)               | ja (20 €/h, Registrierung)                     | 13 außen + 3–4 Halle            |
| 2   | TC Südpark                                       | Wiemelhausen | **eBuSy** – `tc-suedpark.ebusy.de/court-module/1348` (Halle), `/lite-module/1727` (außen + Traglufthalle) | ja                             | vermutl. mit Registrierung                     | 9 außen + Halle + Traglufthalle |
| 3   | TC Weitmar 09                                    | Weitmar      | **eBuSy** – `tennis-bochum-tcweitmar09.ebusy.de/court-module/435` (Halle), `/lite-module/1734` (außen)    | ja                             | Halle: Registrierung; außen: 10 €/h Gastgebühr | außen + Halle                   |
| 4   | SV Langendreer 04/13                             | Langendreer  | **eBuSy** – `svlangendreer04.ebusy.de/court-module/2891` (Halle), `/lite-module/2890` (außen)             | ja                             | unklar                                         | 3 Halle + außen                 |
| 5   | TC RW Bochum-Werne                               | Werne        | **eBuSy** – `tc-rw-bochum-werne.ebusy.de/court-module/260`                                                | ja                             | ja (Nichtmitgliederpreise)                     | Halle + außen                   |
| 6   | TC Freigrafendamm                                | Altenbochum  | **BookAndPlay** – `directAccess?id=WTV-4010601`                                                           | ja                             | ja (Halle)                                     | 8 außen + 1 Halle               |
| 7   | TC Rechen im Wiesental                           | Innenstadt   | **BookAndPlay** – `directAccess?id=WTV-4010603`                                                           | ja                             | vermutl.                                       | 8 außen + 2 Halle               |
| 8   | TG Friederika                                    | Altenbochum  | **BookAndPlay** – `platz_buchen?id=WTV-996633`                                                            | ja                             | ja                                             | Platz 1–6                       |
| 9   | TC RW Stiepel 1925                               | Stiepel      | **BookAndPlay** – `platz_buchen?id=WTV-3163`                                                              | ja (verifiziert, inkl. Preise) | Halle ja; außen Gästeregelung                  | 12 Sand + 3 Halle               |
| 10  | THC im VfL Bochum 1848                           | Grumme       | **BookAndPlay** – `directAccess?id=WTV-5163&resGrp=380`                                                   | ja                             | vermutl.                                       | außen + 3 Halle                 |
| 11  | TC Grün-Weiß Bochum 1973                         | Ostfeldmark  | **Active-Court** (forumedia) – `tennishalle-bochum.de/reservations.php`                                   | ja                             | ja                                             | 9 außen + 3 Halle               |
| 12  | TC Blau-Weiß Harpen                              | Harpen       | **Active-Court** – `tennishalle-harpen.de/reservations.php`                                               | ja                             | ja (Nichtmitgliederpreise)                     | 8 Sand + 3 Halle                |
| 13  | TC Bochum-Süd                                    | Linden       | **tennis-club.net** (Jalix, SPA im iframe, `app.tennis-club.net/?tvid=6918`)                              | unklar                         | ja („als Gast buchen“)                         | 6 Sand + 2 Halle                |
| 14  | TC RW Wattenscheid 1949                          | Wattenscheid | keins (Halle telefonisch/E-Mail)                                                                          | nein                           | ja                                             | 4 Sand, Traglufthalle           |
| 15  | Hochschulsport RUB                               | Querenburg   | Hochschulsport-Buchungsportal (Semester-Slots)                                                            | teilweise                      | ja (15 €/Slot extern)                          | außen                           |
| –   | TC Gerthe, Teutonia Riemke, RG Linden-Dahlhausen | –            | keins / unbekannt                                                                                         | –                              | meist nein                                     | außen                           |

Wahrscheinlich inaktiv oder unklar: LTC Langendreer, TC Berger Mühle, TC BW 75, WTC Camp Sports (Tennis offenbar eingestellt).
Öffentliche städtische Tennisplätze gibt es in Bochum nicht.
Quellen: Stadt Bochum (Tennishallen/-freianlagen mit Betreiber), WTV nuLiga-Vereinssuche, sport-in-bochum.de, Vereinswebseiten.

**Verteilung:** eBuSy 5 · BookAndPlay 5 · Active-Court 2 · tennis-club.net 1 · Hochschulsport 1 · ohne Online-System ca. 4.
→ **Mit drei Adaptern (eBuSy, BookAndPlay, Active-Court) sind 12 von 13 Vereinen mit Online-System abgedeckt.**

### 2.2 Technische Analyse der Plattformen

| Plattform                                             | Datenzugriff                                                                                                                                                                                                                                                                                                                                                                 | Aufwand                                                         | robots.txt                                            | Bewertung                                         |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------- |
| **eBuSy**                                             | Modul-URL mit `?selectedDate=MM/DD/YYYY` + Header `X-Requested-With: XMLHttpRequest` / `Accept: application/json` liefert **JSON**: `reservations[]` mit `court`, `date`, `fromTime`, `toTime`, `blocking`, `text`. Plätze (IDs/Namen), `dayBegin`/`dayEnd` und Raster (`minorClock`) stehen im HTML der Modulseite (`data-court`, `ebusy.lite.courtIds`). Kein Login nötig. | niedrig                                                         | **`Disallow: /`** (nur Startseite/Ressourcen erlaubt) | technisch ideal, rechtlich/organisatorisch klären |
| **BookAndPlay**                                       | Serverseitig gerendertes HTML, Slots als `title="12:00-13:00, frei: 21,00 €"` bzw. `"…, belegt"`. Freie Slots **und Preise** sind direkt ablesbar. WebObjects-Session (`wosid`) per Cookie.                                                                                                                                                                                  | mittel (HTML-Parsing, Datumsnavigation per Session-Link klären) | nur `?wosid=` gesperrt                                | gut                                               |
| **Active-Court** (forumedia)                          | HTML-Raster: `reservations.php?action=showReservations&type_id=1&sport_id=1&area_id=N&date=YYYY-MM-DD`, Status „frei“/„belegt“.                                                                                                                                                                                                                                              | mittel                                                          | **`Disallow: /reservations.php*`**                    | angebunden (Phase 3), privater Betrieb (ADR-07)   |
| **tennis-club.net**                                   | JavaScript-SPA, internes API vermutlich JSON                                                                                                                                                                                                                                                                                                                                 | Spike nötig                                                     | offen                                                 | Phase 4, optional                                 |
| **Playtomic** (nicht in Bochum genutzt, nur Referenz) | Inoffizielle API (`api.playtomic.io`) gibt es nicht mehr; Web-Endpunkte werden per CloudFront blockiert. Offizielle Third-Party-API nur mit Zugangsdaten des Vereins.                                                                                                                                                                                                        | –                                                               | `/api` gesperrt                                       | nur per Vereinskooperation                        |
| **Eversports**                                        | Bot-Schutz (403). Bochumer Einträge sind wohl nur Verzeichnis-Einträge.                                                                                                                                                                                                                                                                                                      | –                                                               | –                                                     | nicht verfolgen                                   |

### 2.3 Rechtliche und ethische Einordnung (wichtig)

- Belegungsdaten gehören den **Vereinen** (Kunden der Plattformen). eBuSy und Active-Court schließen automatisierte Zugriffe per `robots.txt` aus.
- Belegungen können **personenbezogene Daten** enthalten (eBuSy-Feld `text`, z. B. Spielernamen) → DSGVO-relevant.
- **Entscheidung (aktualisiert 30.12.2026):** Die App läuft **ausschließlich lokal und privat** beim Nutzer, nicht öffentlich. Es werden deshalb keine Zustimmungen eingeholt. Es gelten weiterhin: sparsame, gecachte Abrufe (nur das, was man auch manuell im Browser ansehen würde) und das sofortige Verwerfen personenbezogener Felder. Falls die App doch einmal öffentlich werden soll, muss vorher das Zustimmungsmodell (ADR-07) umgesetzt werden.

## 3. Architekturentscheidungen (ADRs)

### ADR-01: Serverseitige Aggregation statt Abruf im Browser

**Entscheidung:** Alle Quellen werden ausschließlich serverseitig abgefragt.
**Begründung:** CORS verhindert Browserzugriffe. Ein Server erlaubt außerdem Caching, Rate-Limiting, eine einheitliche Normalisierung und das sofortige Verwerfen personenbezogener Felder. So belasten wir die Vereinssysteme nicht.

### ADR-02: Tech-Stack – TypeScript-Fullstack mit Next.js

**Entscheidung:** Ein Projekt mit **Next.js (App Router, aktuelle stabile Version) + TypeScript (strict)**.

- UI: React Server Components + wenige Client-Komponenten, **Tailwind CSS**
- Validierung: **Zod** (Vereinskonfiguration und Adapter-Ausgaben)
- HTML-Parsing: **cheerio**
- Datum/Zeit: **eigene, kleine Helfer auf Basis von `Intl`** (`src/domain/time.ts`), Zeitzone aus dem Vereinsregister (`Europe/Berlin`). Kalendertage als `YYYY-MM-DD`, Uhrzeiten als Minuten seit Mitternacht → keine Sommerzeitfehler, keine Zusatzabhängigkeit
- HTTP: natives `fetch` mit eigenem Wrapper (Timeout, Retry, Rate-Limit pro Host, eigener User-Agent)
- Tests: **Vitest** + Testing Library (Unit, Adapter mit Fixtures, Komponenten, Route/Seite), Coverage-Schwellen 95 % Zeilen/Funktionen/Anweisungen, 90 % Zweige (Build bricht darunter ab); **Playwright** (E2E, ab Phase 3)
- Qualität: ESLint, Prettier, `tsc --noEmit` in CI

**Begründung:** Eine Sprache, ein Deployment. API-Route und UI liegen im selben Repo. Das passt für eine „simple Webanwendung“ und lässt Raum zum Wachsen.
**Verworfen:** separates Backend (Fastify) + SPA (mehr Betriebsaufwand ohne Nutzen). Python-Scraper + JS-Frontend (zwei Sprachen und zwei Deployments).

### ADR-03: Adapter-Pattern pro Buchungsplattform

**Entscheidung:** Jede Plattform bekommt einen Adapter mit einheitlichem Interface:

```ts
interface ProviderAdapter<C> {
  id: "ebusy" | "bookandplay" | "activecourt" | "tennisclubnet" | "link";
  configSchema: z.ZodType<C>; // Validierung der Vereinskonfig
  fetchDay(cfg: C, date: LocalDate, ctx: FetchContext): Promise<FacilityDay>;
  bookingUrl(cfg: C, date: LocalDate): string; // Deep-Link zum Buchen
}
```

**Begründung:** Plattformen ändern sich unabhängig voneinander. Ein kaputter Adapter darf nur seine Vereine betreffen (Fehler werden pro Verein isoliert, siehe ADR-06). Neue Städte brauchen in der Regel nur neue Konfigurationseinträge, keinen neuen Code.

### ADR-04: Vereinsregister als versionierte Konfiguration (kein CMS, keine DB)

**Entscheidung:** `data/clubs/bochum.json` (Zod-validiert beim Build und beim Start). Pro Verein: Stammdaten + eine Liste von **Facilities** (z. B. „Halle“, „Außenplätze“), jeweils mit `provider` + providerspezifischer Konfiguration + Metadaten (Belag, indoor, Gastregeln, Preise, `consent`-Status).

```jsonc
{
  "id": "tc-suedpark",
  "name": "TC Südpark",
  "district": "Wiemelhausen",
  "address": "…",
  "geo": [51.46, 7.22],
  "website": "https://www.tc-suedpark.de",
  "consent": "pending", // none | pending | granted → steuert Live-Abruf in Prod
  "facilities": [
    {
      "id": "halle",
      "label": "Halle",
      "indoor": true,
      "surface": "Teppich",
      "provider": "ebusy",
      "config": { "host": "tc-suedpark.ebusy.de", "path": "/court-module/1348" },
      "guests": { "allowed": true, "note": "Registrierung erforderlich" },
    },
  ],
}
```

**Begründung:** Für etwa 15–20 Vereine ist eine Datenbank überdimensioniert. Änderungen laufen über Git (reviewbar, nachvollziehbar). Später kann man auf SQLite/Postgres migrieren, das Schema bleibt gleich.

### ADR-05: Normalisiertes Domänenmodell

```ts
type SlotStatus = "free" | "booked" | "blocked" | "unknown";
interface Court {
  id: string;
  name: string;
  indoor: boolean;
  surface?: string;
}
interface Slot {
  courtId: string;
  start: string /*ISO, Europe/Berlin*/;
  end: string;
  status: SlotStatus;
  priceEur?: number;
}
interface FacilityDay {
  clubId: string;
  facilityId: string;
  date: string;
  courts: Court[];
  slots: Slot[];
  bookingUrl: string;
  fetchedAt: string;
  source: ProviderId;
}
```

- Adapter liefern **Belegungen**. Freie Slots ergeben sich aus Öffnungszeiten (`dayBegin`/`dayEnd`) und Raster minus Belegungen. BookAndPlay liefert „frei“ direkt.
- **Datensparsamkeit:** Adapter verwerfen Freitexte und Namen (`text`, `additionalPlayers` …) sofort. Sie verlassen den Adapter nie und werden nie geloggt.
- Vergangene Slots des heutigen Tages werden ausgeblendet.

### ADR-07 (vorgezogen, weil grundlegend): Fair-Use, Zustimmung nur bei Veröffentlichung

**Aktueller Modus: privat und lokal (keine Zustimmungen nötig).**

- Eigener User-Agent (`SportsMonitor/0.1 (private, non-commercial)`)
- **Max. 1 Request/Sekunde pro Host**, max. 2 parallel; Abruf nur bei Bedarf (ADR-06), kein Crawlen auf Vorrat
- Konfiguration `LIVE_FETCH_POLICY=all` (Standard im lokalen Betrieb)

**Nur falls die App später öffentlich werden soll:** Feld `consent` pro Verein (`none|pending|granted`) + `LIVE_FETCH_POLICY=consented`. Dann werden nur freigegebene Vereine live abgefragt, alle anderen erscheinen als Link. Das Feld ist im Schema optional vorgesehen, damit dieser Umstieg ohne Umbau möglich bleibt.

### ADR-06: Abruf on demand + Server-Cache statt Crawler + Datenbank

**Entscheidung:** Eine Anfrage `GET /api/availability?date=YYYY-MM-DD` löst parallel (begrenzt) die Abrufe aller Facilities für diesen Tag aus.

- **Cache** pro `(facility, date)`, TTL 10 min (heute/morgen) bzw. 30 min (später). Hinter einem `Cache`-Interface: zuerst In-Memory-LRU, bei Bedarf Redis.
- **Request-Coalescing:** gleichzeitige Anfragen auf denselben Schlüssel teilen sich einen Abruf.
- **Stale-while-revalidate:** Bei Fehlern wird der letzte Stand mit Hinweis „Stand: HH:MM“ angezeigt.
- **Fehlerisolation:** `Promise.allSettled`. Pro Facility gibt es einen Status `ok | stale | error`, die UI zeigt das an.
- Vorausschau: max. 14 Tage.

**Begründung:** Minimale Last auf den Vereinssystemen, keine personenbezogene Datenhaltung, keine DB für das MVP. Ein Crawler mit Datenbank lohnt sich erst für Benachrichtigungen („Platz wird frei“).

### ADR-08: Lokaler Betrieb (aktualisiert 30.12.2026)

**Entscheidung:** Die App läuft lokal auf dem Rechner des Nutzers: `npm run build && npm start` (bzw. `npm run dev` beim Entwickeln), erreichbar unter `http://localhost:3000`. Optional gibt es ein `docker compose up` für den Dauerbetrieb im Hintergrund. Kein Server, keine Domain, kein TLS, kein Impressum.
**Begründung:** Die App ist ausschließlich zur privaten Nutzung gedacht. Ein langlebiger Node-Prozess hält den In-Memory-Cache. Es gibt keine Hosting-Kosten.
**Option:** Zugriff vom Handy im selben WLAN über `http://<PC-IP>:3000` (Start mit `--hostname 0.0.0.0`). Bewusst nicht ins Internet freigeben.

### ADR-09: Qualitätssicherung für Scraper

- **Fixture-Tests:** echte HTML/JSON-Antworten (anonymisiert) unter `tests/fixtures/<provider>/` → Parser-Tests laufen offline und deterministisch.
- **Canary-Check:** `npm run check:providers` fragt je Facility live einen Tag ab und meldet Strukturänderungen (später als täglicher GitHub-Actions-Job mit Benachrichtigung).
- Logging über eine schmale `Logger`-Schnittstelle (`src/server/logger.ts`, aktuell Konsole; austauschbar z. B. gegen pino) ohne personenbezogene Inhalte. Metriken: Dauer und Fehlerquote pro Provider.

### ADR-10: UI/UX-Grundsätze

- Mobile-first: Man prüft Plätze unterwegs.
- **Hauptansicht „Freie Plätze“:** Datum (Heute/Morgen/Kalender) + Zeitfenster (z. B. 18–21 Uhr) → Liste nach Verein gruppiert, je Verein eine kompakte Zeitleiste pro Platz. Ein Klick führt per Deep-Link zum Buchungssystem mit vorausgewähltem Datum.
- Filter: Halle/außen, Belag, „Gäste erlaubt“, Stadtteil. Sortierung: meiste freie Slots oder Entfernung (optional Geolocation, nur clientseitig).
- Filter werden in der URL abgebildet (teilbare Links). Barrierefreiheit (Kontraste, Tastatur, ARIA). Deutsch als Standardsprache.
- Kein Tracking, keine Cookies.
- **Halle und Freiplätze gleichwertig:** Beide werden immer angezeigt, mit Umschalter „Alle / Halle / Draußen“ (Standard: Alle). Freiplätze haben Saisonzeiten (meist ca. April bis Oktober). Außerhalb der Saison zeigt die App „Freiplatzsaison noch nicht begonnen“ statt einer leeren Liste.
- **Nutzer ist Nichtmitglied:** Der Filter „Für Gäste buchbar“ ist **standardmäßig aktiv**. Jeder Eintrag zeigt die Gastregel (z. B. „Gast: 20 €/h, eBuSy-Registrierung nötig“ oder „nur mit Mitglied“). Plätze, die nur Mitglieder buchen dürfen, werden ausgeblendet bzw. bei deaktiviertem Filter klar markiert.

## 4. Projektstruktur (Stand Phase 3)

```
sports-monitor/
├─ data/clubs/bochum.json            # Vereinsregister inkl. Gastregeln, Saisons, Logos (ADR-04)
├─ public/logos/                     # Vereinslogos (von den Vereinsseiten, nur für lokalen Betrieb)
├─ src/
│  ├─ app/                           # Next.js App Router: page.tsx, api/availability/route.ts
│  ├─ components/                    # React-Komponenten, format.ts (Texte), timeline.ts (Achsen-Geometrie), art.tsx (SVG)
│  ├─ config/                        # Zod-Schemas, Register-Loader, Saisonlogik
│  ├─ domain/                        # reine Logik: Zeit, Intervalle, freie Zeiten, Query, Filter
│  ├─ providers/                     # Adapter-Schnittstelle, Registry, Fehler
│  │  ├─ ebusy/                      # source-Schema, URLs, Layout-/Belegungs-Parser, Adapter
│  │  ├─ bookandplay/                # source-Schema, URLs, Tages-/Kalender-Parser, Sitzungs-Adapter
│  │  └─ activecourt/                # source-Schema, URL, Tages-Parser, Adapter (1 Request/Tag)
│  ├─ server/                        # Service, Cache, HTTP-Client (+ CookieJar), Rate-Limiter, Composition Root
│  └─ testing/                       # Test-Builder + FakeHttpClient (nicht in Coverage)
├─ tests/fixtures/{ebusy,bookandplay,activecourt}/ # echte, anonymisierte Antworten der Plattformen
├─ scripts/check-providers.ts        # Canary: npm run check:providers
└─ UMSETZUNGSPLAN.md, README.md
```

**Abhängigkeitsrichtung:** `app`/`components` → `server` → `providers` → `domain`/`config`. Die Domäne kennt weder HTTP noch React; Adapter bekommen HTTP-Client und Cache injiziert (`FetchContext`) und sind dadurch ohne Netzwerk testbar.

**Neue Plattform anbinden (Checkliste):**

1. `src/providers/<name>/source.ts`: Zod-Schema der Konfiguration, in `src/config/sources.ts` aufnehmen (ersetzt den bisherigen Link-Eintrag).
2. Parser + `adapter.ts` implementieren (`ProviderAdapter<"name">`), echte Antworten anonymisiert unter `tests/fixtures/<name>/` ablegen und dagegen testen.
3. In `src/providers/registry.ts` bei `defaultAdapters` eintragen.
4. Facilities in `data/clubs/bochum.json` umstellen, `npm run check:providers` ausführen.

## 5. Phasenplan

### Phase 0 – Grundlagen und Klärung (parallel zu Phase 1)

- [x] Git-Repo initialisieren, Next.js-Projekt aufsetzen (TS strict, ESLint, Prettier, Vitest)
- [ ] CI (GitHub Actions: `npm run check`) – nicht möglich, solange es kein Remote-Repo gibt (bewusst nur lokal)
- [x] Vereinsregister `bochum.json` aus Tabelle 2.1 anlegen, Zod-Schema schreiben (14 Vereine, 22 Facilities)
- [x] **Gastregeln recherchieren (hohe Priorität, da Nutzer Nichtmitglied):** pro Verein und Facility, ob Gäste buchen dürfen, Gastpreis, Registrierungspflicht, ggf. „nur mit Mitglied“. Saisonzeiten der Freiplätze erfassen. → erledigt (Stand 12/2026). Freiplatz-Saison vorerst einheitlich 01.04.–31.10.; genaue Eröffnungstermine jährlich prüfen.
- ~~Zustimmungsanfragen an die Vereine~~ entfällt (privater, lokaler Betrieb, siehe ADR-07)

### Phase 1 – Walking Skeleton mit eBuSy (5 Vereine)

- [x] Domänenmodell + Slot-Berechnung (Raster, Öffnungszeiten, Belegungen → freie Slots), mit Unit-Tests
- [x] HTTP-Client (Timeout 8 s, 1 Retry, Rate-Limit pro Host, User-Agent)
- [x] eBuSy-Adapter: (a) Modulseite parsen → Plätze, `dayBegin`/`dayEnd`, `minorClock`; (b) JSON-Reservierungen holen; (c) personenbezogene Felder verwerfen; (d) Deep-Link `…?currentDate=MM/DD/YYYY`. `court-module`, `lite-module` und die Alias-Pfade (`/halle`) beachten.
- [x] Aggregator + Cache + `/api/availability`
- [x] Minimal-UI: Datumsauswahl + Liste freier Slots
- **Definition of Done:** Alle 5 eBuSy-Vereine zeigen für heute bis +7 Tage korrekte freie Slots. Stichprobe: manueller Abgleich mit den Vereinsseiten. ✅ (30.12.2026, Abgleich TC RW Werne am 07.01.2027)
- Bereits vorgezogen aus Phase 3/4: Filter (Zeitfenster, Halle/draußen, Gäste, Mindestdauer), Status-/Stand-Anzeige, Link-Einträge für nicht angebundene Vereine, Canary-Skript, `.env.example`
- **Erkenntnisse aus der Umsetzung:**
  - Die Außen-Module von TC Weitmar 09 und SV Langendreer leiten ohne Login auf die Anmeldung um → Status „Login erforderlich“ (beide sind laut Gastregel ohnehin nicht für Nichtmitglieder buchbar).
  - eBuSy liefert teils Belegungen des Folgetags mit (Langendreer) und Tagesenden nach Mitternacht (`dayEnd: "00:00"`) → abgedeckt und getestet.
  - TG 49 außen zeigt im Winter alle Plätze ohne Belegung → ohne Saisonkonfiguration wären das falsche „freie“ Plätze. Saisonangaben sind deshalb für live abgefragte Freiplätze Pflicht (Test in `config.test.ts`).
  - Das Layout (Plätze/Öffnungszeiten) wird pro Wochentag 12 h gecacht → pro Tag und Facility meist nur ein Request.
  - eBuSy zeigt Preise teils ohne Login (`priceZones`, `?prices-for=<id>`); Kandidat für eine spätere Preisanzeige.

### Phase 2 – BookAndPlay (5 Vereine)

- [x] Spike: Datumsnavigation, Platzgruppen, Halle/außen → Ergebnis siehe Erkenntnisse
- [x] Adapter + Fixture-Tests (Tagesseite, Reiterwechsel, Folgetag, Kalendersprung, Fehlerfälle)
- [ ] Preise aus `title` übernehmen → verschoben (Domänenmodell kennt noch keine Preise; eingeplant als Phase 5.4)
- **DoD:** 10 Vereine live ✅ (30.12.2026: Canary für +1 und +14 Tage, alle aktiven Quellen OK; Freiplätze außerhalb der Saison übersprungen)
- **Erkenntnisse aus der Umsetzung:**
  - BookAndPlay (WebObjects) hat **keinen Datumsparameter**. Die Einstiegsseite `wa/platz_buchen?id=WTV-…` zeigt immer den heutigen Tag; Datum und Reiter wechseln über Ajax-Aktionen, deren URLs in jeder Antwort neu stehen und nur innerhalb der Cookie-Sitzung (`wosid`, `woinst`) gelten. Der Adapter hält deshalb pro Abruf eine eigene Sitzung (`CookieJar`).
  - Navigation: bis +2 Tage per „Folgetag“-Pfeil (Zwischentage werden mitgecacht), darüber per Kalender (öffnen → ggf. Folgemonat → Tag klicken). Damit kostet jeder Tag höchstens ~5 Requests statt bis zu 15; Kaltstart für +14 Tage ~12 s statt ~40 s (Rate-Limit 500 ms/Host, alle Vereine auf demselben Host).
  - Plätze sind in Reitern gruppiert (`.cardtab`), nicht über `resGrp`. Konfiguration daher per Reitername (`tab`); fehlt der Reiter, nennt der Fehler die vorhandenen Reiter. Nach dem Kalendersprung wird geprüft, dass der Reiter noch gewählt ist.
  - Freie Zellen tragen `title="12:00-13:00, frei: 21,00 €"`; Belegungen ergeben sich als Öffnungszeit minus freie Zeiten. Namen von Buchenden werden nie gelesen.
  - TC Freigrafendamm hat einen ganzjährig buchbaren **Allwetterplatz** (neue Facility, bewusst ohne Saison).
  - TG Friederika zeigt im Winter alle Freiplätze als „frei“ → Saison ist Pflicht (wie bei TG 49). Der „Bouleplatz“ wird per `ignoreCourts` ausgeblendet.
  - **Offen:** TC Rechen zeigt im Winter nur den Hallen-Reiter. Der Reitername „Außenplätze“ ist geraten und erst ab Saisonbeginn prüfbar (`npm run check:providers` im April).
  - Deep-Links öffnen immer den heutigen Tag (Plattformgrenze); im gewählten Tag muss man im Vereinssystem selbst weiterblättern.

### Phase 3 – Active-Court + UI-Ausbau

- [x] Active-Court-Adapter (Tagesansicht aller Plätze eines `type_id`, Datum per URL-Parameter)
- [x] Filter (Zeitfenster, Halle/außen, Gäste, Mindestdauer), Status- und Stand-Anzeige, Leer- und Fehlerzustände
- [x] Vereinsdetailseite `/verein/[id]` ✅ (30.12.2026): Steckbrief (Adresse, Telefon, Website), Anlagen mit Saison, System und Gastregeln, Tageskarte ohne Platzart-/Gastfilter und 14-Tage-Vorschau je Anlage (gestreamt, nur Quellen dieses Vereins vorgeladen); Vereinsnamen in Tagesansicht und Wochenübersicht verlinken dorthin
- [x] Link-Einträge für Vereine ohne Online-System
- [x] Redesign „Platztafel“ (Nutzerwunsch 30.12.2026), siehe unten
- [x] Playwright-E2E für die Hauptflows ✅ (30.12.2026): `npm run e2e` baut und startet die App auf Port 3100 im **Demo-Modus** (`SPORTS_MONITOR_DEMO=1`: deterministische, erfundene Belegungen, Netzwerkzugriffe verboten, Banner „Demo-Modus“) und testet mit dem installierten Edge (`channel: "msedge"`, kein Browser-Download): Filter und Tageswechsel, Buchungslinks, Favoriten (inkl. Neuladen), Startpunkt per Stadtteil und per Browser-Standort mit Entfernungssortierung, Wochenübersicht (Streaming, Klick zur Tagesansicht), Vereinsseite inkl. 404, Status „Jetzt alle prüfen“. 9 Tests, ~9 s, mehrfach stabil.
- **DoD:** 12 Vereine live + Info-Einträge, mobil gut bedienbar ✅ (30.12.2026: Canary 12/12 Quellen OK)
- **Erkenntnisse aus der Umsetzung:**
  - Active-Court rendert pro Tag alle Plätze (`area`) als Spalten; Datum per `?type_id=1&page=1&date=YYYY-MM-DD` → ein Request pro Tag, Deep-Link mit Datum möglich. Zellklassen: `available` frei, `ordered`/`blocked` belegt, `unAvailable` vergangen. Belegte Zellen enthalten Kürzel der Buchenden (`.period-client-name`) → werden nie gelesen, in Fixtures durch „XX“ ersetzt.
  - Außerhalb des Buchungszeitraums kommt eine Fehlerseite („außerhalb des verfügbaren Buchungszeitraums“) → eigener Fehlercode `out-of-range`. Das Fenster reicht bei beiden Anlagen über die 14 Tage der App hinaus.
  - Die Seite nennt das angezeigte Datum in einem Formularfeld → wird gegen das angefragte Datum geprüft.
  - **Offen:** Im Winter gibt es nur `type_id=1` (Halle). Ob die Freiplätze (GW 9, Harpen 8) im Sommer als eigener Typ erscheinen, ab April prüfen und dann Facilities ergänzen.
  - Adapter geben jetzt an, ob ihr Buchungslink den Tag vorauswählt (`bookingUrlHasDate`); bei BookAndPlay zeigt die UI „Tag dort selbst wählen“.
- **Redesign „Platztafel“:**
  - Volle Browserbreite: Jeder Verein ist eine Zeile (links Logo, Name, Adresse; rechts pro Platz eine Zeitleiste über den gewählten Zeitraum). Alle Zeitleisten sind gleich ausgerichtet → senkrecht vergleichbar. Auf schmalen Bildschirmen werden die Balken zu Zeit-Chips.
  - Farben: Platzgrün (`#0f3d2a`) für Kopfbereich und Auswahl, Tennisball-Gelb (`#d4f03c`) ausschließlich für „frei“ und die Hauptaktion. Schrift: Archivo (variable Breitenachse; schmal für Überschriften und Zeiten). Hell/Dunkel über Tokens in `globals.css`.
  - Bilder: eigene SVG-Illustrationen (Platz in Draufsicht, Ball, Symbole Halle/draußen) und Vereinslogos (13 von 14; ohne Logo: Monogramm). Logos liegen unter `public/logos/`, Pfad im Register (`logo`), ein Test prüft, dass alle Dateien existieren.
  - Freie Balken sind direkt Buchungslinks. Ein einziger Bewegungsmoment (Ball springt beim Laden), respektiert `prefers-reduced-motion`.

### Phase 4 – Lokaler Dauerbetrieb und Robustheit

- [x] Start per Doppelklick: `Tennis-starten.cmd` (findet Node 26, baut nur bei Bedarf über `scripts/needs-build.mjs`, öffnet den Browser); `.env.example` vorhanden. Docker entfällt vorerst.
- [x] `npm run check:providers` (Canary, manuell)
- [x] **Statusseite `/status`** (Vorschlag 5, umgesetzt 30.12.2026): pro Quelle letzter Abruf, Ergebnis (OK / Login / Format geändert / außerhalb Buchungszeitraum), Dauer. Datenbasis: Service-Cache und Logger, kein zusätzlicher Abruf beim Öffnen; Knopf „Jetzt prüfen“ ruft den Canary einmal auf. Link im Seitenfuß.
- [x] Optional: RUB-Hochschulsport geprüft (30.12.2026) → **jetzt nicht umsetzbar**: Im Wintersemester gibt es nur Tennis-Kurse (in Hallen anderer Vereine); die Einzelplatzbuchung `buchung.hochschulsport.ruhr-uni-bochum.de/angebote/aktueller_zeitraum/_Tennisplatz_Einzelterminbuchung.html` existiert nur im Sommer-Ferienprogramm (derzeit 404). Das System (Buchsys) zeigt Buchungszustände ohne Login (`bs_btn_buchen`/`bs_btn_warteliste`), Externe sind zugelassen → Adapter im Sommer erneut prüfen (siehe Phase 6).

### Phase 5 – Komfortfunktionen (beschlossen 30.12.2026)

Reihenfolge nach Nutzen für den Alltag. Jede Funktion bekommt Unit- und Komponententests wie bisher (Coverage-Schwellen bleiben).

- [x] **5.1 Wochenübersicht für eine Wunschzeit** (Vorschlag 1, umgesetzt 30.12.2026)
  - Neue Ansicht `/woche?from=18&to=20&kind=…&guests=…&min=…`: Tabelle Tage (heute … +13) × Vereine; jedes Feld zeigt, ob im Zeitfenster etwas frei ist (Anzahl freier Stunden/Plätze), Klick führt zur Tagesansicht.
  - Domäne: reine Funktion `weekMatrix(days, query)` auf Basis der bestehenden `applyQuery`/`freeMinutes`.
  - Abruf: Service lädt Tage mit begrenzter Parallelität (Rate-Limit bleibt), Ergebnis wird schrittweise gestreamt (React Suspense pro Tag), damit die Seite sofort etwas zeigt. Erster Aufruf ~1–2 min, danach Cache. Fair-Use: nur auf Abruf, kein Vorab-Crawlen.
  - DoD: 14 Tage × 12 Vereine sichtbar, laufender Abruf erkennbar, Fehler pro Feld statt Seitenfehler. ✅
  - Umsetzung: Zeilen = Tage (heute bis +14, je eigene Suspense-Grenze), Spalten = Vereine mit Live-Daten; Vereine ohne Daten im Zeitraum stehen verlinkt unter der Tabelle. BookAndPlay lädt per `prefetchDays` alle Tage in **einer** Sitzung (Folgetag statt Kalendersprung): kalt ~38 s für 15 Tage × 10 Vereine, danach ~1 s.
- [x] **5.2 Favoriten** (Vorschlag 3a, umgesetzt 30.12.2026)
  - Stern am Verein; Favoriten stehen oben, optional Filter „nur Favoriten“. Speicherung in `localStorage` (nur im Browser, kein Server-Zustand); ohne Speicher funktioniert die Seite unverändert.
  - Umsetzung: statt `localStorage` ein Cookie `favoriten` (HttpOnly, SameSite=Lax, 1 Jahr) – genauso lokal (geht nur an den eigenen Server), aber der Server kann sofort sortieren/filtern: kein Flackern, gilt in Tagesansicht, Wochenübersicht (Stern im Spaltenkopf) und auf der Vereinsseite. Umschalten per Server-Aktion in einem normalen Formular (funktioniert auch ohne JavaScript), nur bekannte Vereins-IDs, ungültige Cookie-Inhalte werden verworfen. Filter „Nur Favoriten“ als URL-Parameter `fav=only`.
- [x] **5.3 Entfernung** (Vorschlag 3b, umgesetzt 30.12.2026)
  - Koordinaten pro Verein im Register (`geo: {lat, lon}`, einmalig recherchiert, Schema-validiert).
  - Startpunkt einmalig im Browser setzen (Adresse → Koordinaten nur einmal per Geocoding oder manuell per Karte/PLZ-Liste; Speicherung lokal). Anzeige „ca. 4,2 km“ (Luftlinie), Sortierung „nach Entfernung“ zusätzlich zu „meiste freie Zeit“. Link „Route“ öffnet einen Kartendienst mit Ziel.
  - Umsetzung: Alle 14 Vereine haben Adresse und `geo` (einmalig per OpenStreetMap-Nominatim aus den öffentlichen Vereinsadressen ermittelt; Adressen der 6 fehlenden Vereine von deren Websites). Startpunkt wahlweise einer von 28 Stadtteilen (`places` im Register) oder „Mein Standort“ über die Standortfreigabe des Browsers – auf ~100 m gerundet, nur im Cookie `startpunkt`, es wird **keine** eigene Adresse an Dritte geschickt. Sortierung „Nächste zuerst“ (`sort=distance`) in Tages- und Wochenansicht, Favoriten bleiben vorn. Routenlink übergibt nur das Ziel.
- [x] **5.4 Preis pro freiem Termin** (Vorschlag 2, umgesetzt 30.12.2026)
  - Domänenmodell um optionale Preise erweitern (`FreeSlot.price?: {cents, label?}` bzw. Preiszonen pro Platz).
  - BookAndPlay: Preis steht im `title` der freien Zelle („frei: 21,00 €“). eBuSy: `priceZones` / `?prices-for=<id>` prüfen (teils ohne Login sichtbar). Active-Court: Preisliste nur als Seite → vorerst nicht.
  - UI: Preis im Balken-Tooltip und in den Chips; Sortierung „günstigster freier Platz“. Angabe ohne Gewähr, Gastpreis ≠ Mitgliederpreis klar kennzeichnen.
  - Umsetzung: `DaySchedule.prices` (Cent je Zeitfenster und Platz) → `CourtAvailability.prices`; Anzeige als Stundenpreis („21 €/h“ bzw. „19–29 €/h“) unter dem Platznamen und im Tooltip jedes Balkens, Hinweis „laut Buchungssystem ohne Anmeldung, ohne Gewähr; Gastpreise können abweichen“. Sortierung „Günstigste zuerst“ (`sort=price`, nur Tagesansicht; Vereine ohne Preise am Ende). Quellen: **BookAndPlay** (Stiepel, Freigrafendamm, Friederika); 0,00 € wird verworfen, weil unklar ist, für wen er gilt. **eBuSy** zeigt ohne Login keine Preise (`priceZones` leer, Preisgruppen nur als Umschalter ohne Beträge) → nicht verfügbar. **Active-Court** weiterhin nicht.
- [x] **5.5 Regenvorhersage für Freiplätze** (Vorschlag 6, umgesetzt 30.12.2026)
  - Stündliche Niederschlagswahrscheinlichkeit über Open-Meteo (kostenlos, ohne Schlüssel); übermittelt werden nur die Koordinaten der Anlage bzw. von Bochum, keine Nutzerdaten. Cache 1 h.
  - Anzeige als dezente Markierung über der Zeitleiste der Außenplätze (nur für die nächsten Tage, für die es Vorhersagen gibt). Ausfall des Wetterdienstes darf die Seite nicht stören.
  - Umsetzung: eine Open-Meteo-Abfrage für die Stadtmitte (`center` im Register) deckt 16 Tage ab, Cache 1 h, eigener HTTP-Client mit 3 s Timeout ohne Wiederholung; Fehler → keine Anzeige (nur Fehlerart geloggt). Stunden mit ≥ 50 % Niederschlagswahrscheinlichkeit werden zu Bereichen zusammengefasst und als blaue Leiste „Regenrisiko“ über den Zeitleisten **nur der Freiplätze** gezeigt (Text mit Uhrzeit und Höchstwert für Screenreader/schmale Fenster), sonst „Kein Regen erwartet“. Tagesansicht und Vereinsseite; im Winter sichtbar am ganzjährigen Allwetterplatz (TC Freigrafendamm).

### Phase 6 – Ideen für später

- **TC Bochum-Süd anbinden** (zurückgestellt am 30.12.2026, irgendwann später): Spike für tennis-club.net (SPA unter `app.tennis-club.net/?tvid=6918`; internes JSON-API im Browser-Netzwerkverkehr suchen). Nur umsetzen, wenn ohne Login und ohne Umgehung von Schutzmechanismen lesbar; sonst bleibt der Link-Eintrag.
- **RUB-Hochschulsport (Buchsys) im Sommer prüfen**: sobald die Seite „Tennisplatz Einzelterminbuchung“ online ist, Struktur der Termine ansehen; ein Adapter würde nur „buchen“ vs. „ausgebucht“ je Termin auswerten.
- **TG Friederika über Eversports?** (Fund 30.12.2026): Der Verein ist auf eversports.de gelistet („Book Online“). Prüfen, ob dort Freiplatz-Belegungen öffentlich lesbar sind; dann wäre ein Eversports-Adapter möglich.
- Kartenansicht, weitere Städte (Essen, Dortmund, Herne → gleiche Plattformen, nur Konfiguration)
- Weitere Sportarten (Padel, Badminton) über dieselbe Adapter-Architektur

## 6. Risiken

| Risiko                                                                                        | Wahrscheinlichkeit | Auswirkung | Gegenmaßnahme                                                                                          |
| --------------------------------------------------------------------------------------------- | ------------------ | ---------- | ------------------------------------------------------------------------------------------------------ |
| Plattform sperrt den Abruf (rein privat geringes Risiko)                                      | niedrig            | mittel     | geringe Frequenz, Link-Fallback; bei Veröffentlichung Zustimmungsmodell (ADR-07)                       |
| HTML- oder JSON-Struktur ändert sich                                                          | mittel             | mittel     | Adapter-Isolation, Fixture-Tests, Canary-Check                                                         |
| IP-Blockade / WAF                                                                             | niedrig–mittel     | mittel     | geringe Frequenz, Cache, feste IP, ehrlicher User-Agent                                                |
| Falsche Anzeige („frei“, aber Platz gesperrt, z. B. Sommer-Freiplätze im Winter, Medenspiele) | mittel             | mittel     | Saisonzeiten in der Konfiguration, Hinweis „Verbindlich ist die Vereinsseite“, Anzeige des Datenstands |
| Personenbezogene Daten gelangen in Logs/UI                                                    | niedrig            | hoch       | Verwerfen im Adapter + Test, der das absichert                                                         |
| Gastbuchungsregeln unklar                                                                     | hoch               | niedrig    | Feld `guests` pflegen, sonst „Bitte beim Verein erfragen“                                              |

## 7. Getroffene Produktentscheidungen (30.12.2026)

1. **Betrieb:** Nur lokal und privat beim Nutzer, nicht öffentlich → keine Zustimmungen, kein Hosting (ADR-07, ADR-08)
2. **Platzarten:** Halle und Freiplätze gleichwertig (ADR-10)
3. **Nutzer ist kein Vereinsmitglied** → Gastbuchbarkeit ist ein zentrales Merkmal: Filter standardmäßig aktiv, Gastregeln sind Pflichtfelder in der Recherche (ADR-10, Phase 0)
4. **Komfortfunktionen:** Wochenübersicht, Favoriten, Entfernung, Preise, Statusseite, Regenvorhersage sind beschlossen (Phase 4/5). TC Bochum-Süd ist zurückgestellt (Phase 6). **Abgelehnt:** Benachrichtigung, wenn eine Wunschzeit frei wird (bräuchte dauerhaftes Abfragen im Hintergrund), und Handy-Zugriff im Heim-WLAN (unnötig).

Keine offenen Fragen.

## 8. Änderungsprotokoll

- 30.12.2026 – Erstfassung: Recherche Bochum, Plattformanalyse, ADR-01 bis ADR-10, Phasenplan
- 30.12.2026 – Produktentscheidungen: lokaler, privater Betrieb (keine Zustimmungen, kein VPS), Halle + Freiplätze, Fokus auf Gastbuchbarkeit
- 30.12.2026 – Phase 1 umgesetzt: Projektgerüst, Domäne, Vereinsregister mit Gastregeln, eBuSy-Adapter, Service mit Cache, UI, API, 220+ Tests (100 % Zeilenabdeckung). ADR-02/09 präzisiert (Intl statt date-fns, Logger-Schnittstelle statt pino).
- 30.12.2026 – Phase 2 umgesetzt: BookAndPlay-Adapter (Sitzung mit Cookies, Reiterwahl, Folgetag/Kalendersprung) für 5 Vereine, Allwetterplatz Freigrafendamm ergänzt, Canary überspringt Facilities außerhalb der Saison. 270+ Tests (100 % Zeilenabdeckung).
- 30.12.2026 – Phase 3 (Teil): Active-Court-Adapter für TC Grün-Weiß und TC BW Harpen, Hinweis bei Buchungslinks ohne Datum, Redesign „Platztafel“ mit Vereinslogos. 310 Tests.
- 30.12.2026 – Startdatei `Tennis-starten.cmd`. Komfortfunktionen beschlossen und eingeplant (Phase 4 erweitert, neue Phase 5), Benachrichtigungen verworfen, TC Bochum-Süd nach Phase 6 zurückgestellt, Handy-Zugriff gestrichen.
