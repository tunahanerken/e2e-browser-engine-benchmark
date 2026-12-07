# E2E Browser Engine Benchmark — 10 Engines + Live RAM Cost

[![.NET 10](https://img.shields.io/badge/.NET-10.0-512BD4?logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/)
[![Angular 22](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)](https://angular.dev/)
[![OpenNG](https://img.shields.io/badge/UI-OpenNG%20Optimus%202.1-10B981)](https://www.npmjs.com/package/@openng/optimus-ui)
[![Playwright](https://img.shields.io/badge/Playwright-1.65.1-2EAD33?logo=playwright&logoColor=white)](https://playwright.dev/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

🌐 **English** | [Türkçe](README.tr.md) | [Русский](README.ru.md) | [简体中文](README.zh-CN.md) | [日本語](README.ja.md) | [Deutsch](README.de.md)

An end-to-end benchmark of **10 browser engines** (5 built-in Playwright engines + 5 next-generation Rust/Zig CDP engines) measuring **E2E compatibility, execution duration, visual rendering quality, and live RAM cost (`MiB·s`)** on a realistic **2× .NET 10 API + PostgreSQL 16 + 2× Angular 22 (`@openng/optimus-ui`)** enterprise application & approval workflow.

> **Why this benchmark?**  
> To measure the real-world speed and memory gap between Playwright's CI-recommended default `chromium-headless-shell` and Full Chromium, Google Chrome, Firefox, and WebKit — while stress-testing emerging Rust/Zig headless browsers gaining traction on Reddit, Hacker News, and the Rust ecosystem (**Moli**, **Cloudflare Kitesurf**, **Obscura**, **Lightpanda**, and pure-Rust **OxiBrowser**) side-by-side against a rich component-heavy Angular/OpenNG application (DateTimePicker, MultiSelect, AutoComplete, FileUpload, DataTable, Dialog).

---

## Architecture

```mermaid
flowchart LR
    subgraph App["Application Stack (Docker)"]
        PUI["Public UI<br/>Angular 22 + OpenNG<br/>:4201"] --> PAPI["Public API<br/>.NET 10 Minimal API<br/>:5001"]
        CUI["Corporate UI<br/>Angular 22 + OpenNG<br/>:4202"] --> CAPI["Corporate API<br/>.NET 10 Minimal API<br/>:5002"]
        PAPI --> DB[("PostgreSQL 16<br/>:5439")]
        CAPI --> DB
    end

    subgraph Runner["E2E Benchmark & Telemetry"]
        PW["e2e-runner<br/>Playwright 1.65.1<br/>+ Live RAM Sampler"]
        DS["/var/run/docker.sock<br/>(Docker Engine Stats API)"]
    end

    subgraph Builtin["5 Built-in Playwright Engines (RSS Sampling)"]
        B1["chromium-headless-shell"]
        B2["Full Chromium"]
        B3["Google Chrome Stable"]
        B4["Firefox (Gecko)"]
        B5["WebKit (Safari)"]
    end

    subgraph External["5 External Rust/Zig CDP Containers (Docker Stats)"]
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

## 10-Engine Benchmark Results

Last clean run timestamp: **`2026-11-28T22:20:09Z`** (Apple Silicon / Docker Desktop Linux ARM64, Playwright `1.65.1`).  
Full reports: [Markdown Report](docs/comparison-report.md) · [Interactive HTML Report](docs/comparison-report.html) · [Raw JSON Data](docs/comparison-report.json)

| # | Engine | Category | Result | Passed | Duration | Idle RAM | Avg RAM | Peak RAM | RAM Cost (`MiB·s`) | Image Size |
| :-: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | **Playwright Recommended** (`chromium-headless-shell` 159) | Built-in Playwright (CI Default) | ✅ PASS | **4/4** | 27,967 ms | — | **531.6 MiB** | **709.7 MiB** | **14,867 MiB·s** | `e2e-runner` (4.04 GB shared) |
| 2 | **Full Chromium** (`channel: chromium` 159) | Built-in Playwright Full Engine | ✅ PASS | **4/4** | 24,655 ms | — | 1,020.9 MiB | 1,203.0 MiB | 25,170 MiB·s | `e2e-runner` (shared) |
| 3 | **Google Chrome Stable** (`channel: chrome` 158 ARM64) | Official Chrome (.deb) | ✅ PASS | **4/4** | **21,114 ms** | — | 1,091.8 MiB | 1,236.7 MiB | 23,052 MiB·s | `e2e-runner` (shared) |
| 4 | **Playwright Firefox** (Gecko 159.0) | Non-Chromium Full Engine | ✅ PASS | **4/4** | 25,359 ms | — | 948.4 MiB | 1,212.2 MiB | 24,050 MiB·s | `e2e-runner` (shared) |
| 5 | **Playwright WebKit** (Safari 27.2) | Non-Chromium Full Engine | ✅ PASS | **4/4** | 33,427 ms | — | 779.3 MiB | 1,234.1 MiB | 26,050 MiB·s | `e2e-runner` (shared) |
| 6 | **Moli v1.1.28** (`--realtime`, Rust + V8 + Stylo) | Rust + V8 CDP Alternative | ⚠️ PARTIAL | **3/4**[^moli] | 32,663 ms | 12.3 MiB | 82.2 MiB | 163.8 MiB | **2,685 MiB·s** | 330 MB |
| 7 | **Cloudflare Kitesurf** (`2026.11.12`, Rust / Blitz + Stylo) | Cloudflare Rust/WASM CDP | ⚠️ PARTIAL | 2/4 | 47,025 ms | 362.8 MiB | 684.2 MiB | 838.6 MiB | 32,175 MiB·s | 480 MB |
| 8 | **Obscura v0.2.7** (Rust + V8 Headless) | Rust + V8 CDP Alternative | ⚠️ PARTIAL | 2/4 | 34,013 ms | 3.7 MiB | 68.7 MiB | 79.8 MiB | 2,337 MiB·s | 370 MB |
| 9 | **Lightpanda 1.0.6** (Zig + V8 Headless) | Zig + V8 CDP Alternative | ⚠️ PARTIAL | 2/4 | 54,978 ms | **2.9 MiB** | 49.2 MiB | 59.8 MiB | 2,705 MiB·s | **243 MB** |
| 10 | **OxiBrowser v0.28.0** (100% Pure Rust, `boa_engine`) | Pure Rust CDP (No V8) | ⚠️ PARTIAL | 1/4 | 2,013 ms | 8.8 MiB | **9.6 MiB** | **10.4 MiB** | **19 MiB·s** | 254 MB |

[^moli]: **Moli v1.1.28** achieved **4/4 PASS (`21.6 s`)** in an isolated single-engine run. In the sequential 10-engine run, it passed Test 4 (Application + Corporate Rejection + Public Status Verification) completely in `11.66 s`, but timed out on Test 3 because the privacy/consent checkbox click did not register while scrolling.

---

## RAM Measurement Methodology

Peak memory alone can be misleading: a faster engine may briefly allocate more RAM yet cost less in total memory reservation over time. Therefore, four metrics are recorded together for each engine:

- **Idle RAM:** Baseline memory consumed by an external CDP container right before tests start.
- **Avg RAM:** Arithmetic mean of memory samples collected throughout the test run.
- **Peak RAM:** Highest instantaneous memory measured during the run.
- **RAM Cost (`MiB·s`):** `Avg RAM (MiB) × Total Duration (s)` — directly comparing memory-seconds cost in CI containers.

Measurement sources ([`e2e/run-benchmarks.mjs`](e2e/run-benchmarks.mjs)):
1. **Local Playwright Engines (`linux-proc-rss:browser-subprocesses`):** Every `250 ms`, the entire child process tree spawned by Playwright is scanned; `node`, `npm`, `npx`, `sh`, `bash`, `dash`, and `ps` are excluded so only genuine browser processes (`chrome-headless-shell`, `chrome`, `firefox`, `Isolated Web Co`, `WPEWebProcess`, `WPENetworkProcess`, etc.) are summed via `RSS`.
2. **External CDP Containers (`docker-stats`):** Every `350 ms`, the Docker Engine API (`GET /containers/<name>/stats?stream=false&one-shot=true`) is polled over read-only `/var/run/docker.sock`, recording `memory_stats.usage - inactive_file`.

---

## Key Technical Findings

### 1. Built-in Playwright Engines: Why `chromium-headless-shell` Is Recommended
All 5 built-in engines (**`playwright-recommended`**, **`chromium-full`**, **`google-chrome`**, **`playwright-firefox`**, **`playwright-webkit`**) passed all 4 scenarios cleanly with **4/4 PASS**. Live memory telemetry clearly validates Playwright's CI recommendation:

- **Google Chrome Stable** was the fastest fully compatible single-run engine (**`21.1 s`**), but consumed **`1,236.7 MiB` Peak RAM**.
- **`chromium-headless-shell`** achieved the same 4/4 pass rate with **`709.7 MiB` Peak RAM** and **`14,867 MiB·s`** RAM cost — **35–45% lower RAM cost** than Full Chromium (`25,170 MiB·s`), Chrome (`23,052 MiB·s`), Firefox (`24,050 MiB·s`), and WebKit (`26,050 MiB·s`).

### 2. Moli v1.1.28 (`Rust + V8 + Stylo`) — Most Capable Non-Chromium Alternative
- The **only engine among the 5 alternatives able to complete the entire end-to-end Angular + OpenNG form, upload a file, log into the Corporate portal, issue a rejection decision, and verify the status back on the Public portal** (Test 4: `11.66 s`; isolated run: `4/4` in `21.6 s`).
- Delivered **~7.5× lower Peak RAM** (`163.8 MiB` vs `1,236.7 MiB`) and **~8.5× lower RAM cost** (`2,685 MiB·s` vs `23,052 MiB·s`) compared to Chrome.
- **Docker Requirements:** Requires the **`--realtime`** flag instead of `--layout` for dynamic Angular/SPA interactions; its CDP HTTP endpoint expects an IPv4 literal in the `Host` header rather than a container hostname (resolved via `dns.lookup()` in [`e2e/tests/engine-fixture.ts`](e2e/tests/engine-fixture.ts)), and `libfontconfig1` is needed for visual font rendering ([`browsers/moli/Dockerfile`](browsers/moli/Dockerfile)).

### 3. Cloudflare Kitesurf (`Rust / Blitz + Stylo + V8`) — Chrome-Grade Rendering, One `<tr>` Blocker
- Filled out **all 15 OpenNG components** in the Public form (including `DateTimePicker` and `FileUpload`), persisted the record to PostgreSQL, logged into the Corporate panel, and filtered the applications table successfully.
- Blocked at Playwright's `expect(getByTestId('row-...')).toBeVisible()` assertion because the Blitz layout engine returns empty box geometry for `display: table-row` (`<tr>`) nodes, causing Playwright to report the row as `hidden`.
- Due to the `workerd` runtime, it consumed **`362.8 MiB` idle**, **`838.6 MiB` Peak RAM**, and **`32,175 MiB·s`** — surprisingly heavier than even `chromium-headless-shell`.

### 4. Obscura v0.2.7 (`Rust + V8`)
- Very lean at **`3.7 MiB` idle / `79.8 MiB` Peak RAM** and **`2,337 MiB·s`**; cleanly handled OpenNG `Select`, `AutoComplete`, and `MultiSelect` components.
- Timed out at the date/time step because the OpenNG `p-datepicker` overlay panel failed to open in the DOM; the container's font set is also missing the `₺` currency glyph.
- **Docker Requirements:** Requires an `OBSCURA_CDP_TOKEN` of at least 32 bytes and `--allow-private-network` to reach the internal Docker network.

### 5. Lightpanda 1.0.6 (`Zig + V8`)
- Achieved the lowest footprint at **`2.9 MiB` idle RAM**, **`59.8 MiB` Peak RAM**, **`243 MB` image size**, and the **fastest page load & validation time across all 10 engines in Test 2 (`852 ms`)**.
- Its minimal CSS layout engine collapses OpenNG Aura's CSS Grid/Flex rules into single-character vertical columns, making the `#sector` (`AutoComplete`) field non-interactable. Very fast for web scraping and lightweight DOM workflows, but not yet ready for complex SPA component suites.
- **Docker Requirements:** `--advertise-host lightpanda --remote-allow-origins * --cdp-max-message-size 10485760`.

### 6. OxiBrowser v0.28.0 (`100% Pure Rust + boa_engine`, No V8)
- Without V8, consumes only **`8.8 MiB` idle / `10.4 MiB` Peak RAM** (built from source in [`browsers/oxibrowser/Dockerfile`](browsers/oxibrowser/Dockerfile)).
- Although the WebSocket connection succeeded, Playwright's initial `connectOverCDP` handshake aborted with **`Protocol error (Browser.setDownloadBehavior): Browser.setDownloadBehavior not implemented`**. Worth watching for direct CDP/WebSocket automation, though Playwright CDP support is still early-stage.

---

## Visual Rendering Comparison

Real test screenshots showing how the alternative engines render the exact same Angular 22 + OpenNG Aura interface:

### Cloudflare Kitesurf — Corporate Review Table
Rendered after filling all 15 OpenNG components, signing into the Corporate panel, and filtering for `APP-2026-9C2CDA` (the `₺` symbol, 5-star rating, and `URGENT`/`Pending` badges match Chrome quality; only `<tr>` visibility geometry is missing):

![Cloudflare Kitesurf Corporate Table Render](docs/screenshots/kitesurf-corporate-table.png)

### Moli v1.1.28 (`--realtime`) — Public Application Form
Complete Stylo + V8 rendering of `DateTimePicker` (`18.12.2026 11:30`), `DatePicker` (`25.06.2027`), `InputNumber` (`₺480.000,00`), `Slider` (`80/100`), `Rating` (`5/5`), `ToggleSwitch`, `RadioButton`, `Textarea`, and `FileUpload` (`sample-document.txt`):

![Moli v1.1.28 Public Application Form](docs/screenshots/moli-public-form.png)

### Obscura v0.2.7 — Public Application Form
`Select`, `AutoComplete`, and `MultiSelect` (`3 items selected`) work cleanly; the budget input lacks the `₺` glyph (`□350.000,00`) and execution halts at date selection because the `p-datepicker` overlay cannot open:

![Obscura v0.2.7 Public Application Form](docs/screenshots/obscura-public-form.png)

### Lightpanda 1.0.6 — Minimal CSS Layout Impact
Due to the minimal CSS engine, the OpenNG Aura Grid/Flex layout collapses and dropdown labels wrap into single-character vertical columns:

![Lightpanda 1.0.6 Public Application Form](docs/screenshots/lightpanda-public-form.png)

---

## Application Under Test & OpenNG Component Coverage

The workflow spans two separate portals: anyone can submit a project/grant application on the **Public Portal**, an authorized reviewer inspects and **Approves** or **Rejects** it on the **Corporate Portal**, and the applicant immediately verifies the decision on the Public Portal via a tracking code.

- **Backend (`.NET 10` + `EF Core 10` + `PostgreSQL 16`):**
  - `PublicApi` (`:5001`): Submit application (`POST /api/applications`), upload file attachment (`POST /api/applications/{id}/attachment`), track status by code, summary metrics.
  - `CorporateApi` (`:5002`): Demo login (`POST /api/auth/login`), filtered application listing, decision submission (`POST /api/review/applications/{id}/decision` — Approve/Reject).
  - Shared `AppDbContext` seeds initial sample records at startup without race conditions using PostgreSQL `pg_advisory_lock`.
- **Frontend (`Angular 22` + `@openng/optimus-ui@2.1.0` + `@openng/icons@1.0.0`):**
  - **Public UI (`:4201`):** `InputText`, `InputMask` (phone), searchable `Select`, city `Select`, `AutoComplete`, `MultiSelect`, `DatePicker` (`showTime` date+time and date-only), `InputNumber` (TRY currency), `Slider`, `Rating`, `ToggleSwitch`, `RadioButton`, `Textarea`, `FileUpload`, `Checkbox`, `Tabs`, `Tag`, `Toast`.
  - **Corporate UI (`:4202`):** `Password`, `InputText`, `Select`, `ToggleSwitch`, `Table`, `Dialog`, `Button`, `Tag`, `Toast`.
- **4 E2E Test Scenarios ([`e2e/tests/application-workflow.spec.ts`](e2e/tests/application-workflow.spec.ts)):**
  1. `.NET 10` PublicApi + CorporateApi health & authentication contracts
  2. Public UI client-side validation & accessibility feedback
  3. Full OpenNG form + file upload → Corporate **Approval** → Public status verification
  4. Public submission → Corporate **Rejection** → Public status verification

---

## Parallel Load & Scalability Benchmark (`w=1, 2, 4, 6` × 12 Heavy Scenarios)

Single-worker (`w=1`) runs prove functional compatibility, but real CI pipelines run tests in parallel. In the parallel load benchmark, each engine was stress-tested across **12 unique full end-to-end lifecycles** (15 OpenNG components + file upload + Corporate login [Reviewer & Admin] + table filtering + Approve/Reject modal + Public tracking verification) using **`w=1`, `w=2`, `w=4`, and `w=6`** worker profiles for a total of **304 heavy E2E runs** (`10 vCPU` / `7.75 GiB RAM` Docker VM ARM64; PostgreSQL reset to 2 seed records before every run).

Full parallel load reports: [Markdown Report](docs/parallel-load-report.md) · [Interactive HTML Report](docs/parallel-load-report.html) · [Raw JSON Data](docs/parallel-load-report.json)

### 6 Full-Workflow Engines — Parallel Scaling Summary

> **Why `PSS` (Proportional Set Size)?** Under parallel workers, summing raw `RSS` double-counts shared `.so` libraries across every browser process, inflating reported memory by 2.5–3.4× (e.g., for `google-chrome w=6`, raw `RSS` is `6,983.7 MiB` while actual physical `PSS` is `2,032.8 MiB`). The table below compares true physical RAM apples-to-apples using **`Linux PSS (/proc/<pid>/smaps_rollup)`** for local engines and **Docker cgroup (`usage - inactive_file`)** for external CDP containers.

| Engine | Passed (`w=1→6`) | `w=1` Duration | Fastest Duration (Speedup) | Throughput (Max) | Peak Physical RAM (`w=4` / `w=6`) | Full Tree Peak (`w=4` / `w=6`) | RAM Cost (`w=1` → `w=4` → `w=6`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Playwright Recommended** (`chromium-headless-shell`) | **48/48** ✅ | 107.33 s | **34.37 s** (`w=4`, **3.12×**) | **20.9 tests/min** | **1,022.9** / 1,404.3 MiB | **1,619.7** / 2,254.6 MiB | `35,183` → **`26,065`** → `37,046 MiB·s` |
| **Full Chromium** (`channel: chromium`) | **48/48** ✅ | 118.27 s | 39.14 s (`w=4`, 3.02×) | 18.4 tests/min | 1,459.6 / 2,122.8 MiB | 2,074.6 / 2,971.0 MiB | `58,177` → `44,556` → `63,780 MiB·s` |
| **Google Chrome Stable** (`channel: chrome`) | **48/48** ✅ | 111.41 s | 39.66 s (`w=4`, 2.81×) | 18.1 tests/min | 1,510.2 / 2,032.8 MiB | 2,094.5 / 2,840.4 MiB | `56,126` → `45,906` → `63,493 MiB·s` |
| **Playwright Firefox** (Gecko) | **48/48** ✅ | 126.16 s | 63.08 s (`w=6`, 2.00×) | 11.4 tests/min | 2,368.7 / 3,362.6 MiB | 2,967.8 / **4,240.2 MiB** | `83,646` → `125,586` → `159,512 MiB·s` |
| **Playwright WebKit** (Safari) | **48/48** ✅ | 158.50 s | 82.87 s (`w=6`, 1.91×) | 8.7 tests/min | 2,609.7 / **3,478.3 MiB** | 3,235.2 / **4,326.6 MiB** | `94,659` → `134,521` → `187,363 MiB·s` |
| **Moli v1.1.28** (`--realtime`, Rust + V8) | 22/48 ⚠️[^moli-par] | 172.90 s | 69.04 s (`w=2`, 10/12) | 8.7 tests/min | 443.8 / **552.4 MiB** | — (CDP container) | `30,120` → `16,153` → `16,513 MiB·s` |

[^moli-par]: **Moli v1.1.28** delivered an impressive `10/12 PASS` at `w=2` with just `302.0 MiB` Peak RAM, but dropped to `6/12` at `w=4` and `1/12` at `w=6`, producing **`Error: Duplicate target`** CDP target collisions under high concurrency.

### 5 Critical CI Takeaways from Parallel Load

1. **Leader Flip Under Parallel Load — `chromium-headless-shell` Is Both Fastest and Cheapest:** While `google-chrome` edged ahead in single-worker runs, under 12-scenario parallel load (`w=4`) **`chromium-headless-shell` (`34.37 s`, `20.9 tests/min`)** beat both `google-chrome` (`39.66 s`) and `chromium-full` (`39.14 s`) by **13–15%**, with **43% lower RAM cost (`26,065` vs `45,906 MiB·s`)** — and even **26% cheaper** total memory-seconds than its own serial `w=1` run.
2. **The Chromium Inflection Point Is `w=4`:** All three Chromium variants (`headless-shell`, `chromium-full`, `google-chrome`) hit peak speed at **`w=4`** (`817–861%` Peak CPU). Pushing to **`w=6`** saturated all 10 vCPUs (`954–963%` Peak CPU) without reducing wall time (`headless-shell` even regressed from `34.37 s` → `36.24 s`), spiked per-test P95 latency from `11.5 s` → `19.6 s`, and increased RAM cost by **+42%**.
3. **Firefox & WebKit Balloon in Parallel (4 GiB CI Runner OOM Risk):** Gecko and WebKit only achieved `1.91–2.00×` speedup at `w=6` (`32–33%` parallel efficiency), yet total process-tree RAM climbed to **4.24–4.33 GiB**, breaching standard 4 GiB CI container limits. Their RAM costs reached **6.1× (Firefox)** and **7.2× (WebKit)** that of `headless-shell w=4`. For cross-browser nightly pipelines, **`w=2`** is the safest threshold.
4. **Experimental External CDP Engines (`w=4` Parallel Session Probe):**
   - **Cloudflare Kitesurf**, **Obscura v0.2.7**, and **Lightpanda 1.0.6** all supported **`isolated-context`** (`Target.createBrowserContext`) isolation under `w=4` without crashing or tab collisions, though they hit the same OpenNG compatibility blockers (`<tr>` visibility, `p-datepicker`, `#sector`) observed in serial runs.
   - `w=4` Peak RAM: **Lightpanda `229.5 MiB`**, **Obscura `314.2 MiB`**, **Cloudflare Kitesurf `1,279.0 MiB`** (higher than `headless-shell w=4` at `1,022.9 MiB`!). **OxiBrowser (`17.6 MiB`)** again stopped at the `Browser.setDownloadBehavior` handshake error.
5. **Parallel CI Worker Sizing Guide:**
   - **2–4 GiB CI Container (PR Gate):** `playwright-recommended` + `workers: 4` (`~1.62 GiB` full-tree peak, `3.12×` speedup)
   - **Cross-Browser Nightly (Firefox / WebKit):** `workers: 2` (`~1.67–1.81 GiB` full-tree peak, half the memory cost of `w=4/6`)

---

## When to Use Which Engine

| Scenario | Recommended Engine & Workers | Why? |
| :--- | :--- | :--- |
| **Daily CI / PR E2E tests (Default)** | `playwright-recommended` (`w=4`) | 100% compatibility, **fastest under parallel load (`34.37 s`)**, highest throughput (`20.9 tests/min`), and **43–86% lower RAM cost**. |
| **Real Chrome parity** | `google-chrome` (`w=2` or `w=4`) | Exact production Chrome parity; `39.66 s` and `2.09 GiB` full-tree peak at `w=4`. |
| **Cross-browser verification** | `playwright-firefox` + `playwright-webkit` (`w=2`) | Above `w=2`, Gecko/WebKit speedup plateaus while RAM balloons past 4 GiB — making `w=2` optimal for nightly runs. |
| **Low-RAM Rust SPA experiments** | `moli-rust` (`w=1` / `w=2`) | Passes 10/12 at `w=2` using only `302 MiB` Peak RAM; `w=4/6` concurrency still suffers from stability and `Duplicate target` issues. |
| **Ultra-light HTML/DOM scraping & parallel smoke tests** | `lightpanda-zig` / `obscura-rust` (`w=4`) | Supports `w=4` isolated contexts at just `229–314 MiB` Peak RAM; not suited for complex OpenNG/CSS Grid UIs. |

---

## Quick Start (Docker Compose)

### Prerequisites
- Docker & Docker Compose v2 (Linux / macOS Apple Silicon or x86_64)

### 1. Start the Application Stack
```bash
docker compose up -d --build
```

| Service | Local URL | Description |
| :--- | :--- | :--- |
| **Public UI** | http://localhost:4201 | Public OpenNG application portal |
| **Corporate UI** | http://localhost:4202 | Corporate review & approval dashboard |
| **Public API** | http://localhost:5001 | `.NET 10` Public Minimal API |
| **Corporate API** | http://localhost:5002 | `.NET 10` Corporate Minimal API |
| **PostgreSQL 16** | `localhost:5439` | Shared database (`portal_user` / `portal_pass` / `e2e_portal`) |

> **Corporate Portal Demo Credentials:** `reviewer@corp.local` / `CorpPass123!`

### 2. Benchmark All 10 Browser Engines
```bash
# Start the 5 external Rust/Zig CDP browser containers
docker compose --profile e2e up -d --build obscura lightpanda kitesurf moli oxibrowser

# Run all 10 engines sequentially and generate live RAM reports
docker compose --profile e2e run --rm --build e2e-runner
```

### 3. Run Specific Engines Only
```bash
docker compose --profile e2e run --rm \
  -e ONLY_ENGINES=playwright-recommended,google-chrome,moli-rust,kitesurf-cloudflare \
  e2e-runner
```

Valid `ONLY_ENGINES` values:
`playwright-recommended`, `chromium-full`, `google-chrome`, `playwright-firefox`, `playwright-webkit`, `moli-rust`, `kitesurf-cloudflare`, `obscura-rust`, `lightpanda-zig`, `oxibrowser-rust`.

### 4. Run the Parallel Load & Scalability Benchmark (`w=1, 2, 4, 6` × 12 Scenarios)
```bash
# Run the 6 full-workflow engines at w=1,2,4,6 × 12 heavy scenarios + 4 experimental CDP engines at w=4 probe
docker compose --profile e2e run --rm --build \
  -e WORKER_PROFILES=1,2,4,6 \
  -e LOAD_SCENARIOS=12 \
  -e INCLUDE_CDP_PROBE=true \
  e2e-runner node run-parallel-benchmark.mjs

# Custom load profile on selected engines (e.g., 24 scenarios, w=1,4)
docker compose --profile e2e run --rm \
  -e ONLY_ENGINES=playwright-recommended,google-chrome \
  -e WORKER_PROFILES=1,4 \
  -e LOAD_SCENARIOS=24 \
  e2e-runner node run-parallel-benchmark.mjs
```

Outputs are written locally to `e2e/reports/`:
- `e2e/reports/comparison-report.{html,md,json}` — 10-engine baseline compatibility & RAM report
- `e2e/reports/parallel-load-report.{html,md,json}` — Parallel load (`w=1,2,4,6`) scaling, `PSS/RSS`, CPU%, and P95 latency report
- `e2e/reports/<engine-id>/html/index.html` and `e2e/reports/parallel/<engine-id>-w<N>/html/index.html` — Per-engine/worker Playwright HTML reports

Archived reports from the latest clean runs are available directly in this repository:
- 10-engine baseline benchmark: [`docs/comparison-report.md`](docs/comparison-report.md) · [`docs/comparison-report.html`](docs/comparison-report.html) · [`docs/comparison-report.json`](docs/comparison-report.json)
- Parallel load benchmark (`304` heavy runs): [`docs/parallel-load-report.md`](docs/parallel-load-report.md) · [`docs/parallel-load-report.html`](docs/parallel-load-report.html) · [`docs/parallel-load-report.json`](docs/parallel-load-report.json)

---

## Project Structure

```text
.
├── backend/
│   ├── Shared/                  # Shared models, DTOs, and PostgreSQL AppDbContext
│   ├── PublicApi/               # .NET 10 public application API
│   └── CorporateApi/            # .NET 10 corporate review & approval API
├── frontend/
│   ├── public-ui/               # Angular 22 + OpenNG (@openng/optimus-ui) Public Portal
│   └── corporate-ui/            # Angular 22 + OpenNG Corporate Admin Dashboard
├── browsers/
│   ├── moli/                    # Moli v1.1.28 (Rust + V8 + Stylo) custom Dockerfile
│   └── oxibrowser/              # OxiBrowser v0.28.0 (Pure Rust + boa_engine) source-build Dockerfile
├── e2e/
│   ├── Dockerfile.playwright    # Playwright 1.65.1 + 5 built-in engines (including ARM64 Chrome)
│   ├── run-benchmarks.mjs       # 10-engine baseline orchestrator + live RSS & Docker Stats RAM sampler
│   ├── run-parallel-benchmark.mjs # Parallel load orchestrator (w=1..N, Linux PSS + RSS + CPU% + DB reset)
│   ├── playwright.config.ts     # Engine, suite, and worker-count Playwright configuration
│   └── tests/
│       ├── engine-fixture.ts    # External CDP connections + parallel isolated tab protection
│       ├── workflow-helpers.ts  # Shared OpenNG form & Corporate approval/rejection helpers
│       ├── application-workflow.spec.ts # 4 core compatibility scenarios
│       └── parallel-load.spec.ts        # 12+ heavy full-lifecycle parallel load suite
├── docs/
│   ├── comparison-report.{md,html,json}    # 10-engine baseline benchmark archive
│   ├── parallel-load-report.{md,html,json} # 10-engine parallel load benchmark archive (w=1,2,4,6)
│   └── screenshots/                        # Per-engine visual rendering screenshots
├── README*.md                   # Multi-language documentation (EN, TR, RU, ZH-CN, JA, DE)
├── docker-compose.yml           # Orchestration for all 11 services
└── LICENSE                      # MIT License
```
