# E2E-Browser-Engine-Benchmark — 10 Engines + Live-RAM-Kosten

[![.NET 10](https://img.shields.io/badge/.NET-10.0-512BD4?logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/)
[![Angular 22](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)](https://angular.dev/)
[![OpenNG](https://img.shields.io/badge/UI-OpenNG%20Optimus%202.1-10B981)](https://www.npmjs.com/package/@openng/optimus-ui)
[![Playwright](https://img.shields.io/badge/Playwright-1.65.1-2EAD33?logo=playwright&logoColor=white)](https://playwright.dev/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

🌐 [English](README.md) | [Türkçe](README.tr.md) | [Русский](README.ru.md) | [简体中文](README.zh-CN.md) | [日本語](README.ja.md) | **Deutsch**

Ein End-to-End-Benchmark von **10 Browser-Engines** (5 integrierte Playwright-Engines + 5 moderne Rust/Zig-CDP-Engines) zur Messung von **E2E-Kompatibilität, Ausführungsdauer, visueller Render-Qualität und Live-RAM-Kosten (`MiB·s`)** anhand eines realistischen Enterprise-Antrags- und Genehmigungs-Workflows mit **2× .NET 10 API + PostgreSQL 16 + 2× Angular 22 (`@openng/optimus-ui`)**.

> **Warum dieser Benchmark?**  
> Um den realen Geschwindigkeits- und Speicherunterschied zwischen Playwrights CI-Standardempfehlung `chromium-headless-shell` sowie Full Chromium, Google Chrome, Firefox und WebKit präzise zu messen — und gleichzeitig auf Reddit/HN sowie im Rust-Ökosystem populäre Headless-Engines (**Moli**, **Cloudflare Kitesurf**, **Obscura**, **Lightpanda** und das reine Rust-Projekt **OxiBrowser**) Seite an Seite an einer komponentenreichen Angular/OpenNG-Anwendung (DateTimePicker, MultiSelect, AutoComplete, FileUpload, DataTable, Dialog) zu testen.

---

## Architektur

```mermaid
flowchart LR
    subgraph App["Anwendungs-Stack (Docker)"]
        PUI["Public UI<br/>Angular 22 + OpenNG<br/>:4201"] --> PAPI["Public API<br/>.NET 10 Minimal API<br/>:5001"]
        CUI["Corporate UI<br/>Angular 22 + OpenNG<br/>:4202"] --> CAPI["Corporate API<br/>.NET 10 Minimal API<br/>:5002"]
        PAPI --> DB[("PostgreSQL 16<br/>:5439")]
        CAPI --> DB
    end

    subgraph Runner["E2E-Benchmark & Telemetrie"]
        PW["e2e-runner<br/>Playwright 1.65.1<br/>+ Live-RAM-Sampler"]
        DS["/var/run/docker.sock<br/>(Docker Engine Stats API)"]
    end

    subgraph Builtin["5 integrierte Playwright-Engines (RSS-Messung)"]
        B1["chromium-headless-shell"]
        B2["Full Chromium"]
        B3["Google Chrome Stable"]
        B4["Firefox (Gecko)"]
        B5["WebKit (Safari)"]
    end

    subgraph External["5 externe Rust/Zig-CDP-Container (Docker Stats)"]
        E1["Moli v1.1.28<br/>Rust + V8 + Stylo (:9224)"]
        E2["Cloudflare Kitesurf<br/>Rust/Blitz + Stylo + V8 (:8787)"]
        E3["Obscura v0.2.7<br/>Rust + V8 (:9222)"]
        E4["Lightpanda 1.0.6<br/>Zig + V8 (:9223)"]
        E5["OxiBrowser v0.28.0<br/>100% Pure Rust boa_engine (:9225)"]
    end

    PW --> Builtin
    PW -->|connectOverCDP| External
    PW --> DS
    Builtin --> PUI
    Builtin --> CUI
    External --> PUI
    External --> CUI
```

---

## Ergebnisse des 10-Engine-Benchmarks

Zeitstempel des letzten sauberen Laufs: **`2026-11-28T22:20:09Z`** (Apple Silicon / Docker Desktop Linux ARM64, Playwright `1.65.1`).  
Vollständige Berichte: [Markdown-Bericht](docs/comparison-report.md) · [Interaktiver HTML-Bericht](docs/comparison-report.html) · [JSON-Rohdaten](docs/comparison-report.json)

| # | Engine | Kategorie | Ergebnis | Bestanden | Dauer | Leerlauf-RAM | Ø RAM | Peak-RAM | RAM-Kosten (`MiB·s`) | Image-Größe |
| :-: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | **Playwright Empfohlen** (`chromium-headless-shell` 159) | Playwright-intern (CI-Standard) | ✅ PASS | **4/4** | 27,967 ms | — | **531.6 MiB** | **709.7 MiB** | **14,867 MiB·s** | `e2e-runner` (4.04 GB geteilt) |
| 2 | **Full Chromium** (`channel: chromium` 159) | Playwright-interne Voll-Engine | ✅ PASS | **4/4** | 24,655 ms | — | 1,020.9 MiB | 1,203.0 MiB | 25,170 MiB·s | `e2e-runner` (geteilt) |
| 3 | **Google Chrome Stable** (`channel: chrome` 158 ARM64) | Offizielles Chrome (.deb) | ✅ PASS | **4/4** | **21,114 ms** | — | 1,091.8 MiB | 1,236.7 MiB | 23,052 MiB·s | `e2e-runner` (geteilt) |
| 4 | **Playwright Firefox** (Gecko 159.0) | Nicht-Chromium-Voll-Engine | ✅ PASS | **4/4** | 25,359 ms | — | 948.4 MiB | 1,212.2 MiB | 24,050 MiB·s | `e2e-runner` (geteilt) |
| 5 | **Playwright WebKit** (Safari 27.2) | Nicht-Chromium-Voll-Engine | ✅ PASS | **4/4** | 33,427 ms | — | 779.3 MiB | 1,234.1 MiB | 26,050 MiB·s | `e2e-runner` (geteilt) |
| 6 | **Moli v1.1.28** (`--realtime`, Rust + V8 + Stylo) | Rust + V8 CDP-Alternative | ⚠️ PARTIAL | **3/4**[^moli] | 32,663 ms | 12.3 MiB | 82.2 MiB | 163.8 MiB | **2,685 MiB·s** | 330 MB |
| 7 | **Cloudflare Kitesurf** (`2026.11.12`, Rust / Blitz + Stylo) | Cloudflare Rust/WASM CDP | ⚠️ PARTIAL | 2/4 | 47,025 ms | 362.8 MiB | 684.2 MiB | 838.6 MiB | 32,175 MiB·s | 480 MB |
| 8 | **Obscura v0.2.7** (Rust + V8 Headless) | Rust + V8 CDP-Alternative | ⚠️ PARTIAL | 2/4 | 34,013 ms | 3.7 MiB | 68.7 MiB | 79.8 MiB | 2,337 MiB·s | 370 MB |
| 9 | **Lightpanda 1.0.6** (Zig + V8 Headless) | Zig + V8 CDP-Alternative | ⚠️ PARTIAL | 2/4 | 54,978 ms | **2.9 MiB** | 49.2 MiB | 59.8 MiB | 2,705 MiB·s | **243 MB** |
| 10 | **OxiBrowser v0.28.0** (100% Pure Rust, `boa_engine`) | Reines Rust CDP (ohne V8) | ⚠️ PARTIAL | 1/4 | 2,013 ms | 8.8 MiB | **9.6 MiB** | **10.4 MiB** | **19 MiB·s** | 254 MB |

[^moli]: **Moli v1.1.28** erreichte im isolierten Einzellauf **4/4 PASS (`21.6 s`)**. Im sequenziellen 10-Engine-Lauf bestand es Test 4 (Antrag + Ablehnung im Corporate-Portal + Statusprüfung im Public-Portal) vollständig in `11.66 s`, lief jedoch in Test 3 in einen Timeout, weil der Klick auf die Einwilligungs-Checkbox (KVKK) während des Scrollens nicht ausgelöst wurde.

---

## RAM-Messmethodik

Ein isolierter Peak-Speicherwert kann täuschen: Eine schnellere Engine belegt kurzzeitig möglicherweise mehr RAM, verursacht über die gesamte Laufzeit hinweg aber geringere Speicherreservierungskosten. Daher werden für jede Engine vier Kennzahlen gemeinsam erfasst:

- **Leerlauf-RAM (Idle):** Basisspeicherverbrauch des externen CDP-Containers unmittelbar vor Testbeginn.
- **Durchschnitts-RAM (Ø):** Arithmetisches Mittel aller während des Testlaufs erfassten Messpunkte.
- **Peak-RAM:** Höchster während des Laufs gemessener momentaner Speicherverbrauch.
- **RAM-Kosten (`MiB·s`):** `Ø RAM (MiB) × Gesamtdauer (s)` — zum direkten Vergleich der Speichersekunden-Kosten (memory-seconds) in CI-Containern.

Messquellen ([`e2e/run-benchmarks.mjs`](e2e/run-benchmarks.mjs)):
1. **Lokale Playwright-Engines (`linux-proc-rss:browser-subprocesses`):** Alle `250 ms` wird der gesamte von Playwright gestartete Kindprozessbaum gescannt; `node`, `npm`, `npx`, `sh`, `bash`, `dash` und `ps` werden herausgefiltert, sodass ausschließlich echte Browser-Prozesse (`chrome-headless-shell`, `chrome`, `firefox`, `Isolated Web Co`, `WPEWebProcess`, `WPENetworkProcess` usw.) per `RSS` summiert werden.
2. **Externe CDP-Container (`docker-stats`):** Alle `350 ms` wird über das schreibgeschützte `/var/run/docker.sock` die Docker Engine API (`GET /containers/<name>/stats?stream=false&one-shot=true`) abgefragt und `memory_stats.usage - inactive_file` protokolliert.

---

## Zentrale technische Erkenntnisse

### 1. Integrierte Playwright-Engines: Warum `chromium-headless-shell` empfohlen wird
Alle 5 integrierten Engines (**`playwright-recommended`**, **`chromium-full`**, **`google-chrome`**, **`playwright-firefox`**, **`playwright-webkit`**) bestanden sämtliche 4 Szenarien sauber mit **4/4 PASS**. Die Live-Speichertelemetrie bestätigt Playwrights CI-Empfehlung eindeutig:

- **Google Chrome Stable** war im Einzellauf die schnellste voll kompatible Engine (**`21.1 s`**), benötigte dabei jedoch **`1,236.7 MiB` Peak-RAM**.
- **`chromium-headless-shell`** erreichte dieselbe 4/4-Erfolgsquote mit **`709.7 MiB` Peak-RAM** und **`14,867 MiB·s`** RAM-Kosten — **35–45% geringere RAM-Kosten** als Full Chromium (`25,170 MiB·s`), Chrome (`23,052 MiB·s`), Firefox (`24,050 MiB·s`) und WebKit (`26,050 MiB·s`).

### 2. Moli v1.1.28 (`Rust + V8 + Stylo`) — Leistungsfähigste Nicht-Chromium-Alternative
- Die **einzige der 5 alternativen Engines, die das gesamte Angular + OpenNG-Formular ausfüllen, eine Datei hochladen, sich im Corporate-Portal anmelden, eine Ablehnung aussprechen und das Ergebnis im Public-Portal verifizieren konnte** (Test 4: `11.66 s`, im Einzellauf `4/4` in `21.6 s`).
- Erreichte im Vergleich zu Chrome **~7.5× niedrigeren Peak-RAM** (`163.8 MiB` vs. `1,236.7 MiB`) und **~8.5× niedrigere RAM-Kosten** (`2,685 MiB·s` vs. `23,052 MiB·s`).
- **Docker-Anforderungen:** Für dynamische Angular/SPA-Interaktionen ist zwingend das Flag **`--realtime`** statt `--layout` erforderlich; zudem erwartet der CDP-HTTP-Endpunkt im `Host`-Header ein IPv4-Literal statt des Containernamens (gelöst via `dns.lookup()` in [`e2e/tests/engine-fixture.ts`](e2e/tests/engine-fixture.ts)), und für die Schriftdarstellung wird `libfontconfig1` benötigt ([`browsers/moli/Dockerfile`](browsers/moli/Dockerfile)).

### 3. Cloudflare Kitesurf (`Rust / Blitz + Stylo + V8`) — Rendering auf Chrome-Niveau, ein `<tr>`-Blocker
- Füllte **alle 15 OpenNG-Komponenten** im öffentlichen Formular aus (inklusive `DateTimePicker` und `FileUpload`), speicherte den Datensatz in PostgreSQL, meldete sich im Corporate-Panel an und filterte die Antragstabelle erfolgreich.
- Scheiterte an Playwrights Assertion `expect(getByTestId('row-...')).toBeVisible()`, da die Blitz-Layout-Engine für `display: table-row` (`<tr>`)-Knoten eine leere Box-Geometrie zurückgibt und Playwright die Zeile deshalb als unsichtbar (`hidden`) meldet.
- Aufgrund der `workerd`-Laufzeitumgebung verbrauchte es **`362.8 MiB` im Leerlauf**, **`838.6 MiB` Peak-RAM** und **`32,175 MiB·s`** — überraschenderweise sogar mehr als `chromium-headless-shell`.

### 4. Obscura v0.2.7 (`Rust + V8`)
- Sehr sparsam mit **`3.7 MiB` Leerlauf / `79.8 MiB` Peak-RAM** und **`2,337 MiB·s`**; verarbeitete OpenNG `Select`, `AutoComplete` und `MultiSelect` sauber.
- Lief im Datums-/Uhrzeitschritt in einen Timeout, weil sich das OpenNG-Overlay `p-datepicker` im DOM nicht öffnen ließ; außerdem fehlt im Schriftpaket des Images das `₺`-Glyphenzeichen.
- **Docker-Anforderungen:** Benötigt einen mindestens 32 Byte langen `OBSCURA_CDP_TOKEN` sowie `--allow-private-network` für den Zugriff auf das interne Docker-Netzwerk.

### 5. Lightpanda 1.0.6 (`Zig + V8`)
- Minimaler Fußabdruck mit **`2.9 MiB` Leerlauf-RAM**, **`59.8 MiB` Peak-RAM**, **`243 MB` Image-Größe** sowie der **schnellsten Seitenlade- und Validierungszeit aller 10 Engines in Test 2 (`852 ms`)**.
- Die minimalistische CSS-Layout-Engine kollabiert die CSS-Grid/Flex-Regeln des OpenNG-Aura-Themes zu ein Zeichen breiten vertikalen Spalten, wodurch `#sector` (`AutoComplete`) nicht mehr bedienbar ist. Sehr schnell für Web-Scraping und schlanke DOM-Szenarien, aber noch nicht reif für komplexe SPA-Komponentenbibliotheken.
- **Docker-Anforderungen:** `--advertise-host lightpanda --remote-allow-origins * --cdp-max-message-size 10485760`.

### 6. OxiBrowser v0.28.0 (`100% Pure Rust + boa_engine`, ohne V8)
- Verbraucht ohne V8 nur **`8.8 MiB` Leerlauf / `10.4 MiB` Peak-RAM** (aus dem Quellcode gebaut in [`browsers/oxibrowser/Dockerfile`](browsers/oxibrowser/Dockerfile)).
- Obwohl die WebSocket-Verbindung zustande kommt, bricht Playwrights initialer `connectOverCDP`-Handshake mit **`Protocol error (Browser.setDownloadBehavior): Browser.setDownloadBehavior not implemented`** ab. Interessant für direkte CDP/WebSocket-Automatisierung, doch die Playwright-CDP-Integration befindet sich noch in einem frühen Stadium.

---

## Visueller Rendering-Vergleich

Echte Test-Screenshots, die zeigen, wie die alternativen Engines exakt dieselbe Angular-22- + OpenNG-Aura-Oberfläche rendern:

### Cloudflare Kitesurf — Corporate-Prüftabelle
Render-Ergebnis nach dem Ausfüllen aller 15 OpenNG-Komponenten, Anmeldung im Corporate-Panel und Filterung nach `APP-2026-9C2CDA` (`₺`-Symbol, 5-Sterne-Bewertung sowie die Badges `ACİL` und `Beklemede` auf Chrome-Niveau; lediglich die `<tr>`-Sichtbarkeitsgeometrie fehlt):

![Cloudflare Kitesurf Corporate-Tabellen-Rendering](docs/screenshots/kitesurf-corporate-table.png)

### Moli v1.1.28 (`--realtime`) — Öffentliches Antragsformular
Vollständiges Stylo + V8-Rendering von `DateTimePicker` (`18.12.2026 11:30`), `DatePicker` (`25.06.2027`), `InputNumber` (`₺480.000,00`), `Slider` (`80/100`), `Rating` (`5/5`), `ToggleSwitch`, `RadioButton`, `Textarea` und `FileUpload` (`sample-document.txt`):

![Moli v1.1.28 Öffentliches Antragsformular](docs/screenshots/moli-public-form.png)

### Obscura v0.2.7 — Öffentliches Antragsformular
`Select`, `AutoComplete` und `MultiSelect` (`3 items selected`) funktionieren sauber; im Budgetfeld fehlt das `₺`-Glyphenzeichen (`□350.000,00`) und der Lauf stoppt bei der Datumsauswahl, da das `p-datepicker`-Overlay nicht öffnet:

![Obscura v0.2.7 Öffentliches Antragsformular](docs/screenshots/obscura-public-form.png)

### Lightpanda 1.0.6 — Auswirkung der minimalen CSS-Layout-Engine
Durch die minimale CSS-Engine bricht das OpenNG-Aura-Grid/Flex-Layout zusammen und Dropdown-Texte umbrechen in vertikale Ein-Zeichen-Spalten:

![Lightpanda 1.0.6 Öffentliches Antragsformular](docs/screenshots/lightpanda-public-form.png)

---

## Getestete Anwendung & OpenNG-Komponentenabdeckung

Der Workflow erstreckt sich über zwei getrennte Portale: Im **Public Portal** kann jeder einen Projekt-/Förderantrag einreichen, im **Corporate Portal** prüft ein autorisierter Sachbearbeiter die Anträge und **genehmigt** oder **lehnt sie ab**, woraufhin der Status im Public Portal per Tracking-Code sofort verifiziert wird.

- **Backend (`.NET 10` + `EF Core 10` + `PostgreSQL 16`):**
  - `PublicApi` (`:5001`): Antrag erstellen (`POST /api/applications`), Dateianhang hochladen (`POST /api/applications/{id}/attachment`), Statusabfrage per Tracking-Code, Übersichtsmetriken.
  - `CorporateApi` (`:5002`): Demo-Login (`POST /api/auth/login`), gefilterte Antragsliste, Entscheidung treffen (`POST /api/review/applications/{id}/decision` — Genehmigen/Ablehnen).
  - Der gemeinsame `AppDbContext` legt beim Start ohne Race-Conditions per PostgreSQL `pg_advisory_lock` Seed-Datensätze an.
- **Frontend (`Angular 22` + `@openng/optimus-ui@2.1.0` + `@openng/icons@1.0.0`):**
  - **Public UI (`:4201`):** `InputText`, `InputMask` (Telefon), durchsuchbares `Select`, Stadt-`Select`, `AutoComplete`, `MultiSelect`, `DatePicker` (`showTime` Datum+Uhrzeit und nur Datum), `InputNumber` (TRY-Währung), `Slider`, `Rating`, `ToggleSwitch`, `RadioButton`, `Textarea`, `FileUpload`, `Checkbox`, `Tabs`, `Tag`, `Toast`.
  - **Corporate UI (`:4202`):** `Password`, `InputText`, `Select`, `ToggleSwitch`, `Table`, `Dialog`, `Button`, `Tag`, `Toast`.
- **4 E2E-Testszenarien ([`e2e/tests/application-workflow.spec.ts`](e2e/tests/application-workflow.spec.ts)):**
  1. `.NET 10` PublicApi + CorporateApi Health- & Authentifizierungs-Verträge
  2. Clientseitige Validierung & Barrierefreiheits-Feedback in der Public UI
  3. Vollständiges OpenNG-Formular + Datei-Upload → Corporate-**Genehmigung** → Public-Statusprüfung
  4. Public-Antrag → Corporate-**Ablehnung** → Public-Statusprüfung

---

## Parallellast- & Skalierbarkeits-Benchmark (`w=1, 2, 4, 6` × 12 schwere Szenarien)

Einzel-Worker-Läufe (`w=1`) zeigen die Grundkompatibilität, doch reale CI-Pipelines führen Tests parallel aus. Im Parallellast-Benchmark wurde jede Engine mit **12 eindeutigen kompletten End-to-End-Lebenszyklen** (15 OpenNG-Komponenten + Datei-Upload + Corporate-Login [Reviewer & Admin] + Tabellenfilterung + Genehmigen/Ablehnen-Dialog + Public-Tracking-Prüfung) unter den Profilen **`w=1`, `w=2`, `w=4` und `w=6`** in insgesamt **304 schweren E2E-Läufen** belastet (`10 vCPU` / `7.75 GiB RAM` Docker VM ARM64; PostgreSQL wurde vor jedem Lauf auf 2 Seed-Datensätze zurückgesetzt).

Vollständige Parallellast-Berichte: [Markdown-Bericht](docs/parallel-load-report.md) · [Interaktiver HTML-Bericht](docs/parallel-load-report.html) · [JSON-Rohdaten](docs/parallel-load-report.json)

### 6 Full-Workflow-Engines — Zusammenfassung der Parallel-Skalierung

> **Warum `PSS` (Proportional Set Size)?** Bei parallelen Workern zählt die Summe der rohen `RSS`-Werte gemeinsam genutzte `.so`-Bibliotheken in jedem Prozess mehrfach und überzeichnet den Speicherverbrauch um den Faktor 2.5–3.4× (z. B. beträgt bei `google-chrome w=6` der rohe `RSS` `6,983.7 MiB`, der reale physische `PSS` hingegen `2,032.8 MiB`). Die folgende Tabelle vergleicht physischen RAM direkt mittels **`Linux PSS (/proc/<pid>/smaps_rollup)`** für lokale Engines und **Docker cgroup (`usage - inactive_file`)** für externe CDP-Container.

| Engine | Bestanden (`w=1→6`) | `w=1`-Dauer | Schnellste Dauer (Speedup) | Durchsatz (Max.) | Peak physischer RAM (`w=4` / `w=6`) | Gesamtbaum-Peak (`w=4` / `w=6`) | RAM-Kosten (`w=1` → `w=4` → `w=6`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Playwright Empfohlen** (`chromium-headless-shell`) | **48/48** ✅ | 107.33 s | **34.37 s** (`w=4`, **3.12×**) | **20.9 Tests/Min.** | **1,022.9** / 1,404.3 MiB | **1,619.7** / 2,254.6 MiB | `35,183` → **`26,065`** → `37,046 MiB·s` |
| **Full Chromium** (`channel: chromium`) | **48/48** ✅ | 118.27 s | 39.14 s (`w=4`, 3.02×) | 18.4 Tests/Min. | 1,459.6 / 2,122.8 MiB | 2,074.6 / 2,971.0 MiB | `58,177` → `44,556` → `63,780 MiB·s` |
| **Google Chrome Stable** (`channel: chrome`) | **48/48** ✅ | 111.41 s | 39.66 s (`w=4`, 2.81×) | 18.1 Tests/Min. | 1,510.2 / 2,032.8 MiB | 2,094.5 / 2,840.4 MiB | `56,126` → `45,906` → `63,493 MiB·s` |
| **Playwright Firefox** (Gecko) | **48/48** ✅ | 126.16 s | 63.08 s (`w=6`, 2.00×) | 11.4 Tests/Min. | 2,368.7 / 3,362.6 MiB | 2,967.8 / **4,240.2 MiB** | `83,646` → `125,586` → `159,512 MiB·s` |
| **Playwright WebKit** (Safari) | **48/48** ✅ | 158.50 s | 82.87 s (`w=6`, 1.91×) | 8.7 Tests/Min. | 2,609.7 / **3,478.3 MiB** | 3,235.2 / **4,326.6 MiB** | `94,659` → `134,521` → `187,363 MiB·s` |
| **Moli v1.1.28** (`--realtime`, Rust + V8) | 22/48 ⚠️[^moli-par] | 172.90 s | 69.04 s (`w=2`, 10/12) | 8.7 Tests/Min. | 443.8 / **552.4 MiB** | — (CDP-Container) | `30,120` → `16,153` → `16,513 MiB·s` |

[^moli-par]: **Moli v1.1.28** lieferte bei `w=2` starke `10/12 PASS` mit nur `302.0 MiB` Peak-RAM, fiel jedoch bei `w=4` auf `6/12` und bei `w=6` auf `1/12` ab und erzeugte unter hoher Parallelität CDP-Zielkollisionen (**`Error: Duplicate target`**).

### 5 entscheidende CI-Erkenntnisse aus der Parallellast

1. **Führungswechsel unter Parallellast — `chromium-headless-shell` ist zugleich am schnellsten und am günstigsten:** Während `google-chrome` im Einzellauf leicht vorne lag, schlug **`chromium-headless-shell` (`34.37 s`, `20.9 Tests/Min.`)** bei 12 parallelen Szenarien (`w=4`) sowohl `google-chrome` (`39.66 s`) als auch `chromium-full` (`39.14 s`) um **13–15%** — bei **43% geringeren RAM-Kosten (`26,065` vs. `45,906 MiB·s`)** und sogar **26% geringeren** Gesamtkosten als sein eigener serieller `w=1`-Lauf.
2. **Der Wendepunkt der Chromium-Familie liegt bei `w=4`:** Alle drei Varianten (`headless-shell`, `chromium-full`, `google-chrome`) erreichten ihre Höchstgeschwindigkeit bei **`w=4`** (`817–861%` Peak-CPU). Bei **`w=6`** waren alle 10 vCPUs gesättigt (`954–963%` Peak-CPU), die Gesamtlaufzeit sank nicht weiter (`headless-shell` verschlechterte sich sogar von `34.37 s` → `36.24 s`), die Einzeltest-P95-Latenz sprang von `11.5 s` → `19.6 s` und die RAM-Kosten stiegen um **+42%**.
3. **Firefox & WebKit blähen sich parallel stark auf (OOM-Risiko auf 4-GiB-CI-Runnern):** Gecko und WebKit erzielten bei `w=6` lediglich `1.91–2.00×` Speedup (`32–33%` Parallelisierungseffizienz), ließen den Speicher des gesamten Prozessbaums aber auf **4.24–4.33 GiB** ansteigen und überschritten damit typische 4-GiB-CI-Container-Limits. Ihre RAM-Kosten erreichten das **6.1×- (Firefox)** bzw. **7.2×-Fache (WebKit)** von `headless-shell w=4`. Für nächtliche Cross-Browser-Läufe ist **`w=2`** die sicherste Obergrenze.
4. **Experimentelle externe CDP-Engines (`w=4` Parallel-Sitzungsprobe):**
   - **Cloudflare Kitesurf**, **Obscura v0.2.7** und **Lightpanda 1.0.6** unterstützten unter `w=4` die **`isolated-context`**-Isolation (`Target.createBrowserContext`) ohne Abstürze oder Tab-Kollisionen, blieben aber an denselben OpenNG-Kompatibilitätsblockern (`<tr>`-Sichtbarkeit, `p-datepicker`, `#sector`) hängen wie im seriellen Lauf.
   - `w=4`-Peak-RAM: **Lightpanda `229.5 MiB`**, **Obscura `314.2 MiB`**, **Cloudflare Kitesurf `1,279.0 MiB`** (höher als `headless-shell w=4` mit `1,022.9 MiB`!). **OxiBrowser (`17.6 MiB`)** brach erneut beim Handshake-Fehler `Browser.setDownloadBehavior` ab.
5. **Leitfaden zur CI-Worker-Dimensionierung:**
   - **2–4 GiB CI-Container (PR-Gate):** `playwright-recommended` + `workers: 4` (`~1.62 GiB` Gesamtbaum-Peak, `3.12×` Speedup)
   - **Cross-Browser Nightly (Firefox / WebKit):** `workers: 2` (`~1.67–1.81 GiB` Gesamtbaum-Peak, halbe Speicherkosten gegenüber `w=4/6`)

---

## Wann welche Engine einsetzen?

| Szenario | Empfohlene Engine & Worker | Warum? |
| :--- | :--- | :--- |
| **Tägliche CI- / PR-E2E-Tests (Standard)** | `playwright-recommended` (`w=4`) | 100% Kompatibilität, **am schnellsten unter Parallellast (`34.37 s`)**, höchster Durchsatz (`20.9 Tests/Min.`) und **43–86% geringere RAM-Kosten**. |
| **Echte Chrome-Parität** | `google-chrome` (`w=2` oder `w=4`) | Exakte Übereinstimmung mit Produktions-Chrome; `39.66 s` und `2.09 GiB` Gesamtbaum-Peak bei `w=4`. |
| **Cross-Browser-Verifizierung** | `playwright-firefox` + `playwright-webkit` (`w=2`) | Oberhalb von `w=2` stagniert das Gecko/WebKit-Speedup, während der RAM über 4 GiB ansteigt — `w=2` ist optimal für Nightly-Läufe. |
| **RAM-arme Rust-SPA-Experimente** | `moli-rust` (`w=1` / `w=2`) | Besteht 10/12 bei `w=2` mit nur `302 MiB` Peak-RAM; bei `w=4/6` bestehen noch Stabilitäts- und `Duplicate target`-Probleme. |
| **Ultraleichtes HTML/DOM-Scraping & parallele Smoke-Tests** | `lightpanda-zig` / `obscura-rust` (`w=4`) | Unterstützt `w=4` isolierte Kontexte bei nur `229–314 MiB` Peak-RAM; nicht geeignet für komplexe OpenNG/CSS-Grid-UIs. |

---

## Schnellstart (Docker Compose)

### Voraussetzungen
- Docker & Docker Compose v2 (Linux / macOS Apple Silicon oder x86_64)

### 1. Anwendungs-Stack starten
```bash
docker compose up -d --build
```

| Dienst | Lokale Adresse | Beschreibung |
| :--- | :--- | :--- |
| **Public UI** | http://localhost:4201 | Öffentliches OpenNG-Antragsportal |
| **Corporate UI** | http://localhost:4202 | Corporate-Prüf- und Genehmigungs-Dashboard |
| **Public API** | http://localhost:5001 | `.NET 10` Public Minimal API |
| **Corporate API** | http://localhost:5002 | `.NET 10` Corporate Minimal API |
| **PostgreSQL 16** | `localhost:5439` | Gemeinsame Datenbank (`portal_user` / `portal_pass` / `e2e_portal`) |

> **Demo-Zugangsdaten Corporate-Portal:** `reviewer@corp.local` / `CorpPass123!`

### 2. Alle 10 Browser-Engines vergleichen
```bash
# Die 5 externen Rust/Zig-CDP-Browser-Container starten
docker compose --profile e2e up -d --build obscura lightpanda kitesurf moli oxibrowser

# Alle 10 Engines nacheinander ausführen und Live-RAM-Berichte erzeugen
docker compose --profile e2e run --rm --build e2e-runner
```

### 3. Nur ausgewählte Engines ausführen
```bash
docker compose --profile e2e run --rm \
  -e ONLY_ENGINES=playwright-recommended,google-chrome,moli-rust,kitesurf-cloudflare \
  e2e-runner
```

Gültige Werte für `ONLY_ENGINES`:
`playwright-recommended`, `chromium-full`, `google-chrome`, `playwright-firefox`, `playwright-webkit`, `moli-rust`, `kitesurf-cloudflare`, `obscura-rust`, `lightpanda-zig`, `oxibrowser-rust`.

### 4. Parallellast- & Skalierbarkeits-Benchmark ausführen (`w=1, 2, 4, 6` × 12 Szenarien)
```bash
# Die 6 Full-Workflow-Engines mit w=1,2,4,6 × 12 schweren Szenarien + 4 experimentelle CDP-Engines im w=4-Test ausführen
docker compose --profile e2e run --rm --build \
  -e WORKER_PROFILES=1,2,4,6 \
  -e LOAD_SCENARIOS=12 \
  -e INCLUDE_CDP_PROBE=true \
  e2e-runner node run-parallel-benchmark.mjs

# Benutzerdefiniertes Lastprofil für ausgewählte Engines (z. B. 24 Szenarien, w=1,4)
docker compose --profile e2e run --rm \
  -e ONLY_ENGINES=playwright-recommended,google-chrome \
  -e WORKER_PROFILES=1,4 \
  -e LOAD_SCENARIOS=24 \
  e2e-runner node run-parallel-benchmark.mjs
```

Die Ausgaben werden lokal unter `e2e/reports/` gespeichert:
- `e2e/reports/comparison-report.{html,md,json}` — Basisbericht zu Kompatibilität & RAM der 10 Engines
- `e2e/reports/parallel-load-report.{html,md,json}` — Parallellast-Bericht (`w=1,2,4,6`) mit Skalierung, `PSS/RSS`, CPU% und P95-Latenz
- `e2e/reports/<engine-id>/html/index.html` und `e2e/reports/parallel/<engine-id>-w<N>/html/index.html` — Playwright-HTML-Berichte pro Engine/Worker-Profil

Archivierte Berichte der letzten sauberen Läufe sind direkt in diesem Repository einsehbar:
- 10-Engine-Basis-Benchmark: [`docs/comparison-report.md`](docs/comparison-report.md) · [`docs/comparison-report.html`](docs/comparison-report.html) · [`docs/comparison-report.json`](docs/comparison-report.json)
- Parallellast-Benchmark (`304` schwere Läufe): [`docs/parallel-load-report.md`](docs/parallel-load-report.md) · [`docs/parallel-load-report.html`](docs/parallel-load-report.html) · [`docs/parallel-load-report.json`](docs/parallel-load-report.json)

---

## Projektstruktur

```text
.
├── backend/
│   ├── Shared/                  # Gemeinsame Modelle, DTOs und PostgreSQL AppDbContext
│   ├── PublicApi/               # Öffentliche .NET-10-Antrags-API
│   └── CorporateApi/            # .NET-10-API für Prüfung & Genehmigung
├── frontend/
│   ├── public-ui/               # Angular 22 + OpenNG (@openng/optimus-ui) Public Portal
│   └── corporate-ui/            # Angular 22 + OpenNG Corporate-Verwaltungs-Dashboard
├── browsers/
│   ├── moli/                    # Angepasstes Dockerfile für Moli v1.1.28 (Rust + V8 + Stylo)
│   └── oxibrowser/              # Source-Build-Dockerfile für OxiBrowser v0.28.0 (Pure Rust + boa_engine)
├── e2e/
│   ├── Dockerfile.playwright    # Playwright 1.65.1 + 5 integrierte Engines (inkl. ARM64 Chrome)
│   ├── run-benchmarks.mjs       # Basis-Orchestrator für 10 Engines + Live-RSS- & Docker-Stats-Sampler
│   ├── run-parallel-benchmark.mjs # Parallellast-Orchestrator (w=1..N, Linux PSS + RSS + CPU% + DB-Reset)
│   ├── playwright.config.ts     # Playwright-Konfiguration nach Engine, Suite und Worker-Anzahl
│   └── tests/
│       ├── engine-fixture.ts    # Externe CDP-Verbindungen + Schutz paralleler isolierter Tabs
│       ├── workflow-helpers.ts  # Gemeinsame Helfer für OpenNG-Formular & Corporate-Entscheidungen
│       ├── application-workflow.spec.ts # 4 zentrale Kompatibilitätsszenarien
│       └── parallel-load.spec.ts        # Parallellast-Suite mit 12+ schweren End-to-End-Zyklen
├── docs/
│   ├── comparison-report.{md,html,json}    # Archiv des 10-Engine-Basis-Benchmarks
│   ├── parallel-load-report.{md,html,json} # Archiv des Parallellast-Benchmarks (w=1,2,4,6)
│   └── screenshots/                        # Visuelle Render-Screenshots je Engine
├── README*.md                   # Mehrsprachige Dokumentation (EN, TR, RU, ZH-CN, JA, DE)
├── docker-compose.yml           # Orchestrierung aller 11 Dienste
└── LICENSE                      # MIT-Lizenz
```
