# E2E Tarayıcı Motoru Kıyaslama Raporu — 10 Motor (.NET 10 + Angular 22 OpenNG)

- **Çalıştırma Zamanı (UTC):** `2026-11-28T22:20:09.977Z`
- **Mimari:** 2x .NET 10 API (`PublicApi`, `CorporateApi`) + PostgreSQL 16 + 2x Angular 22 & OpenNG (`@openng/optimus-ui`)
- **RAM Ölçüm Yöntemi:** Yerel Playwright motorlarında her `250 ms` tarayıcı alt süreçlerinin gerçek `RSS` toplamı; harici CDP konteynerlerinde her `350 ms` Docker Engine API (`usage - inactive_file`) örneklemesi. **RAM Maliyeti** = `Ort. RAM (MiB) × Toplam Süre (sn)` (`MiB·sn`).
- **Obscura CDP Probe:** `{"Browser":"Chrome/145.0.0.0","Protocol-Version":"1.3","User-Agent":"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36","V8-Version":"14.5.0.0","WebKit-Version":"537.36","webSocketDebuggerUrl":"ws://obscura:9222/devtools/browser"}`
- **Lightpanda CDP Probe:** `{"Browser":"Lightpanda/1.0","Protocol-Version":"1.3","User-Agent":"Lightpanda/1.0","Lightpanda-Version":"1.0.6","webSocketDebuggerUrl":"ws://lightpanda:9222/"}`
- **Kitesurf CDP Probe:** `{"Browser":"Kitesurf/0.0.1","Protocol-Version":"1.3","User-Agent":"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36","V8-Version":"12.0.0","WebKit-Version":"537.36","webSocketDebuggerUrl":"ws://kitesurf:8787/devtools/browser"}`
- **Moli CDP Probe:** `{"Browser":"Chrome/156.0.8078.74","Moli-Version":"1.1.28","Protocol-Version":"1.3","User-Agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.8078.74 Safari/537.36","V8-Version":"15.2.124.1-rusty","WebKit-Version":"537.36 (@95948200df1bfa269c2f60a7c570bef1b8b247ab)","File-Path-Style":"posix","webSocketDebuggerUrl":"ws://0.0.0.0:9222/devtools/browser/8b0a5607-142c-41e1-a39f-78a9f20f51d8"}`
- **OxiBrowser CDP Probe:** `{"browser":"OxiBrowser/0.28.0","protocolVersion":"1.3","userAgent":"OxiBrowser/0.28.0","v8Version":"OxiBrowser/0.28.0","webkitVersion":"OxiBrowser/0.28.0","webSocketDebuggerUrl":"ws://0.0.0.0:9222/ws"}`

## Özet Kıyaslama Tablosu

| Motor | Kategori | Sonuç | Geçen | Süre | Peak RAM | Ort. RAM | RAM Maliyeti (MiB·sn) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Playwright Önerilen (chromium-headless-shell)** | Playwright Built-in (Recommended CI) | ✅ PASS | 4/4 | 27967 ms | 709.7 MiB | 531.6 MiB | 14.867 MiB·sn |
| **Tam Chromium (channel: chromium / New Headless)** | Playwright Bundled Full Engine | ✅ PASS | 4/4 | 24655 ms | 1203.0 MiB | 1020.9 MiB | 25.170 MiB·sn |
| **Google Chrome Stable (channel: chrome)** | Official Branded Chrome (ARM64) | ✅ PASS | 4/4 | 21114 ms | 1236.7 MiB | 1091.8 MiB | 23.052 MiB·sn |
| **Playwright Firefox (Gecko)** | Non-Chromium Full Engine (Playwright) | ✅ PASS | 4/4 | 25359 ms | 1212.2 MiB | 948.4 MiB | 24.050 MiB·sn |
| **Playwright WebKit (Safari Engine)** | Non-Chromium Full Engine (Playwright) | ✅ PASS | 4/4 | 33427 ms | 1234.1 MiB | 779.3 MiB | 26.050 MiB·sn |
| **Moli v1.1.28 (Rust + V8 + Stylo --realtime)** | Rust + V8 Alternative (CDP) | ⚠️ PARTIAL | 3/4 | 32663 ms | 163.8 MiB | 82.2 MiB | 2.685 MiB·sn |
| **Cloudflare Kitesurf (Rust / Blitz + Stylo)** | Cloudflare Rust/WASM Alternative (CDP) | ⚠️ PARTIAL | 2/4 | 47025 ms | 838.6 MiB | 684.2 MiB | 32.175 MiB·sn |
| **Obscura v0.2.7 (Rust + V8 Headless)** | Rust + V8 Alternative (Reddit) | ⚠️ PARTIAL | 2/4 | 34013 ms | 79.8 MiB | 68.7 MiB | 2.337 MiB·sn |
| **Lightpanda 1.0.6 (Zig + V8 Headless)** | Zig + V8 Alternative (Reddit / HN) | ⚠️ PARTIAL | 2/4 | 54978 ms | 59.8 MiB | 49.2 MiB | 2.705 MiB·sn |
| **OxiBrowser v0.28.0 (%100 Saf Rust, boa_engine)** | Pure Rust Alternative (No V8, CDP) | ⚠️ PARTIAL | 1/4 | 2013 ms | 10.4 MiB | 9.6 MiB | 19 MiB·sn |

## Test Bazlı Detaylar

### Playwright Önerilen (chromium-headless-shell) (`playwright-recommended`)
- **Playwright HTML Raporu:** `e2e/reports/playwright-recommended/html/index.html`
- **Exit Code:** `0` | **Süre:** `27967 ms` | **User-Agent:** `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36`
- **RAM Profili (`linux-proc-rss:browser-subprocesses`):** Boşta `0.0 MiB` | Ortalama `531.6 MiB` | Zirve `709.7 MiB` | Maliyet `14.867 MiB·sn` (110 örnek) | Toplam Süreç Ağacı Zirvesi (Node + Tarayıcı): `1026.2 MiB`

| Test Senaryosu | Durum | Süre (ms) | Hata / Not |
| :--- | :---: | :---: | :--- |
| 1. API Health & Auth Contracts (.NET 10 PublicApi + CorporateApi) | ✅ passed | 195 | — |
| 2. Public UI Validation & Accessibility Feedback (OpenNG) | ✅ passed | 2025 | — |
| 3. Full OpenNG Form + Upload -> Corporate Approve -> Public Status Verified | ✅ passed | 10559 | — |
| 4. Public Application -> Corporate Reject -> Public Status Verified | ✅ passed | 10391 | — |

### Tam Chromium (channel: chromium / New Headless) (`chromium-full`)
- **Playwright HTML Raporu:** `e2e/reports/chromium-full/html/index.html`
- **Exit Code:** `0` | **Süre:** `24655 ms` | **User-Agent:** `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.0.0 Safari/537.36`
- **RAM Profili (`linux-proc-rss:browser-subprocesses`):** Boşta `0.0 MiB` | Ortalama `1020.9 MiB` | Zirve `1203.0 MiB` | Maliyet `25.170 MiB·sn` (97 örnek) | Toplam Süreç Ağacı Zirvesi (Node + Tarayıcı): `1510.8 MiB`

| Test Senaryosu | Durum | Süre (ms) | Hata / Not |
| :--- | :---: | :---: | :--- |
| 1. API Health & Auth Contracts (.NET 10 PublicApi + CorporateApi) | ✅ passed | 95 | — |
| 2. Public UI Validation & Accessibility Feedback (OpenNG) | ✅ passed | 1729 | — |
| 3. Full OpenNG Form + Upload -> Corporate Approve -> Public Status Verified | ✅ passed | 10758 | — |
| 4. Public Application -> Corporate Reject -> Public Status Verified | ✅ passed | 9174 | — |

### Google Chrome Stable (channel: chrome) (`google-chrome`)
- **Playwright HTML Raporu:** `e2e/reports/google-chrome/html/index.html`
- **Exit Code:** `0` | **Süre:** `21114 ms` | **User-Agent:** `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36`
- **RAM Profili (`linux-proc-rss:browser-subprocesses`):** Boşta `0.0 MiB` | Ortalama `1091.8 MiB` | Zirve `1236.7 MiB` | Maliyet `23.052 MiB·sn` (83 örnek) | Toplam Süreç Ağacı Zirvesi (Node + Tarayıcı): `1530.2 MiB`

| Test Senaryosu | Durum | Süre (ms) | Hata / Not |
| :--- | :---: | :---: | :--- |
| 1. API Health & Auth Contracts (.NET 10 PublicApi + CorporateApi) | ✅ passed | 56 | — |
| 2. Public UI Validation & Accessibility Feedback (OpenNG) | ✅ passed | 1141 | — |
| 3. Full OpenNG Form + Upload -> Corporate Approve -> Public Status Verified | ✅ passed | 9069 | — |
| 4. Public Application -> Corporate Reject -> Public Status Verified | ✅ passed | 9267 | — |

### Playwright Firefox (Gecko) (`playwright-firefox`)
- **Playwright HTML Raporu:** `e2e/reports/playwright-firefox/html/index.html`
- **Exit Code:** `0` | **Süre:** `25359 ms` | **User-Agent:** `Mozilla/5.0 (X11; Linux x86_64; rv:159.0) Gecko/20100101 Firefox/159.0`
- **RAM Profili (`linux-proc-rss:browser-subprocesses`):** Boşta `0.0 MiB` | Ortalama `948.4 MiB` | Zirve `1212.2 MiB` | Maliyet `24.050 MiB·sn` (100 örnek) | Toplam Süreç Ağacı Zirvesi (Node + Tarayıcı): `1522.3 MiB`

| Test Senaryosu | Durum | Süre (ms) | Hata / Not |
| :--- | :---: | :---: | :--- |
| 1. API Health & Auth Contracts (.NET 10 PublicApi + CorporateApi) | ✅ passed | 60 | — |
| 2. Public UI Validation & Accessibility Feedback (OpenNG) | ✅ passed | 1885 | — |
| 3. Full OpenNG Form + Upload -> Corporate Approve -> Public Status Verified | ✅ passed | 10887 | — |
| 4. Public Application -> Corporate Reject -> Public Status Verified | ✅ passed | 10515 | — |

### Playwright WebKit (Safari Engine) (`playwright-webkit`)
- **Playwright HTML Raporu:** `e2e/reports/playwright-webkit/html/index.html`
- **Exit Code:** `0` | **Süre:** `33427 ms` | **User-Agent:** `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15`
- **RAM Profili (`linux-proc-rss:browser-subprocesses`):** Boşta `0.0 MiB` | Ortalama `779.3 MiB` | Zirve `1234.1 MiB` | Maliyet `26.050 MiB·sn` (132 örnek) | Toplam Süreç Ağacı Zirvesi (Node + Tarayıcı): `1492.1 MiB`

| Test Senaryosu | Durum | Süre (ms) | Hata / Not |
| :--- | :---: | :---: | :--- |
| 1. API Health & Auth Contracts (.NET 10 PublicApi + CorporateApi) | ✅ passed | 56 | — |
| 2. Public UI Validation & Accessibility Feedback (OpenNG) | ✅ passed | 3642 | — |
| 3. Full OpenNG Form + Upload -> Corporate Approve -> Public Status Verified | ✅ passed | 15378 | — |
| 4. Public Application -> Corporate Reject -> Public Status Verified | ✅ passed | 12648 | — |

### Moli v1.1.28 (Rust + V8 + Stylo --realtime) (`moli-rust`)
- **Playwright HTML Raporu:** `e2e/reports/moli-rust/html/index.html`
- **Exit Code:** `1` | **Süre:** `32663 ms` | **User-Agent:** `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.8078.74 Safari/537.36`
- **RAM Profili (`docker-stats:e2e-moli`):** Boşta `12.3 MiB` | Ortalama `82.2 MiB` | Zirve `163.8 MiB` | Maliyet `2.685 MiB·sn` (93 örnek)

| Test Senaryosu | Durum | Süre (ms) | Hata / Not |
| :--- | :---: | :---: | :--- |
| 1. API Health & Auth Contracts (.NET 10 PublicApi + CorporateApi) | ✅ passed | 42 | — |
| 2. Public UI Validation & Accessibility Feedback (OpenNG) | ✅ passed | 1189 | — |
| 3. Full OpenNG Form + Upload -> Corporate Approve -> Public Status Verified | ❌ failed | 17698 | Error: expect(locator).toBeVisible() failed ⏎  ⏎ Locator: getByTestId('submission-success-card') ⏎ Expected: visible ⏎ Timeout: 12000ms ⏎ Error: element(s) not found |
| 4. Public Application -> Corporate Reject -> Public Status Verified | ✅ passed | 11656 | — |

### Cloudflare Kitesurf (Rust / Blitz + Stylo) (`kitesurf-cloudflare`)
- **Playwright HTML Raporu:** `e2e/reports/kitesurf-cloudflare/html/index.html`
- **Exit Code:** `1` | **Süre:** `47025 ms` | **User-Agent:** `Kitesurf/0.0.1`
- **RAM Profili (`docker-stats:e2e-kitesurf`):** Boşta `362.8 MiB` | Ortalama `684.2 MiB` | Zirve `838.6 MiB` | Maliyet `32.175 MiB·sn` (134 örnek)

| Test Senaryosu | Durum | Süre (ms) | Hata / Not |
| :--- | :---: | :---: | :--- |
| 1. API Health & Auth Contracts (.NET 10 PublicApi + CorporateApi) | ✅ passed | 42 | — |
| 2. Public UI Validation & Accessibility Feedback (OpenNG) | ✅ passed | 1544 | — |
| 3. Full OpenNG Form + Upload -> Corporate Approve -> Public Status Verified | ❌ failed | 21786 | Error: expect(locator).toBeVisible() failed ⏎  ⏎ Locator:  getByTestId('row-APP-2026-9C2CDA') ⏎ Expected: visible ⏎ Received: hidden ⏎ Timeout:  12000ms |
| 4. Public Application -> Corporate Reject -> Public Status Verified | ❌ failed | 21790 | Error: expect(locator).toBeVisible() failed ⏎  ⏎ Locator:  getByTestId('row-APP-2026-DD6050') ⏎ Expected: visible ⏎ Received: hidden ⏎ Timeout:  12000ms |

### Obscura v0.2.7 (Rust + V8 Headless) (`obscura-rust`)
- **Playwright HTML Raporu:** `e2e/reports/obscura-rust/html/index.html`
- **Exit Code:** `1` | **Süre:** `34013 ms` | **User-Agent:** `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36`
- **RAM Profili (`docker-stats:e2e-obscura`):** Boşta `3.7 MiB` | Ortalama `68.7 MiB` | Zirve `79.8 MiB` | Maliyet `2.337 MiB·sn` (97 örnek)

| Test Senaryosu | Durum | Süre (ms) | Hata / Not |
| :--- | :---: | :---: | :--- |
| 1. API Health & Auth Contracts (.NET 10 PublicApi + CorporateApi) | ✅ passed | 39 | — |
| 2. Public UI Validation & Accessibility Feedback (OpenNG) | ✅ passed | 1064 | — |
| 3. Full OpenNG Form + Upload -> Corporate Approve -> Public Status Verified | ❌ failed | 15648 | Error: expect(locator).toBeVisible() failed ⏎  ⏎ Locator: locator('.p-datepicker-hour-picker button').first() ⏎ Expected: visible ⏎ Timeout: 12000ms ⏎ Error: element(s) not found |
| 4. Public Application -> Corporate Reject -> Public Status Verified | ❌ failed | 15634 | Error: expect(locator).toBeVisible() failed ⏎  ⏎ Locator: locator('.p-datepicker-hour-picker button').first() ⏎ Expected: visible ⏎ Timeout: 12000ms ⏎ Error: element(s) not found |

### Lightpanda 1.0.6 (Zig + V8 Headless) (`lightpanda-zig`)
- **Playwright HTML Raporu:** `e2e/reports/lightpanda-zig/html/index.html`
- **Exit Code:** `1` | **Süre:** `54978 ms` | **User-Agent:** `Lightpanda/1.0`
- **RAM Profili (`docker-stats:e2e-lightpanda`):** Boşta `2.9 MiB` | Ortalama `49.2 MiB` | Zirve `59.8 MiB` | Maliyet `2.705 MiB·sn` (156 örnek)

| Test Senaryosu | Durum | Süre (ms) | Hata / Not |
| :--- | :---: | :---: | :--- |
| 1. API Health & Auth Contracts (.NET 10 PublicApi + CorporateApi) | ✅ passed | 51 | — |
| 2. Public UI Validation & Accessibility Feedback (OpenNG) | ✅ passed | 852 | — |
| 3. Full OpenNG Form + Upload -> Corporate Approve -> Public Status Verified | ❌ failed | 21179 | TimeoutError: locator.click: Timeout 15000ms exceeded. ⏎ Call log: ⏎   - waiting for locator('#sector') ⏎     - locator resolved to <input pc60="" pc61="" value="" data-p="" type="text" id="sector" pinputtext="" name="sector" role="combobox" autofocus="true" a |
| 4. Public Application -> Corporate Reject -> Public Status Verified | ❌ failed | 21189 | TimeoutError: locator.click: Timeout 15000ms exceeded. ⏎ Call log: ⏎   - waiting for locator('#sector') ⏎     - locator resolved to <input pc60="" pc61="" value="" data-p="" type="text" id="sector" pinputtext="" name="sector" role="combobox" autofocus="true" a |

### OxiBrowser v0.28.0 (%100 Saf Rust, boa_engine) (`oxibrowser-rust`)
- **Playwright HTML Raporu:** `e2e/reports/oxibrowser-rust/html/index.html`
- **Exit Code:** `1` | **Süre:** `2013 ms` | **User-Agent:** `OxiBrowser/0.28.0`
- **RAM Profili (`docker-stats:e2e-oxibrowser`):** Boşta `8.8 MiB` | Ortalama `9.6 MiB` | Zirve `10.4 MiB` | Maliyet `19 MiB·sn` (6 örnek)

| Test Senaryosu | Durum | Süre (ms) | Hata / Not |
| :--- | :---: | :---: | :--- |
| 1. API Health & Auth Contracts (.NET 10 PublicApi + CorporateApi) | ✅ passed | 44 | — |
| 2. Public UI Validation & Accessibility Feedback (OpenNG) | ❌ failed | 1 | Error: browserType.connectOverCDP: Protocol error (Browser.setDownloadBehavior): Browser.setDownloadBehavior not implemented ⏎ Call log: ⏎   - <ws connecting> ws://oxibrowser:9222/ws ⏎   - <ws connected> ws://oxibrowser:9222/ws ⏎   - <ws disconnecting> ws://ox |
| 3. Full OpenNG Form + Upload -> Corporate Approve -> Public Status Verified | ❌ failed | 2 | Error: browserType.connectOverCDP: Protocol error (Browser.setDownloadBehavior): Browser.setDownloadBehavior not implemented ⏎ Call log: ⏎   - <ws connecting> ws://oxibrowser:9222/ws ⏎   - <ws connected> ws://oxibrowser:9222/ws ⏎   - <ws disconnecting> ws://ox |
| 4. Public Application -> Corporate Reject -> Public Status Verified | ❌ failed | 2 | Error: browserType.connectOverCDP: Protocol error (Browser.setDownloadBehavior): Browser.setDownloadBehavior not implemented ⏎ Call log: ⏎   - <ws connecting> ws://oxibrowser:9222/ws ⏎   - <ws connected> ws://oxibrowser:9222/ws ⏎   - <ws disconnecting> ws://ox |
