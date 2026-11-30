# E2E Paralel Yük & Ölçeklenebilirlik Kıyaslama Raporu (12 Ağır Uçtan Uca Senaryo)

- **Çalıştırma Zamanı (UTC):** `2026-11-30T14:07:49.524Z`
- **Donanım / Docker VM:** `10 vCPU` · `7.75 GiB RAM` (`arm64`, Playwright `1.65.1`)
- **Yük Profili:** Her koşuda **12 benzersiz tam yaşam döngüsü** (15 OpenNG bileşeni + Dosya Yükleme + Kurumsal Giriş [Reviewer/Admin] + Tablo Filtreleme + Onay/Red Modalı + Public Takip Doğrulaması)
- **Paralellik Profilleri:** `w=1, w=2, w=4, w=6` (Her koşu öncesi veritabanı temizlenip 2 temel tohum kaydına döndürülür)
- **RAM & CPU Ölçümü:** Yerel Playwright motorlarında her `250 ms` gerçek fiziksel bellek (`Linux PSS /proc/<pid>/smaps_rollup` — paralel worker'lar arası ortak paylaşılan kütüphaneler çift sayılmaz; ek olarak `RSS` ve Node+Tarayıcı toplam ağaç `PSS` kaydedilir) + cgroup `cpu.stat` CPU%. Harici CDP konteynerlerinde her `350 ms` Docker Engine API (`usage - inactive_file` + CPU delta).

## 1. Motor × Paralellik Özet Matrisi

| Motor | Workers | Sonuç | Geçen | Duvar Süresi | Hızlanma | Verim | Throughput | Ort. Test (P95) | Peak Fiziksel RAM (PSS/cgroup) | Toplam Ağaç Peak (Node+Tarayıcı) | Peak CPU | RAM Maliyeti (`MiB·sn`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **headless-shell** | `w=1` | ✅ PASS | 12/12 | **107.33 sn** | 1.00× | 100% | 6.7/dk | 8.8s (9.0s) | **395.2 MiB** | 650.1 MiB | 293% | 35.183 MiB·sn |
| **headless-shell** | `w=2` | ✅ PASS | 12/12 | **56.74 sn** | 1.89× | 95% | 12.7/dk | 9.2s (9.6s) | **691.3 MiB** | 1035.1 MiB | 560% | 26.844 MiB·sn |
| **headless-shell** | `w=4` | ✅ PASS | 12/12 | **34.37 sn** | 3.12× | 78% | 20.9/dk | 10.9s (11.5s) | **1022.9 MiB** | 1619.7 MiB | 839% | 26.065 MiB·sn |
| **headless-shell** | `w=6` | ✅ PASS | 12/12 | **36.24 sn** | 2.96× | 49% | 19.9/dk | 16.7s (19.6s) | **1404.3 MiB** | 2254.6 MiB | 954% | 37.046 MiB·sn |
| **chromium-full** | `w=1` | ✅ PASS | 12/12 | **118.27 sn** | 1.00× | 100% | 6.1/dk | 9.7s (12.8s) | **677.3 MiB** | 921.5 MiB | 436% | 58.177 MiB·sn |
| **chromium-full** | `w=2` | ✅ PASS | 12/12 | **60.55 sn** | 1.95× | 98% | 11.9/dk | 9.6s (10.5s) | **840.9 MiB** | 1210.2 MiB | 668% | 42.154 MiB·sn |
| **chromium-full** | `w=4` | ✅ PASS | 12/12 | **39.14 sn** | 3.02× | 76% | 18.4/dk | 12.2s (13.3s) | **1459.6 MiB** | 2074.6 MiB | 817% | 44.556 MiB·sn |
| **chromium-full** | `w=6` | ✅ PASS | 12/12 | **41.34 sn** | 2.86× | 48% | 17.4/dk | 19.0s (20.3s) | **2122.8 MiB** | 2971.0 MiB | 961% | 63.780 MiB·sn |
| **google-chrome** | `w=1` | ✅ PASS | 12/12 | **111.41 sn** | 1.00× | 100% | 6.5/dk | 9.1s (10.2s) | **683.8 MiB** | 924.5 MiB | 384% | 56.126 MiB·sn |
| **google-chrome** | `w=2` | ✅ PASS | 12/12 | **57.32 sn** | 1.94× | 97% | 12.6/dk | 9.2s (9.6s) | **1028.9 MiB** | 1383.5 MiB | 580% | 41.520 MiB·sn |
| **google-chrome** | `w=4` | ✅ PASS | 12/12 | **39.66 sn** | 2.81× | 70% | 18.1/dk | 12.4s (12.8s) | **1510.2 MiB** | 2094.5 MiB | 861% | 45.906 MiB·sn |
| **google-chrome** | `w=6` | ✅ PASS | 12/12 | **39.73 sn** | 2.80× | 47% | 18.1/dk | 18.3s (19.5s) | **2032.8 MiB** | 2840.4 MiB | 963% | 63.493 MiB·sn |
| **firefox** | `w=1` | ✅ PASS | 12/12 | **126.16 sn** | 1.00× | 100% | 5.7/dk | 10.3s (11.4s) | **866.0 MiB** | 1091.5 MiB | 385% | 83.646 MiB·sn |
| **firefox** | `w=2` | ✅ PASS | 12/12 | **76.07 sn** | 1.66× | 83% | 9.5/dk | 12.3s (17.3s) | **1465.7 MiB** | 1809.9 MiB | 645% | 84.026 MiB·sn |
| **firefox** | `w=4` | ✅ PASS | 12/12 | **69.20 sn** | 1.82× | 46% | 10.4/dk | 21.8s (28.8s) | **2368.7 MiB** | 2967.8 MiB | 802% | 125.586 MiB·sn |
| **firefox** | `w=6` | ✅ PASS | 12/12 | **63.08 sn** | 2.00× | 33% | 11.4/dk | 29.3s (31.7s) | **3362.6 MiB** | 4240.2 MiB | 922% | 159.512 MiB·sn |
| **webkit** | `w=1` | ✅ PASS | 12/12 | **158.50 sn** | 1.00× | 100% | 4.5/dk | 13.0s (19.7s) | **908.9 MiB** | 1118.4 MiB | 639% | 94.659 MiB·sn |
| **webkit** | `w=2` | ✅ PASS | 12/12 | **96.67 sn** | 1.64× | 82% | 7.5/dk | 15.9s (16.5s) | **1325.0 MiB** | 1673.1 MiB | 753% | 90.851 MiB·sn |
| **webkit** | `w=4` | ✅ PASS | 12/12 | **84.36 sn** | 1.88× | 47% | 8.5/dk | 27.4s (29.2s) | **2609.7 MiB** | 3235.2 MiB | 881% | 134.521 MiB·sn |
| **webkit** | `w=6` | ✅ PASS | 12/12 | **82.87 sn** | 1.91× | 32% | 8.7/dk | 40.0s (41.7s) | **3478.3 MiB** | 4326.6 MiB | 950% | 187.363 MiB·sn |
| **moli-rust** | `w=1` | ⚠️ PARTIAL | 5/12 | **172.90 sn** | 1.00× | 100% | 1.7/dk | 14.0s (17.8s) | **215.4 MiB** | N/A | 141% | 30.120 MiB·sn |
| **moli-rust** | `w=2` | ⚠️ PARTIAL | 10/12 | **69.04 sn** | 2.50× | 125% | 8.7/dk | 10.9s (17.4s) | **302.0 MiB** | N/A | 289% | 16.840 MiB·sn |
| **moli-rust** | `w=4` | ⚠️ PARTIAL | 6/12 | **47.72 sn** | 3.62× | 91% | 7.5/dk | 13.6s (18.3s) | **443.8 MiB** | N/A | 552% | 16.153 MiB·sn |
| **moli-rust** | `w=6` | ⚠️ PARTIAL | 1/12 | **39.95 sn** | 4.33× | 72% | 1.5/dk | 15.2s (20.2s) | **552.4 MiB** | N/A | 683% | 16.513 MiB·sn |

## 2. Motor Bazlı Ölçeklenme Karşılaştırması (w=1 → Maks. Paralellik)

| Motor | w=1 Süre | En Hızlı Paralel Süre | Maks. Hızlanma | w=1 Peak RAM | Maks. Paralel Peak RAM | RAM Artış Çarpanı | w=1 → Maks. RAM Maliyeti (`MiB·sn`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Playwright Önerilen (chromium-headless-shell)** | 107.33 sn | 34.37 sn (`w=4`) | **3.12×** | 395.2 MiB | 1404.3 MiB (`w=6`) | 3.55× | 35.183 MiB·sn → 37.046 MiB·sn |
| **Tam Chromium (channel: chromium)** | 118.27 sn | 39.14 sn (`w=4`) | **3.02×** | 677.3 MiB | 2122.8 MiB (`w=6`) | 3.13× | 58.177 MiB·sn → 63.780 MiB·sn |
| **Google Chrome Stable (channel: chrome)** | 111.41 sn | 39.66 sn (`w=4`) | **2.81×** | 683.8 MiB | 2032.8 MiB (`w=6`) | 2.97× | 56.126 MiB·sn → 63.493 MiB·sn |
| **Playwright Firefox (Gecko)** | 126.16 sn | 63.08 sn (`w=6`) | **2.00×** | 866.0 MiB | 3362.6 MiB (`w=6`) | 3.88× | 83.646 MiB·sn → 159.512 MiB·sn |
| **Playwright WebKit (Safari Engine)** | 158.50 sn | 82.87 sn (`w=6`) | **1.91×** | 908.9 MiB | 3478.3 MiB (`w=6`) | 3.83× | 94.659 MiB·sn → 187.363 MiB·sn |
| **Moli v1.1.28 (Rust + V8 + Stylo --realtime)** | 172.90 sn | 39.95 sn (`w=6`) | **4.33×** | 215.4 MiB | 552.4 MiB (`w=6`) | 2.56× | 30.120 MiB·sn → 16.513 MiB·sn |

## 3. Deneysel Harici CDP Motorları — Paralel Oturum Dayanıklılık Yoklaması (w=4)

| Motor | Workers | Senaryo | Sonuç | Geçen | Süre | Peak RAM | İzolasyon Modu | İlk Hata Özeti |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Cloudflare Kitesurf (Rust / Blitz + Stylo)** | `w=4` | 4 | ❌ FAIL | 0/4 | 31.08 sn | 1279.0 MiB | `isolated-context` | Error: expect(locator).toBeVisible() failed ⏎  ⏎ Locator:  getByTestId('row-APP-2026-E6B654') ⏎ Expected: visible ⏎ Received: hidden |
| **Obscura v0.2.7 (Rust + V8 Headless)** | `w=4` | 4 | ❌ FAIL | 0/4 | 18.29 sn | 314.2 MiB | `isolated-context` | Error: expect(locator).toBeVisible() failed ⏎  ⏎ Locator: locator('.p-datepicker-hour-picker button').first() ⏎ Expected: visible ⏎ Timeout: 12000ms |
| **Lightpanda 1.0.6 (Zig + V8 Headless)** | `w=4` | 4 | ❌ FAIL | 0/4 | 27.82 sn | 229.5 MiB | `isolated-context` | TimeoutError: locator.click: Timeout 15000ms exceeded. ⏎ Call log: ⏎   - waiting for locator('#sector') ⏎     - locator resolved to <input pc60="" pc61="" value="" data-p="" type=" |
| **OxiBrowser v0.28.0 (%100 Saf Rust, boa_engine)** | `w=4` | 4 | ❌ FAIL | 0/4 | 1.62 sn | 17.6 MiB | `—` | Error: browserType.connectOverCDP: Protocol error (Browser.setDownloadBehavior): Browser.setDownloadBehavior not implemented ⏎ Call log: ⏎   - <ws connecting> ws://oxibrowser:9222/ |

## 4. Koşu Bazlı Detaylar & PSS vs RSS Karşılaştırması

### Playwright Önerilen (chromium-headless-shell) — `w=1` (✅ PASS 12/12)
- **Playwright HTML Raporu:** `e2e/reports/parallel/playwright-recommended-w1/html/index.html`
- **Süre & Hız:** Duvar `107.33 sn` | Hızlanma `1.00×` | Throughput `6.7 test/dk` | Test Gecikmesi Ort `8770 ms`, P50 `8719 ms`, P95 `8984 ms`, Max `8984 ms`
- **RAM & CPU (`linux-proc-pss:browser-subprocesses`):** Fiziksel Ort `327.8 MiB` | Fiziksel Peak `395.2 MiB` | Ham RSS Peak `716.3 MiB` | Ağaç Peak (Node+Tarayıcı) `650.1 MiB` | Maliyet `35.183 MiB·sn` (`2932 MiB·sn/test`) | CPU Ort `109%`, Peak `293%` | Maks. Tarayıcı Süreci: `8`

### Playwright Önerilen (chromium-headless-shell) — `w=2` (✅ PASS 12/12)
- **Playwright HTML Raporu:** `e2e/reports/parallel/playwright-recommended-w2/html/index.html`
- **Süre & Hız:** Duvar `56.74 sn` | Hızlanma `1.89×` | Throughput `12.7 test/dk` | Test Gecikmesi Ort `9202 ms`, P50 `9119 ms`, P95 `9577 ms`, Max `9577 ms`
- **RAM & CPU (`linux-proc-pss:browser-subprocesses`):** Fiziksel Ort `473.1 MiB` | Fiziksel Peak `691.3 MiB` | Ham RSS Peak `1346.9 MiB` | Ağaç Peak (Node+Tarayıcı) `1035.1 MiB` | Maliyet `26.844 MiB·sn` (`2237 MiB·sn/test`) | CPU Ort `226%`, Peak `560%` | Maks. Tarayıcı Süreci: `14`

### Playwright Önerilen (chromium-headless-shell) — `w=4` (✅ PASS 12/12)
- **Playwright HTML Raporu:** `e2e/reports/parallel/playwright-recommended-w4/html/index.html`
- **Süre & Hız:** Duvar `34.37 sn` | Hızlanma `3.12×` | Throughput `20.9 test/dk` | Test Gecikmesi Ort `10874 ms`, P50 `10747 ms`, P95 `11511 ms`, Max `11511 ms`
- **RAM & CPU (`linux-proc-pss:browser-subprocesses`):** Fiziksel Ort `758.3 MiB` | Fiziksel Peak `1022.9 MiB` | Ham RSS Peak `2442.6 MiB` | Ağaç Peak (Node+Tarayıcı) `1619.7 MiB` | Maliyet `26.065 MiB·sn` (`2172 MiB·sn/test`) | CPU Ort `553%`, Peak `839%` | Maks. Tarayıcı Süreci: `26`

### Playwright Önerilen (chromium-headless-shell) — `w=6` (✅ PASS 12/12)
- **Playwright HTML Raporu:** `e2e/reports/parallel/playwright-recommended-w6/html/index.html`
- **Süre & Hız:** Duvar `36.24 sn` | Hızlanma `2.96×` | Throughput `19.9 test/dk` | Test Gecikmesi Ort `16697 ms`, P50 `15432 ms`, P95 `19609 ms`, Max `19609 ms`
- **RAM & CPU (`linux-proc-pss:browser-subprocesses`):** Fiziksel Ort `1022.1 MiB` | Fiziksel Peak `1404.3 MiB` | Ham RSS Peak `3658.5 MiB` | Ağaç Peak (Node+Tarayıcı) `2254.6 MiB` | Maliyet `37.046 MiB·sn` (`3087 MiB·sn/test`) | CPU Ort `763%`, Peak `954%` | Maks. Tarayıcı Süreci: `38`

### Tam Chromium (channel: chromium) — `w=1` (✅ PASS 12/12)
- **Playwright HTML Raporu:** `e2e/reports/parallel/chromium-full-w1/html/index.html`
- **Süre & Hız:** Duvar `118.27 sn` | Hızlanma `1.00×` | Throughput `6.1 test/dk` | Test Gecikmesi Ort `9698 ms`, P50 `9254 ms`, P95 `12834 ms`, Max `12834 ms`
- **RAM & CPU (`linux-proc-pss:browser-subprocesses`):** Fiziksel Ort `491.9 MiB` | Fiziksel Peak `677.3 MiB` | Ham RSS Peak `1277.5 MiB` | Ağaç Peak (Node+Tarayıcı) `921.5 MiB` | Maliyet `58.177 MiB·sn` (`4848 MiB·sn/test`) | CPU Ort `132%`, Peak `436%` | Maks. Tarayıcı Süreci: `13`

### Tam Chromium (channel: chromium) — `w=2` (✅ PASS 12/12)
- **Playwright HTML Raporu:** `e2e/reports/parallel/chromium-full-w2/html/index.html`
- **Süre & Hız:** Duvar `60.55 sn` | Hızlanma `1.95×` | Throughput `11.9 test/dk` | Test Gecikmesi Ort `9560 ms`, P50 `9509 ms`, P95 `10490 ms`, Max `10490 ms`
- **RAM & CPU (`linux-proc-pss:browser-subprocesses`):** Fiziksel Ort `696.2 MiB` | Fiziksel Peak `840.9 MiB` | Ham RSS Peak `2355.0 MiB` | Ağaç Peak (Node+Tarayıcı) `1210.2 MiB` | Maliyet `42.154 MiB·sn` (`3513 MiB·sn/test`) | CPU Ort `286%`, Peak `668%` | Maks. Tarayıcı Süreci: `24`

### Tam Chromium (channel: chromium) — `w=4` (✅ PASS 12/12)
- **Playwright HTML Raporu:** `e2e/reports/parallel/chromium-full-w4/html/index.html`
- **Süre & Hız:** Duvar `39.14 sn` | Hızlanma `3.02×` | Throughput `18.4 test/dk` | Test Gecikmesi Ort `12213 ms`, P50 `12082 ms`, P95 `13303 ms`, Max `13303 ms`
- **RAM & CPU (`linux-proc-pss:browser-subprocesses`):** Fiziksel Ort `1138.3 MiB` | Fiziksel Peak `1459.6 MiB` | Ham RSS Peak `4643.8 MiB` | Ağaç Peak (Node+Tarayıcı) `2074.6 MiB` | Maliyet `44.556 MiB·sn` (`3713 MiB·sn/test`) | CPU Ort `624%`, Peak `817%` | Maks. Tarayıcı Süreci: `46`

### Tam Chromium (channel: chromium) — `w=6` (✅ PASS 12/12)
- **Playwright HTML Raporu:** `e2e/reports/parallel/chromium-full-w6/html/index.html`
- **Süre & Hız:** Duvar `41.34 sn` | Hızlanma `2.86×` | Throughput `17.4 test/dk` | Test Gecikmesi Ort `18971 ms`, P50 `19147 ms`, P95 `20323 ms`, Max `20323 ms`
- **RAM & CPU (`linux-proc-pss:browser-subprocesses`):** Fiziksel Ort `1542.7 MiB` | Fiziksel Peak `2122.8 MiB` | Ham RSS Peak `6887.0 MiB` | Ağaç Peak (Node+Tarayıcı) `2971.0 MiB` | Maliyet `63.780 MiB·sn` (`5315 MiB·sn/test`) | CPU Ort `796%`, Peak `961%` | Maks. Tarayıcı Süreci: `69`

### Google Chrome Stable (channel: chrome) — `w=1` (✅ PASS 12/12)
- **Playwright HTML Raporu:** `e2e/reports/parallel/google-chrome-w1/html/index.html`
- **Süre & Hız:** Duvar `111.41 sn` | Hızlanma `1.00×` | Throughput `6.5 test/dk` | Test Gecikmesi Ort `9129 ms`, P50 `8987 ms`, P95 `10158 ms`, Max `10158 ms`
- **RAM & CPU (`linux-proc-pss:browser-subprocesses`):** Fiziksel Ort `503.8 MiB` | Fiziksel Peak `683.8 MiB` | Ham RSS Peak `1317.4 MiB` | Ağaç Peak (Node+Tarayıcı) `924.5 MiB` | Maliyet `56.126 MiB·sn` (`4677 MiB·sn/test`) | CPU Ort `150%`, Peak `384%` | Maks. Tarayıcı Süreci: `13`

### Google Chrome Stable (channel: chrome) — `w=2` (✅ PASS 12/12)
- **Playwright HTML Raporu:** `e2e/reports/parallel/google-chrome-w2/html/index.html`
- **Süre & Hız:** Duvar `57.32 sn` | Hızlanma `1.94×` | Throughput `12.6 test/dk` | Test Gecikmesi Ort `9199 ms`, P50 `9147 ms`, P95 `9630 ms`, Max `9630 ms`
- **RAM & CPU (`linux-proc-pss:browser-subprocesses`):** Fiziksel Ort `724.3 MiB` | Fiziksel Peak `1028.9 MiB` | Ham RSS Peak `2478.2 MiB` | Ağaç Peak (Node+Tarayıcı) `1383.5 MiB` | Maliyet `41.520 MiB·sn` (`3460 MiB·sn/test`) | CPU Ort `283%`, Peak `580%` | Maks. Tarayıcı Süreci: `24`

### Google Chrome Stable (channel: chrome) — `w=4` (✅ PASS 12/12)
- **Playwright HTML Raporu:** `e2e/reports/parallel/google-chrome-w4/html/index.html`
- **Süre & Hız:** Duvar `39.66 sn` | Hızlanma `2.81×` | Throughput `18.1 test/dk` | Test Gecikmesi Ort `12352 ms`, P50 `12217 ms`, P95 `12849 ms`, Max `12849 ms`
- **RAM & CPU (`linux-proc-pss:browser-subprocesses`):** Fiziksel Ort `1157.5 MiB` | Fiziksel Peak `1510.2 MiB` | Ham RSS Peak `4699.7 MiB` | Ağaç Peak (Node+Tarayıcı) `2094.5 MiB` | Maliyet `45.906 MiB·sn` (`3826 MiB·sn/test`) | CPU Ort `628%`, Peak `861%` | Maks. Tarayıcı Süreci: `46`

### Google Chrome Stable (channel: chrome) — `w=6` (✅ PASS 12/12)
- **Playwright HTML Raporu:** `e2e/reports/parallel/google-chrome-w6/html/index.html`
- **Süre & Hız:** Duvar `39.73 sn` | Hızlanma `2.80×` | Throughput `18.1 test/dk` | Test Gecikmesi Ort `18305 ms`, P50 `18201 ms`, P95 `19483 ms`, Max `19483 ms`
- **RAM & CPU (`linux-proc-pss:browser-subprocesses`):** Fiziksel Ort `1598.1 MiB` | Fiziksel Peak `2032.8 MiB` | Ham RSS Peak `6983.7 MiB` | Ağaç Peak (Node+Tarayıcı) `2840.4 MiB` | Maliyet `63.493 MiB·sn` (`5291 MiB·sn/test`) | CPU Ort `814%`, Peak `963%` | Maks. Tarayıcı Süreci: `69`

### Playwright Firefox (Gecko) — `w=1` (✅ PASS 12/12)
- **Playwright HTML Raporu:** `e2e/reports/parallel/playwright-firefox-w1/html/index.html`
- **Süre & Hız:** Duvar `126.16 sn` | Hızlanma `1.00×` | Throughput `5.7 test/dk` | Test Gecikmesi Ort `10323 ms`, P50 `10081 ms`, P95 `11440 ms`, Max `11440 ms`
- **RAM & CPU (`linux-proc-pss:browser-subprocesses`):** Fiziksel Ort `663.0 MiB` | Fiziksel Peak `866.0 MiB` | Ham RSS Peak `1198.1 MiB` | Ağaç Peak (Node+Tarayıcı) `1091.5 MiB` | Maliyet `83.646 MiB·sn` (`6971 MiB·sn/test`) | CPU Ort `147%`, Peak `385%` | Maks. Tarayıcı Süreci: `8`

### Playwright Firefox (Gecko) — `w=2` (✅ PASS 12/12)
- **Playwright HTML Raporu:** `e2e/reports/parallel/playwright-firefox-w2/html/index.html`
- **Süre & Hız:** Duvar `76.07 sn` | Hızlanma `1.66×` | Throughput `9.5 test/dk` | Test Gecikmesi Ort `12294 ms`, P50 `11525 ms`, P95 `17284 ms`, Max `17284 ms`
- **RAM & CPU (`linux-proc-pss:browser-subprocesses`):** Fiziksel Ort `1104.6 MiB` | Fiziksel Peak `1465.7 MiB` | Ham RSS Peak `2255.7 MiB` | Ağaç Peak (Node+Tarayıcı) `1809.9 MiB` | Maliyet `84.026 MiB·sn` (`7002 MiB·sn/test`) | CPU Ort `324%`, Peak `645%` | Maks. Tarayıcı Süreci: `15`

### Playwright Firefox (Gecko) — `w=4` (✅ PASS 12/12)
- **Playwright HTML Raporu:** `e2e/reports/parallel/playwright-firefox-w4/html/index.html`
- **Süre & Hız:** Duvar `69.20 sn` | Hızlanma `1.82×` | Throughput `10.4 test/dk` | Test Gecikmesi Ort `21807 ms`, P50 `20015 ms`, P95 `28777 ms`, Max `28777 ms`
- **RAM & CPU (`linux-proc-pss:browser-subprocesses`):** Fiziksel Ort `1814.7 MiB` | Fiziksel Peak `2368.7 MiB` | Ham RSS Peak `4073.3 MiB` | Ağaç Peak (Node+Tarayıcı) `2967.8 MiB` | Maliyet `125.586 MiB·sn` (`10466 MiB·sn/test`) | CPU Ort `642%`, Peak `802%` | Maks. Tarayıcı Süreci: `29`

### Playwright Firefox (Gecko) — `w=6` (✅ PASS 12/12)
- **Playwright HTML Raporu:** `e2e/reports/parallel/playwright-firefox-w6/html/index.html`
- **Süre & Hız:** Duvar `63.08 sn` | Hızlanma `2.00×` | Throughput `11.4 test/dk` | Test Gecikmesi Ort `29337 ms`, P50 `29578 ms`, P95 `31697 ms`, Max `31697 ms`
- **RAM & CPU (`linux-proc-pss:browser-subprocesses`):** Fiziksel Ort `2528.8 MiB` | Fiziksel Peak `3362.6 MiB` | Ham RSS Peak `5941.5 MiB` | Ağaç Peak (Node+Tarayıcı) `4240.2 MiB` | Maliyet `159.512 MiB·sn` (`13293 MiB·sn/test`) | CPU Ort `781%`, Peak `922%` | Maks. Tarayıcı Süreci: `43`

### Playwright WebKit (Safari Engine) — `w=1` (✅ PASS 12/12)
- **Playwright HTML Raporu:** `e2e/reports/parallel/playwright-webkit-w1/html/index.html`
- **Süre & Hız:** Duvar `158.50 sn` | Hızlanma `1.00×` | Throughput `4.5 test/dk` | Test Gecikmesi Ort `13007 ms`, P50 `11837 ms`, P95 `19668 ms`, Max `19668 ms`
- **RAM & CPU (`linux-proc-pss:browser-subprocesses`):** Fiziksel Ort `597.2 MiB` | Fiziksel Peak `908.9 MiB` | Ham RSS Peak `1282.1 MiB` | Ağaç Peak (Node+Tarayıcı) `1118.4 MiB` | Maliyet `94.659 MiB·sn` (`7888 MiB·sn/test`) | CPU Ort `341%`, Peak `639%` | Maks. Tarayıcı Süreci: `6`

### Playwright WebKit (Safari Engine) — `w=2` (✅ PASS 12/12)
- **Playwright HTML Raporu:** `e2e/reports/parallel/playwright-webkit-w2/html/index.html`
- **Süre & Hız:** Duvar `96.67 sn` | Hızlanma `1.64×` | Throughput `7.5 test/dk` | Test Gecikmesi Ort `15856 ms`, P50 `15833 ms`, P95 `16546 ms`, Max `16546 ms`
- **RAM & CPU (`linux-proc-pss:browser-subprocesses`):** Fiziksel Ort `939.8 MiB` | Fiziksel Peak `1325.0 MiB` | Ham RSS Peak `2234.1 MiB` | Ağaç Peak (Node+Tarayıcı) `1673.1 MiB` | Maliyet `90.851 MiB·sn` (`7571 MiB·sn/test`) | CPU Ort `589%`, Peak `753%` | Maks. Tarayıcı Süreci: `11`

### Playwright WebKit (Safari Engine) — `w=4` (✅ PASS 12/12)
- **Playwright HTML Raporu:** `e2e/reports/parallel/playwright-webkit-w4/html/index.html`
- **Süre & Hız:** Duvar `84.36 sn` | Hızlanma `1.88×` | Throughput `8.5 test/dk` | Test Gecikmesi Ort `27352 ms`, P50 `27618 ms`, P95 `29226 ms`, Max `29226 ms`
- **RAM & CPU (`linux-proc-pss:browser-subprocesses`):** Fiziksel Ort `1594.7 MiB` | Fiziksel Peak `2609.7 MiB` | Ham RSS Peak `4267.1 MiB` | Ağaç Peak (Node+Tarayıcı) `3235.2 MiB` | Maliyet `134.521 MiB·sn` (`11210 MiB·sn/test`) | CPU Ort `707%`, Peak `881%` | Maks. Tarayıcı Süreci: `21`

### Playwright WebKit (Safari Engine) — `w=6` (✅ PASS 12/12)
- **Playwright HTML Raporu:** `e2e/reports/parallel/playwright-webkit-w6/html/index.html`
- **Süre & Hız:** Duvar `82.87 sn` | Hızlanma `1.91×` | Throughput `8.7 test/dk` | Test Gecikmesi Ort `39977 ms`, P50 `40353 ms`, P95 `41684 ms`, Max `41684 ms`
- **RAM & CPU (`linux-proc-pss:browser-subprocesses`):** Fiziksel Ort `2260.9 MiB` | Fiziksel Peak `3478.3 MiB` | Ham RSS Peak `6377.2 MiB` | Ağaç Peak (Node+Tarayıcı) `4326.6 MiB` | Maliyet `187.363 MiB·sn` (`15614 MiB·sn/test`) | CPU Ort `768%`, Peak `950%` | Maks. Tarayıcı Süreci: `31`

### Moli v1.1.28 (Rust + V8 + Stylo --realtime) — `w=1` (⚠️ PARTIAL 5/12)
- **Playwright HTML Raporu:** `e2e/reports/parallel/moli-rust-w1/html/index.html`
- **Süre & Hız:** Duvar `172.90 sn` | Hızlanma `1.00×` | Throughput `1.7 test/dk` | Test Gecikmesi Ort `14019 ms`, P50 `17333 ms`, P95 `17788 ms`, Max `17788 ms`
- **RAM & CPU (`docker-stats:e2e-moli`):** Fiziksel Ort `174.2 MiB` | Fiziksel Peak `215.4 MiB` | Ham RSS Peak `215.4 MiB` | Ağaç Peak (Node+Tarayıcı) `N/A` | Maliyet `30.120 MiB·sn` (`6024 MiB·sn/test`) | CPU Ort `43%`, Peak `141%`

| Başarısız Senaryo | Durum | Süre (ms) | Hata Özeti |
| :--- | :---: | :---: | :--- |
| [Load 02/12] L02: Dijital Altyapı / Ankara / Red - Bütçe Limiti (Admin) | ❌ failed | 17372 | Error: expect(locator).toBeVisible() failed ⏎  ⏎ Locator: getByTestId('submission-success-card') ⏎ Expected: visible ⏎ Timeout: 12000ms |
| [Load 03/12] L03: Yeşil Dönüşüm / İzmir / Upload + Onay (Admin) | ❌ failed | 17456 | Error: expect(locator).toBeVisible() failed ⏎  ⏎ Locator: getByTestId('submission-success-card') ⏎ Expected: visible ⏎ Timeout: 12000ms |
| [Load 07/12] L07: Yapay Zeka & Otomasyon / İstanbul / Upload + Onay (Admin) | ❌ failed | 17658 | Error: expect(locator).toBeVisible() failed ⏎  ⏎ Locator: getByTestId('submission-success-card') ⏎ Expected: visible ⏎ Timeout: 12000ms |
| [Load 08/12] L08: Yeşil Dönüşüm / Ankara / Red - Bütçe Limiti (Reviewer) | ❌ failed | 17333 | Error: expect(locator).toBeVisible() failed ⏎  ⏎ Locator: getByTestId('submission-success-card') ⏎ Expected: visible ⏎ Timeout: 12000ms |

### Moli v1.1.28 (Rust + V8 + Stylo --realtime) — `w=2` (⚠️ PARTIAL 10/12)
- **Playwright HTML Raporu:** `e2e/reports/parallel/moli-rust-w2/html/index.html`
- **Süre & Hız:** Duvar `69.04 sn` | Hızlanma `2.50×` | Throughput `8.7 test/dk` | Test Gecikmesi Ort `10921 ms`, P50 `9846 ms`, P95 `17445 ms`, Max `17445 ms`
- **RAM & CPU (`docker-stats:e2e-moli`):** Fiziksel Ort `243.9 MiB` | Fiziksel Peak `302.0 MiB` | Ham RSS Peak `302.0 MiB` | Ağaç Peak (Node+Tarayıcı) `N/A` | Maliyet `16.840 MiB·sn` (`1684 MiB·sn/test`) | CPU Ort `123%`, Peak `289%`

| Başarısız Senaryo | Durum | Süre (ms) | Hata Özeti |
| :--- | :---: | :---: | :--- |
| [Load 06/12] L06: Teknoloji Ar-Ge / Kocaeli / Red - Kapsam Dışı (Admin) | ❌ failed | 17445 | Error: expect(locator).toBeVisible() failed ⏎  ⏎ Locator: getByTestId('submission-success-card') ⏎ Expected: visible ⏎ Timeout: 12000ms |
| [Load 10/12] L10: Kurumsal İşbirliği / Bursa / Red - Eksik Doküman (Admin) | ❌ failed | 17274 | Error: expect(locator).toBeVisible() failed ⏎  ⏎ Locator: getByTestId('submission-success-card') ⏎ Expected: visible ⏎ Timeout: 12000ms |

### Moli v1.1.28 (Rust + V8 + Stylo --realtime) — `w=4` (⚠️ PARTIAL 6/12)
- **Playwright HTML Raporu:** `e2e/reports/parallel/moli-rust-w4/html/index.html`
- **Süre & Hız:** Duvar `47.72 sn` | Hızlanma `3.62×` | Throughput `7.5 test/dk` | Test Gecikmesi Ort `13575 ms`, P50 `9746 ms`, P95 `18325 ms`, Max `18325 ms`
- **RAM & CPU (`docker-stats:e2e-moli`):** Fiziksel Ort `338.5 MiB` | Fiziksel Peak `443.8 MiB` | Ham RSS Peak `443.8 MiB` | Ağaç Peak (Node+Tarayıcı) `N/A` | Maliyet `16.153 MiB·sn` (`2692 MiB·sn/test`) | CPU Ort `159%`, Peak `552%`

| Başarısız Senaryo | Durum | Süre (ms) | Hata Özeti |
| :--- | :---: | :---: | :--- |
| [Load 02/12] L02: Dijital Altyapı / Ankara / Red - Bütçe Limiti (Admin) | ❌ failed | 17708 | Error: expect(locator).toBeVisible() failed ⏎  ⏎ Locator: getByTestId('submission-success-card') ⏎ Expected: visible ⏎ Timeout: 12000ms |
| [Load 03/12] L03: Yeşil Dönüşüm / İzmir / Upload + Onay (Admin) | ❌ failed | 18321 | Error: expect(locator).toBeVisible() failed ⏎  ⏎ Locator: getByTestId('submission-success-card') ⏎ Expected: visible ⏎ Timeout: 12000ms |
| [Load 04/12] L04: Yapay Zeka & Otomasyon / Bursa / Red - Eksik Doküman (Reviewer) | ❌ failed | 18325 | Error: expect(locator).toBeVisible() failed ⏎  ⏎ Locator: getByTestId('submission-success-card') ⏎ Expected: visible ⏎ Timeout: 12000ms |
| [Load 07/12] L07: Yapay Zeka & Otomasyon / İstanbul / Upload + Onay (Admin) | ❌ failed | 17932 | Error: expect(locator).toBeVisible() failed ⏎  ⏎ Locator: getByTestId('submission-success-card') ⏎ Expected: visible ⏎ Timeout: 12000ms |

### Moli v1.1.28 (Rust + V8 + Stylo --realtime) — `w=6` (⚠️ PARTIAL 1/12)
- **Playwright HTML Raporu:** `e2e/reports/parallel/moli-rust-w6/html/index.html`
- **Süre & Hız:** Duvar `39.95 sn` | Hızlanma `4.33×` | Throughput `1.5 test/dk` | Test Gecikmesi Ort `15247 ms`, P50 `18062 ms`, P95 `20241 ms`, Max `20241 ms`
- **RAM & CPU (`docker-stats:e2e-moli`):** Fiziksel Ort `413.4 MiB` | Fiziksel Peak `552.4 MiB` | Ham RSS Peak `552.4 MiB` | Ağaç Peak (Node+Tarayıcı) `N/A` | Maliyet `16.513 MiB·sn` (`16513 MiB·sn/test`) | CPU Ort `198%`, Peak `683%`

| Başarısız Senaryo | Durum | Süre (ms) | Hata Özeti |
| :--- | :---: | :---: | :--- |
| [Load 01/12] L01: Teknoloji Ar-Ge / İstanbul / Upload + Onay (Reviewer) | ❌ failed | 19936 | Error: expect(locator).toBeVisible() failed ⏎  ⏎ Locator: getByTestId('submission-success-card') ⏎ Expected: visible ⏎ Timeout: 12000ms |
| [Load 02/12] L02: Dijital Altyapı / Ankara / Red - Bütçe Limiti (Admin) | ❌ failed | 19546 | Error: expect(locator).toBeVisible() failed ⏎  ⏎ Locator: getByTestId('submission-success-card') ⏎ Expected: visible ⏎ Timeout: 12000ms |
| [Load 03/12] L03: Yeşil Dönüşüm / İzmir / Upload + Onay (Admin) | ❌ failed | 7 | Error: Duplicate target 231CC54208A6B6EE6862FB70965B7423 |
| [Load 04/12] L04: Yapay Zeka & Otomasyon / Bursa / Red - Eksik Doküman (Reviewer) | ❌ failed | 19779 | Error: expect(locator).toBeVisible() failed ⏎  ⏎ Locator: getByTestId('submission-success-card') ⏎ Expected: visible ⏎ Timeout: 12000ms |
