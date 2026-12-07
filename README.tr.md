# E2E Tarayıcı Motoru Kıyaslaması — 10 Motor + Canlı RAM Maliyeti

[![.NET 10](https://img.shields.io/badge/.NET-10.0-512BD4?logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/)
[![Angular 22](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)](https://angular.dev/)
[![OpenNG](https://img.shields.io/badge/UI-OpenNG%20Optimus%202.1-10B981)](https://www.npmjs.com/package/@openng/optimus-ui)
[![Playwright](https://img.shields.io/badge/Playwright-1.65.1-2EAD33?logo=playwright&logoColor=white)](https://playwright.dev/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

🌐 [English](README.md) | **Türkçe** | [Русский](README.ru.md) | [简体中文](README.zh-CN.md) | [日本語](README.ja.md) | [Deutsch](README.de.md)

Gerçekçi bir **2× .NET 10 API + PostgreSQL 16 + 2× Angular 22 (`@openng/optimus-ui`)** kurumsal başvuru & onay iş akışı üzerinde **10 farklı tarayıcı motorunun** (5 Playwright dahili motoru + 5 yeni nesil Rust/Zig CDP motoru) **E2E uyumluluk, yürütme süresi, görsel render kalitesi ve canlı RAM maliyeti (`MiB·sn`)** kıyaslaması.

> **Neden bu çalışma?**  
> Playwright'ın CI ortamları için varsayılan olarak önerdiği `chromium-headless-shell` motorunun Tam Chromium, Google Chrome, Firefox ve WebKit karşısındaki gerçek hız/RAM farkını ölçmek; aynı zamanda Reddit/HN ve Rust ekosisteminde öne çıkan **Moli**, **Cloudflare Kitesurf**, **Obscura**, **Lightpanda** ve saf Rust **OxiBrowser** motorlarını zengin bileşenli (DateTimePicker, MultiSelect, AutoComplete, FileUpload, DataTable, Dialog) bir Angular/OpenNG uygulamasında yan yana sınamak.

---

## Mimari

```mermaid
flowchart LR
    subgraph App["Uygulama Stack'i (Docker)"]
        PUI["Public UI<br/>Angular 22 + OpenNG<br/>:4201"] --> PAPI["Public API<br/>.NET 10 Minimal API<br/>:5001"]
        CUI["Corporate UI<br/>Angular 22 + OpenNG<br/>:4202"] --> CAPI["Corporate API<br/>.NET 10 Minimal API<br/>:5002"]
        PAPI --> DB[("PostgreSQL 16<br/>:5439")]
        CAPI --> DB
    end

    subgraph Runner["E2E Benchmark & Telemetri"]
        PW["e2e-runner<br/>Playwright 1.65.1<br/>+ Canlı RAM Sampler"]
        DS["/var/run/docker.sock<br/>(Docker Engine Stats API)"]
    end

    subgraph Builtin["5 Dahili Playwright Motoru (RSS Ölçümü)"]
        B1["chromium-headless-shell"]
        B2["Full Chromium"]
        B3["Google Chrome Stable"]
        B4["Firefox (Gecko)"]
        B5["WebKit (Safari)"]
    end

    subgraph External["5 Harici Rust/Zig CDP Konteyneri (Docker Stats)"]
        E1["Moli v1.1.28<br/>Rust + V8 + Stylo (:9224)"]
        E2["Cloudflare Kitesurf<br/>Rust/Blitz + Stylo + V8 (:8787)"]
        E3["Obscura v0.2.7<br/>Rust + V8 (:9222)"]
        E4["Lightpanda 1.0.6<br/>Zig + V8 (:9223)"]
        E5["OxiBrowser v0.28.0<br/>%100 Saf Rust boa_engine (:9225)"]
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

## 10 Motor Kıyaslama Sonuçları

Son temiz koşu zamanı: **`2026-11-28T22:20:09Z`** (Apple Silicon / Docker Desktop Linux ARM64, Playwright `1.65.1`).  
Tam raporlar: [Markdown Raporu](docs/comparison-report.md) · [Etkileşimli HTML Raporu](docs/comparison-report.html) · [Ham JSON Verisi](docs/comparison-report.json)

| # | Motor | Kategori | Sonuç | Geçen | Süre | Boşta RAM | Ort. RAM | Peak RAM | RAM Maliyeti (`MiB·sn`) | İmaj Boyutu |
| :-: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | **Playwright Önerilen** (`chromium-headless-shell` 159) | Playwright Dahili (CI Önerilen) | ✅ PASS | **4/4** | 27,967 ms | — | **531.6 MiB** | **709.7 MiB** | **14,867 MiB·sn** | `e2e-runner` (4.04 GB ortak) |
| 2 | **Tam Chromium** (`channel: chromium` 159) | Playwright Dahili Tam Motor | ✅ PASS | **4/4** | 24,655 ms | — | 1,020.9 MiB | 1,203.0 MiB | 25,170 MiB·sn | `e2e-runner` (ortak) |
| 3 | **Google Chrome Stable** (`channel: chrome` 158 ARM64) | Resmi Chrome (.deb) | ✅ PASS | **4/4** | **21,114 ms** | — | 1,091.8 MiB | 1,236.7 MiB | 23,052 MiB·sn | `e2e-runner` (ortak) |
| 4 | **Playwright Firefox** (Gecko 159.0) | Chromium Dışı Tam Motor | ✅ PASS | **4/4** | 25,359 ms | — | 948.4 MiB | 1,212.2 MiB | 24,050 MiB·sn | `e2e-runner` (ortak) |
| 5 | **Playwright WebKit** (Safari 27.2) | Chromium Dışı Tam Motor | ✅ PASS | **4/4** | 33,427 ms | — | 779.3 MiB | 1,234.1 MiB | 26,050 MiB·sn | `e2e-runner` (ortak) |
| 6 | **Moli v1.1.28** (`--realtime`, Rust + V8 + Stylo) | Rust + V8 CDP Alternatifi | ⚠️ PARTIAL | **3/4**[^moli] | 32,663 ms | 12.3 MiB | 82.2 MiB | 163.8 MiB | **2,685 MiB·sn** | 330 MB |
| 7 | **Cloudflare Kitesurf** (`2026.11.12`, Rust / Blitz + Stylo) | Cloudflare Rust/WASM CDP | ⚠️ PARTIAL | 2/4 | 47,025 ms | 362.8 MiB | 684.2 MiB | 838.6 MiB | 32,175 MiB·sn | 480 MB |
| 8 | **Obscura v0.2.7** (Rust + V8 Headless) | Rust + V8 CDP Alternatifi | ⚠️ PARTIAL | 2/4 | 34,013 ms | 3.7 MiB | 68.7 MiB | 79.8 MiB | 2,337 MiB·sn | 370 MB |
| 9 | **Lightpanda 1.0.6** (Zig + V8 Headless) | Zig + V8 CDP Alternatifi | ⚠️ PARTIAL | 2/4 | 54,978 ms | **2.9 MiB** | 49.2 MiB | 59.8 MiB | 2,705 MiB·sn | **243 MB** |
| 10 | **OxiBrowser v0.28.0** (%100 Saf Rust, `boa_engine`) | V8'siz Saf Rust CDP | ⚠️ PARTIAL | 1/4 | 2,013 ms | 8.8 MiB | **9.6 MiB** | **10.4 MiB** | **19 MiB·sn** | 254 MB |

[^moli]: **Moli v1.1.28**, izole tekli koşuda **4/4 PASS (`21.6 sn`)** elde etti. 10 motorluk ardışık koşuda Test 4'ü (Başvuru + Kurumsal Red + Public Durum Doğrulama) `11.66 sn` içinde eksiksiz geçti; Test 3'te ise KVKK onay kutusu tıklaması kaydırma esnasında tetiklenmediği için zaman aşımına uğradı.

---

## RAM Ölçüm Metodolojisi

Tek başına zirve (Peak) bellek değeri yanıltıcı olabilir; örneğin hızlı biten bir motor kısa süreliğine daha fazla RAM kullansa da toplam bellek rezervasyonu açısından daha ucuz olabilir. Bu yüzden her motor için dört metrik birlikte loglanır:

- **Boşta RAM (Idle):** Test başlamadan hemen önce harici CDP konteynerinin tükettiği temel bellek.
- **Ortalama RAM (Avg):** Test koşusu boyunca alınan örneklerin aritmetik ortalaması.
- **Zirve RAM (Peak):** Test koşusu sırasında ölçülen en yüksek anlık bellek.
- **RAM Maliyeti (`MiB·sn`):** `Ortalama RAM (MiB) × Toplam Süre (sn)` — CI konteynerlerinde bellek-süre maliyetini (memory-seconds) doğrudan karşılaştırmak için.

Ölçüm kaynakları ([`e2e/run-benchmarks.mjs`](e2e/run-benchmarks.mjs)):
1. **Yerel Playwright Motorları (`linux-proc-rss:browser-subprocesses`):** Her `250 ms`'de bir spawned Playwright süreç ağacının tüm alt süreçleri taranır; `node`, `npm`, `npx`, `sh`, `bash`, `dash`, `ps` dışarıda bırakılarak yalnızca gerçek tarayıcı süreçlerinin (`chrome-headless-shell`, `chrome`, `firefox`, `Isolated Web Co`, `WPEWebProcess`, `WPENetworkProcess` vb.) `RSS` toplamı ölçülür.
2. **Harici CDP Konteynerleri (`docker-stats`):** Her `350 ms`'de bir read-only `/var/run/docker.sock` üzerinden Docker Engine API (`GET /containers/<name>/stats?stream=false&one-shot=true`) çağrılır ve `memory_stats.usage - inactive_file` değeri kaydedilir.

---

## Öne Çıkan Teknik Bulgular

### 1. Playwright Dahili Motorları: Neden `chromium-headless-shell` Öneriliyor?
5 dahili motorun tamamı (**`playwright-recommended`**, **`chromium-full`**, **`google-chrome`**, **`playwright-firefox`**, **`playwright-webkit`**) tüm 4 senaryoyu **4/4 PASS** ile sorunsuz geçti. Canlı bellek telemetrisi Playwright'ın CI önerisini net biçimde doğruluyor:

- **Google Chrome Stable** en hızlı tam uyumlu motor oldu (**`21.1 sn`**), ancak **`1,236.7 MiB` Peak RAM** tüketti.
- **`chromium-headless-shell`**, aynı 4/4 geçme oranında **`709.7 MiB` Peak RAM** ve **`14,867 MiB·sn`** RAM maliyeti ile Tam Chromium (`25,170 MiB·sn`), Chrome (`23,052 MiB·sn`), Firefox (`24,050 MiB·sn`) ve WebKit'e (`26,050 MiB·sn`) göre **%35–%45 daha düşük RAM maliyeti** sağladı.

### 2. Moli v1.1.28 (`Rust + V8 + Stylo`) — En Yetenekli Chromium Dışı Motor
- 5 alternatif motor arasında **uçtan uca Angular + OpenNG formunu doldurup, dosya yükleyip, Kurumsal panelde giriş yapıp red kararını verip, Public portalda sonucu doğrulayabilen tek motor** oldu (Test 4: `11.66 sn`, izole koşuda `4/4` ve `21.6 sn`).
- Chrome'a kıyasla **~7.5× daha düşük Peak RAM** (`163.8 MiB` vs `1,236.7 MiB`) ve **~8.5× daha düşük RAM maliyeti** (`2,685 MiB·sn` vs `23,052 MiB·sn`) üretti.
- **Docker Gereksinimleri:** Dinamik Angular/SPA etkileşimleri için `--layout` yerine **`--realtime`** bayrağı şart; ayrıca CDP HTTP uç noktası `Host` başlığında konteyner adı yerine IPv4 literal bekliyor ([`e2e/tests/engine-fixture.ts`](e2e/tests/engine-fixture.ts) içinde `dns.lookup()` ile çözüldü) ve görsel fontlar için `libfontconfig1` kurulumu gerekiyor ([`browsers/moli/Dockerfile`](browsers/moli/Dockerfile)).

### 3. Cloudflare Kitesurf (`Rust / Blitz + Stylo + V8`) — Chrome Kalitesinde Render, Tek Bir `<tr>` Engeli
- Public formdaki **15 OpenNG bileşeninin tamamını** (`DateTimePicker` ve `FileUpload` dahil) doldurup PostgreSQL'e kaydetti, Kurumsal panele giriş yaptı ve başvuru tablosunu başarıyla filtreledi.
- Ancak Playwright'ın `expect(getByTestId('row-...')).toBeVisible()` doğrulamasında takıldı; Blitz layout motoru `display: table-row` (`<tr>`) düğümlerinin kutu geometrisini boş döndürdüğü için Playwright satırı görünmez (`hidden`) raporluyor.
- `workerd` çalışma zamanı nedeniyle **boşta `362.8 MiB`**, yük altında **`838.6 MiB` Peak RAM** ve **`32,175 MiB·sn`** maliyetle şaşırtıcı biçimde `chromium-headless-shell`'den bile daha ağır bir bellek profili sergiledi.

### 4. Obscura v0.2.7 (`Rust + V8`)
- **`3.7 MiB` boşta / `79.8 MiB` Peak RAM** ve **`2,337 MiB·sn`** ile oldukça ekonomik; OpenNG `Select`, `AutoComplete` ve `MultiSelect` bileşenlerini temiz biçimde işledi.
- Ancak OpenNG `p-datepicker` overlay penceresini DOM'da açamadığı için tarih/saat adımında zaman aşımına uğradı; ayrıca imajdaki font setinde `₺` glifi eksik.
- **Docker Gereksinimleri:** En az 32 byte uzunluğunda `OBSCURA_CDP_TOKEN` ve dahili Docker ağına erişim için `--allow-private-network`.

### 5. Lightpanda 1.0.6 (`Zig + V8`)
- **`2.9 MiB` boşta RAM**, **`59.8 MiB` Peak RAM**, **`243 MB` imaj boyutu** ve Test 2'de tüm motorlar arasındaki **en hızlı sayfa yükleme/doğrulama süresi (`852 ms`)**.
- Minimal CSS yerleşim motoru, OpenNG Aura temasının CSS Grid/Flex kurallarını tek harflik dar sütunlara sıkıştırdığı için `#sector` (`AutoComplete`) alanı etkileşim dışı kaldı. Web kazıma / hafif DOM senaryolarında çok hızlı, karmaşık SPA bileşen kütüphanelerinde ise henüz yetersiz.
- **Docker Gereksinimleri:** `--advertise-host lightpanda --remote-allow-origins * --cdp-max-message-size 10485760`.

### 6. OxiBrowser v0.28.0 (`%100 Saf Rust + boa_engine`, V8 Yok)
- V8 olmadan yalnızca **`8.8 MiB` boşta / `10.4 MiB` Peak RAM** tüketiyor ([`browsers/oxibrowser/Dockerfile`](browsers/oxibrowser/Dockerfile) içinde kaynak koddan derlendi).
- WebSocket bağlantısı kurulmasına rağmen Playwright'ın `connectOverCDP` başlangıç el sıkışması sırasında **`Protocol error (Browser.setDownloadBehavior): Browser.setDownloadBehavior not implemented`** hatasıyla kesildi. Doğrudan CDP/WebSocket otomasyonu için takip edilmeye değer, ancak Playwright CDP entegrasyonu henüz erken aşamada.

---

## Görsel Render Kıyaslaması

Alternatif motorların aynı Angular 22 + OpenNG Aura arayüzünü nasıl çizdiğini gösteren gerçek test ekran görüntüleri:

### Cloudflare Kitesurf — Kurumsal Değerlendirme Tablosu
Tüm 15 OpenNG bileşenini doldurup Kurumsal panele giriş yaptıktan ve `APP-2026-9C2CDA` kaydını filtreledikten sonraki render (`₺` sembolü, 5 yıldızlı puanlama, `ACİL` ve `Beklemede` rozetleri Chrome kalitesinde; yalnızca `<tr>` görünürlük geometrisi eksik):

![Cloudflare Kitesurf Kurumsal Tablo Renderı](docs/screenshots/kitesurf-corporate-table.png)

### Moli v1.1.28 (`--realtime`) — Public Başvuru Formu
Stylo + V8 ile `DateTimePicker` (`18.12.2026 11:30`), `DatePicker` (`25.06.2027`), `InputNumber` (`₺480.000,00`), `Slider` (`80/100`), `Rating` (`5/5`), `ToggleSwitch`, `RadioButton`, `Textarea` ve `FileUpload` (`sample-document.txt`) bileşenlerinin eksiksiz renderı:

![Moli v1.1.28 Public Başvuru Formu](docs/screenshots/moli-public-form.png)

### Obscura v0.2.7 — Public Başvuru Formu
`Select`, `AutoComplete` ve `MultiSelect` (`3 items selected`) temiz çalışıyor; bütçe alanında `₺` glifi eksik (`□350.000,00`) ve `p-datepicker` overlay penceresi açılamadığı için tarih seçiminde duruyor:

![Obscura v0.2.7 Public Başvuru Formu](docs/screenshots/obscura-public-form.png)

### Lightpanda 1.0.6 — Minimal CSS Yerleşim Etkisi
Minimal CSS motoru nedeniyle OpenNG Aura Grid/Flex düzeni çöküyor ve açılır liste metinleri tek harflik dikey sütunlara sarılıyor:

![Lightpanda 1.0.6 Public Başvuru Formu](docs/screenshots/lightpanda-public-form.png)

---

## Test Edilen Uygulama & OpenNG Bileşen Kapsamı

Kurgu iki ayrı alan üzerinde ilerler: **Public Portal**'dan herkesin yeni proje/hibe başvurusu yapabilmesi ve **Kurumsal Portal**'dan yetkili değerlendiricinin başvuruları inceleyip **Onaylaması** veya **Reddetmesi**, ardından sonucun Public Portal'da takip koduyla anlık doğrulanması.

- **Backend (`.NET 10` + `EF Core 10` + `PostgreSQL 16`):**
  - `PublicApi` (`:5001`): Başvuru oluşturma (`POST /api/applications`), dosya eki yükleme (`POST /api/applications/{id}/attachment`), takip koduyla durum sorgulama, özet istatistikler.
  - `CorporateApi` (`:5002`): Demo oturum açma (`POST /api/auth/login`), filtreli başvuru listeleme, karar verme (`POST /api/review/applications/{id}/decision` — Onayla/Reddet).
  - Ortak `AppDbContext` başlangıçta PostgreSQL `pg_advisory_lock` ile yarış koşulu olmadan örnek kayıtları tohumlar.
- **Frontend (`Angular 22` + `@openng/optimus-ui@2.1.0` + `@openng/icons@1.0.0`):**
  - **Public UI (`:4201`):** `InputText`, `InputMask` (telefon), aramalı `Select`, şehir `Select`, `AutoComplete`, `MultiSelect`, `DatePicker` (`showTime` tarih+saat ve yalnızca tarih), `InputNumber` (TRY para birimi), `Slider`, `Rating`, `ToggleSwitch`, `RadioButton`, `Textarea`, `FileUpload`, `Checkbox`, `Tabs`, `Tag`, `Toast`.
  - **Corporate UI (`:4202`):** `Password`, `InputText`, `Select`, `ToggleSwitch`, `Table`, `Dialog`, `Button`, `Tag`, `Toast`.
- **4 E2E Test Senaryosu ([`e2e/tests/application-workflow.spec.ts`](e2e/tests/application-workflow.spec.ts)):**
  1. `.NET 10` PublicApi + CorporateApi sağlık & kimlik doğrulama sözleşmeleri
  2. Public UI istemci doğrulaması ve erişilebilirlik geri bildirimleri
  3. Tam OpenNG formu + dosya yükleme → Kurumsal **Onay** → Public durum doğrulama
  4. Public başvuru → Kurumsal **Red** → Public durum doğrulama

---

## Paralel Yük & Ölçeklenebilirlik Kıyaslaması (`w=1, 2, 4, 6` × 12 Ağır Senaryo)

Tek worker (`w=1`) sonuçları motor uyumluluğunu gösterir ancak gerçek CI boru hatları testleri paralel koşar. Paralel yük kıyaslamasında her motor, **12 benzersiz tam uçtan uca yaşam döngüsü** (15 OpenNG bileşeni + dosya yükleme + Kurumsal giriş [Reviewer & Admin] + tablo filtreleme + Onay/Red modalı + Public takip doğrulaması) üzerinde **`w=1`, `w=2`, `w=4` ve `w=6`** iş parçacığı profilleriyle toplam **304 ağır E2E koşusunda** zorlandı (`10 vCPU` / `7.75 GiB RAM` Docker VM ARM64, her koşu öncesi PostgreSQL 2 tohum kaydına sıfırlandı).

Tam paralel yük raporları: [Markdown Raporu](docs/parallel-load-report.md) · [Etkileşimli HTML Raporu](docs/parallel-load-report.html) · [Ham JSON Verisi](docs/parallel-load-report.json)

### 6 Tam İş Akışı Motoru — Paralel Ölçeklenme Özeti

> **Neden `PSS` (Proportional Set Size)?** Paralel worker'larda ham `RSS` toplamı ortak paylaşılan `.so` kütüphanelerini her süreçte tekrar saydığı için bellek kullanımını 2.5–3.4× fazla gösterir (ör. `google-chrome w=6` için ham `RSS` `6,983.7 MiB` iken gerçek fiziksel `PSS` `2,032.8 MiB`'dir). Aşağıdaki tabloda yerel motorlar için **`Linux PSS (/proc/<pid>/smaps_rollup)`**, harici CDP konteynerleri için **Docker cgroup (`usage - inactive_file`)** kullanılarak birebir fiziksel RAM kıyaslaması yapılmıştır.

| Motor | Geçen (`w=1→6`) | `w=1` Süre | En Hızlı Süre (Hızlanma) | Throughput (Maks.) | Peak Fiziksel RAM (`w=4` / `w=6`) | Toplam Ağaç Peak (`w=4` / `w=6`) | RAM Maliyeti (`w=1` → `w=4` → `w=6`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Playwright Önerilen** (`chromium-headless-shell`) | **48/48** ✅ | 107.33 sn | **34.37 sn** (`w=4`, **3.12×**) | **20.9 test/dk** | **1,022.9** / 1,404.3 MiB | **1,619.7** / 2,254.6 MiB | `35,183` → **`26,065`** → `37,046 MiB·sn` |
| **Tam Chromium** (`channel: chromium`) | **48/48** ✅ | 118.27 sn | 39.14 sn (`w=4`, 3.02×) | 18.4 test/dk | 1,459.6 / 2,122.8 MiB | 2,074.6 / 2,971.0 MiB | `58,177` → `44,556` → `63,780 MiB·sn` |
| **Google Chrome Stable** (`channel: chrome`) | **48/48** ✅ | 111.41 sn | 39.66 sn (`w=4`, 2.81×) | 18.1 test/dk | 1,510.2 / 2,032.8 MiB | 2,094.5 / 2,840.4 MiB | `56,126` → `45,906` → `63,493 MiB·sn` |
| **Playwright Firefox** (Gecko) | **48/48** ✅ | 126.16 sn | 63.08 sn (`w=6`, 2.00×) | 11.4 test/dk | 2,368.7 / 3,362.6 MiB | 2,967.8 / **4,240.2 MiB** | `83,646` → `125,586` → `159,512 MiB·sn` |
| **Playwright WebKit** (Safari) | **48/48** ✅ | 158.50 sn | 82.87 sn (`w=6`, 1.91×) | 8.7 test/dk | 2,609.7 / **3,478.3 MiB** | 3,235.2 / **4,326.6 MiB** | `94,659` → `134,521` → `187,363 MiB·sn` |
| **Moli v1.1.28** (`--realtime`, Rust + V8) | 22/48 ⚠️[^moli-par] | 172.90 sn | 69.04 sn (`w=2`, 10/12) | 8.7 test/dk | 443.8 / **552.4 MiB** | — (CDP konteyneri) | `30,120` → `16,153` → `16,513 MiB·sn` |

[^moli-par]: **Moli v1.1.28**, `w=2`'de `10/12 PASS` ve yalnızca `302.0 MiB` Peak RAM ile etkileyici bir hafiflik sundu; ancak `w=4`'te `6/12`, `w=6`'da ise `1/12`'ye düştü ve yüksek eşzamanlılıkta **`Error: Duplicate target`** CDP hedef çakışması üretti.

### Paralel Yükten Çıkan 5 Kritik CI Bulgusu

1. **Paralel Yükte Lider Değişti — `chromium-headless-shell` Hem En Hızlı Hem En Ucuz:** Tekli koşuda `google-chrome` biraz daha hızlıyken, 12 ağır senaryolu paralel yükte (`w=4`) **`chromium-headless-shell` (`34.37 sn`, `20.9 test/dk`)** hem `google-chrome`'u (`39.66 sn`) hem `chromium-full`'u (`39.14 sn`) **%13–15 geride bıraktı**; üstelik **%43 daha düşük RAM maliyeti (`26,065` vs `45,906 MiB·sn`)** ve `w=1` seri koşudan bile **%26 daha ucuz** toplam bellek-süre maliyetiyle.
2. **Chromium Ailesinin Kırılma Noktası `w=4`:** `headless-shell`, `chromium-full` ve `google-chrome` üçlüsü **`w=4`'te** maksimum hıza ulaştı (`817–861%` Peak CPU). **`w=6`'ya** çıkıldığında 10 vCPU doyuma ulaştığı (`954–963%` Peak CPU) için duvar süresi kısalmadı (hatta `headless-shell`'de `34.37 sn` → `36.24 sn`'ye geriledi), tekil test P95 gecikmesi `11.5 sn` → `19.6 sn`'ye fırladı ve RAM maliyeti **+%42** arttı.
3. **Firefox & WebKit Paralelde Ağır Şişiyor (4 GiB CI Runner OOM Riski):** Gecko ve WebKit `w=6`'da yalnızca `1.91–2.00×` hızlanabildi (`%32–33` paralellik verimi), ancak toplam süreç ağacı belleği **4.24–4.33 GiB** seviyesine tırmanarak standart 4 GiB CI konteyner sınırını aştı. RAM maliyetleri `headless-shell w=4`'ün **6.1× (Firefox)** ve **7.2× (WebKit)** katına çıktı. Cross-browser nightly koşularında Firefox/WebKit için **`w=2`** en sağlıklı eşik.
4. **Deneysel Harici CDP Motorları (`w=4` Paralel Oturum Yoklaması):**
   - **Cloudflare Kitesurf**, **Obscura v0.2.7** ve **Lightpanda 1.0.6** üçlüsü de `w=4` altında **`isolated-context`** (`Target.createBrowserContext`) izolasyonunu çökmeden ve sekme çakışması yaşamadan destekledi; ancak seri koşudaki aynı OpenNG uyumluluk engellerine (`<tr>` görünürlüğü, `p-datepicker`, `#sector`) takıldılar.
   - `w=4` Peak RAM değerleri: **Lightpanda `229.5 MiB`**, **Obscura `314.2 MiB`**, **Cloudflare Kitesurf `1,279.0 MiB`** (`headless-shell w=4`'ün `1,022.9 MiB` değerinden daha yüksek!). **OxiBrowser (`17.6 MiB`)** ise yine `Browser.setDownloadBehavior` el sıkışma hatasında kesildi.
5. **Paralel CI İş Parçacığı (Worker) Boyutlandırma Rehberi:**
   - **2–4 GiB CI Konteyneri (PR Kapısı):** `playwright-recommended` + `workers: 4` (`~1.62 GiB` toplam ağaç zirvesi, `3.12×` hızlanma)
   - **Cross-Browser Nightly (Firefox / WebKit):** `workers: 2` (`~1.67–1.81 GiB` toplam ağaç zirvesi, `w=4/6`'ya göre yarı bellek maliyeti)

---

## Hangi Motor Ne Zaman Kullanılmalı?

| Senaryo | Önerilen Motor & Worker | Neden? |
| :--- | :--- | :--- |
| **Günlük CI / PR E2E testleri (Varsayılan)** | `playwright-recommended` (`w=4`) | %100 uyumluluk, paralel yükte **en hızlı (`34.37 sn`)**, en yüksek throughput (`20.9 test/dk`) ve **%43–86 daha düşük RAM maliyeti**. |
| **Gerçek Chrome paritesi** | `google-chrome` (`w=2` veya `w=4`) | Üretim Chrome sürümüyle birebir; `w=4`'te `39.66 sn` ve `2.09 GiB` toplam ağaç zirvesi. |
| **Çapraz tarayıcı (Cross-browser) doğrulama** | `playwright-firefox` + `playwright-webkit` (`w=2`) | `w=2` üzerinde Gecko/WebKit hızlanması plato yapıp RAM'i 4+ GiB'a şişirdiği için nightly koşularda `w=2` optimumdur. |
| **Düşük RAM'li Rust SPA deneyleri** | `moli-rust` (`w=1` / `w=2`) | `w=2`'de `302 MiB` Peak RAM ile 10/12 geçebiliyor; `w=4/6` eşzamanlılıkta kararlılık ve `Duplicate target` sorunları mevcut. |
| **Ultra hafif HTML/DOM kazıma & paralel duman testleri** | `lightpanda-zig` / `obscura-rust` (`w=4`) | `w=4` izole context destekli ve yalnızca `229–314 MiB` Peak RAM; karmaşık OpenNG/CSS Grid UI'ları için değil. |

---

## Hızlı Başlangıç (Docker Compose)

### Ön Gereksinimler
- Docker & Docker Compose v2 (Linux / macOS Apple Silicon veya x86_64)

### 1. Uygulama Stack'ini Ayağa Kaldırma
```bash
docker compose up -d --build
```

| Servis | Yerel Adres | Açıklama |
| :--- | :--- | :--- |
| **Public UI** | http://localhost:4201 | Herkese açık OpenNG başvuru portalı |
| **Corporate UI** | http://localhost:4202 | Kurumsal değerlendirme & onay paneli |
| **Public API** | http://localhost:5001 | `.NET 10` Public Minimal API |
| **Corporate API** | http://localhost:5002 | `.NET 10` Corporate Minimal API |
| **PostgreSQL 16** | `localhost:5439` | Ortak veritabanı (`portal_user` / `portal_pass` / `e2e_portal`) |

> **Kurumsal Panel Demo Girişi:** `reviewer@corp.local` / `CorpPass123!`

### 2. Tüm 10 Tarayıcı Motorunu Kıyaslama
```bash
# 5 harici Rust/Zig CDP tarayıcı konteynerini başlat
docker compose --profile e2e up -d --build obscura lightpanda kitesurf moli oxibrowser

# Tüm 10 motoru sırayla koştur ve canlı RAM raporlarını üret
docker compose --profile e2e run --rm --build e2e-runner
```

### 3. Yalnızca Belirli Motorları Çalıştırma
```bash
docker compose --profile e2e run --rm \
  -e ONLY_ENGINES=playwright-recommended,google-chrome,moli-rust,kitesurf-cloudflare \
  e2e-runner
```

Geçerli `ONLY_ENGINES` değerleri:
`playwright-recommended`, `chromium-full`, `google-chrome`, `playwright-firefox`, `playwright-webkit`, `moli-rust`, `kitesurf-cloudflare`, `obscura-rust`, `lightpanda-zig`, `oxibrowser-rust`.

### 4. Paralel Yük & Ölçeklenebilirlik Benchmark'ını Çalıştırma (`w=1, 2, 4, 6` × 12 Senaryo)
```bash
# 6 tam uyumlu motoru w=1,2,4,6 × 12 ağır senaryoda + 4 deneysel CDP motorunu w=4 yoklamasında koştur
docker compose --profile e2e run --rm --build \
  -e WORKER_PROFILES=1,2,4,6 \
  -e LOAD_SCENARIOS=12 \
  -e INCLUDE_CDP_PROBE=true \
  e2e-runner node run-parallel-benchmark.mjs

# Yalnızca seçili motorlarda özel yük profili (ör. 24 senaryo, w=1,4)
docker compose --profile e2e run --rm \
  -e ONLY_ENGINES=playwright-recommended,google-chrome \
  -e WORKER_PROFILES=1,4 \
  -e LOAD_SCENARIOS=24 \
  e2e-runner node run-parallel-benchmark.mjs
```

Çıktılar yerel olarak `e2e/reports/` klasörüne yazılır:
- `e2e/reports/comparison-report.{html,md,json}` — 10 motorluk temel uyumluluk & RAM raporu
- `e2e/reports/parallel-load-report.{html,md,json}` — Paralel yük (`w=1,2,4,6`) ölçeklenme, `PSS/RSS`, CPU% ve P95 gecikme raporu
- `e2e/reports/<motor-id>/html/index.html` ve `e2e/reports/parallel/<motor-id>-w<N>/html/index.html` — Motor/worker bazlı Playwright HTML raporları

Bu depoda son temiz koşuların arşivleri doğrudan incelenebilir:
- Temel 10 motor kıyaslaması: [`docs/comparison-report.md`](docs/comparison-report.md) · [`docs/comparison-report.html`](docs/comparison-report.html) · [`docs/comparison-report.json`](docs/comparison-report.json)
- Paralel yük kıyaslaması (`304` ağır koşu): [`docs/parallel-load-report.md`](docs/parallel-load-report.md) · [`docs/parallel-load-report.html`](docs/parallel-load-report.html) · [`docs/parallel-load-report.json`](docs/parallel-load-report.json)

---

## Proje Yapısı

```text
.
├── backend/
│   ├── Shared/                  # Ortak modeller, DTO'lar ve PostgreSQL AppDbContext
│   ├── PublicApi/               # .NET 10 herkese açık başvuru API'si
│   └── CorporateApi/            # .NET 10 kurumsal değerlendirme & onay API'si
├── frontend/
│   ├── public-ui/               # Angular 22 + OpenNG (@openng/optimus-ui) Public Portal
│   └── corporate-ui/            # Angular 22 + OpenNG Kurumsal Yönetim Paneli
├── browsers/
│   ├── moli/                    # Moli v1.1.28 (Rust + V8 + Stylo) özel Dockerfile
│   └── oxibrowser/              # OxiBrowser v0.28.0 (Saf Rust + boa_engine) kaynak derleme Dockerfile
├── e2e/
│   ├── Dockerfile.playwright    # Playwright 1.65.1 + 5 dahili motor (ARM64 Chrome dahil)
│   ├── run-benchmarks.mjs       # 10 motor temel orkestratörü + canlı RSS & Docker Stats RAM sampler
│   ├── run-parallel-benchmark.mjs # Paralel yük orkestratörü (w=1..N, Linux PSS + RSS + CPU% + DB temizliği)
│   ├── playwright.config.ts     # Motor, suite ve worker sayısı bazlı Playwright yapılandırması
│   └── tests/
│       ├── engine-fixture.ts    # Harici CDP bağlantıları + paralel izole sekme koruması
│       ├── workflow-helpers.ts  # Ortak OpenNG form & Kurumsal onay/red yardımcıları
│       ├── application-workflow.spec.ts # 4 temel uyumluluk senaryosu
│       └── parallel-load.spec.ts        # 12+ ağır tam yaşam döngüsü paralel yük paketi
├── docs/
│   ├── comparison-report.{md,html,json}    # 10 motor temel benchmark arşivi
│   ├── parallel-load-report.{md,html,json} # 10 motor paralel yük benchmark arşivi (w=1,2,4,6)
│   └── screenshots/                        # Motor bazlı görsel render ekran görüntüleri
├── README*.md                   # Çok dilli dokümantasyon (EN, TR, RU, ZH-CN, JA, DE)
├── docker-compose.yml           # Tüm 11 servisin orkestrasyonu
└── LICENSE                      # MIT Lisansı
```
