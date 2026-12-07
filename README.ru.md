# E2E-бенчмарк браузерных движков — 10 движков + стоимость RAM в реальном времени

[![.NET 10](https://img.shields.io/badge/.NET-10.0-512BD4?logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/)
[![Angular 22](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)](https://angular.dev/)
[![OpenNG](https://img.shields.io/badge/UI-OpenNG%20Optimus%202.1-10B981)](https://www.npmjs.com/package/@openng/optimus-ui)
[![Playwright](https://img.shields.io/badge/Playwright-1.65.1-2EAD33?logo=playwright&logoColor=white)](https://playwright.dev/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

🌐 [English](README.md) | [Türkçe](README.tr.md) | **Русский** | [简体中文](README.zh-CN.md) | [日本語](README.ja.md) | [Deutsch](README.de.md)

Сравнительное тестирование **10 браузерных движков** (5 встроенных движков Playwright + 5 современных Rust/Zig CDP-движков) по **E2E-совместимости, времени выполнения, качеству визуального рендеринга и стоимости RAM в реальном времени (`MiB·с`)** на реалистичном корпоративном рабочем процессе подачи и согласования заявок: **2× .NET 10 API + PostgreSQL 16 + 2× Angular 22 (`@openng/optimus-ui`)**.

> **Зачем это исследование?**  
> Измерить реальную разницу в скорости и потреблении памяти между рекомендуемым Playwright для CI по умолчанию `chromium-headless-shell` и полным Chromium, Google Chrome, Firefox и WebKit — а также протестировать бок о бок набирающие популярность на Reddit/HN и в экосистеме Rust headless-движки (**Moli**, **Cloudflare Kitesurf**, **Obscura**, **Lightpanda** и чистый Rust **OxiBrowser**) на насыщенном компонентами Angular/OpenNG-приложении (DateTimePicker, MultiSelect, AutoComplete, FileUpload, DataTable, Dialog).

---

## Архитектура

```mermaid
flowchart LR
    subgraph App["Стек приложения (Docker)"]
        PUI["Public UI<br/>Angular 22 + OpenNG<br/>:4201"] --> PAPI["Public API<br/>.NET 10 Minimal API<br/>:5001"]
        CUI["Corporate UI<br/>Angular 22 + OpenNG<br/>:4202"] --> CAPI["Corporate API<br/>.NET 10 Minimal API<br/>:5002"]
        PAPI --> DB[("PostgreSQL 16<br/>:5439")]
        CAPI --> DB
    end

    subgraph Runner["E2E-бенчмарк и телеметрия"]
        PW["e2e-runner<br/>Playwright 1.65.1<br/>+ Live RAM Sampler"]
        DS["/var/run/docker.sock<br/>(Docker Engine Stats API)"]
    end

    subgraph Builtin["5 встроенных движков Playwright (замер RSS)"]
        B1["chromium-headless-shell"]
        B2["Full Chromium"]
        B3["Google Chrome Stable"]
        B4["Firefox (Gecko)"]
        B5["WebKit (Safari)"]
    end

    subgraph External["5 внешних Rust/Zig CDP-контейнеров (Docker Stats)"]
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

## Результаты сравнения 10 движков

Время последнего чистого прогона: **`2026-11-28T22:20:09Z`** (Apple Silicon / Docker Desktop Linux ARM64, Playwright `1.65.1`).  
Полные отчёты: [Markdown-отчёт](docs/comparison-report.md) · [Интерактивный HTML-отчёт](docs/comparison-report.html) · [Исходные JSON-данные](docs/comparison-report.json)

| # | Движок | Категория | Результат | Пройдено | Длительность | RAM в простое | Средн. RAM | Пик RAM | Стоимость RAM (`MiB·с`) | Размер образа |
| :-: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | **Playwright Recommended** (`chromium-headless-shell` 159) | Встроенный Playwright (CI по умолчанию) | ✅ PASS | **4/4** | 27,967 ms | — | **531.6 MiB** | **709.7 MiB** | **14,867 MiB·с** | `e2e-runner` (4.04 GB общий) |
| 2 | **Full Chromium** (`channel: chromium` 159) | Встроенный полный движок Playwright | ✅ PASS | **4/4** | 24,655 ms | — | 1,020.9 MiB | 1,203.0 MiB | 25,170 MiB·с | `e2e-runner` (общий) |
| 3 | **Google Chrome Stable** (`channel: chrome` 158 ARM64) | Официальный Chrome (.deb) | ✅ PASS | **4/4** | **21,114 ms** | — | 1,091.8 MiB | 1,236.7 MiB | 23,052 MiB·с | `e2e-runner` (общий) |
| 4 | **Playwright Firefox** (Gecko 159.0) | Полный движок не на Chromium | ✅ PASS | **4/4** | 25,359 ms | — | 948.4 MiB | 1,212.2 MiB | 24,050 MiB·с | `e2e-runner` (общий) |
| 5 | **Playwright WebKit** (Safari 27.2) | Полный движок не на Chromium | ✅ PASS | **4/4** | 33,427 ms | — | 779.3 MiB | 1,234.1 MiB | 26,050 MiB·с | `e2e-runner` (общий) |
| 6 | **Moli v1.1.28** (`--realtime`, Rust + V8 + Stylo) | Rust + V8 CDP-альтернатива | ⚠️ PARTIAL | **3/4**[^moli] | 32,663 ms | 12.3 MiB | 82.2 MiB | 163.8 MiB | **2,685 MiB·с** | 330 MB |
| 7 | **Cloudflare Kitesurf** (`2026.11.12`, Rust / Blitz + Stylo) | Cloudflare Rust/WASM CDP | ⚠️ PARTIAL | 2/4 | 47,025 ms | 362.8 MiB | 684.2 MiB | 838.6 MiB | 32,175 MiB·с | 480 MB |
| 8 | **Obscura v0.2.7** (Rust + V8 Headless) | Rust + V8 CDP-альтернатива | ⚠️ PARTIAL | 2/4 | 34,013 ms | 3.7 MiB | 68.7 MiB | 79.8 MiB | 2,337 MiB·с | 370 MB |
| 9 | **Lightpanda 1.0.6** (Zig + V8 Headless) | Zig + V8 CDP-альтернатива | ⚠️ PARTIAL | 2/4 | 54,978 ms | **2.9 MiB** | 49.2 MiB | 59.8 MiB | 2,705 MiB·с | **243 MB** |
| 10 | **OxiBrowser v0.28.0** (100% Pure Rust, `boa_engine`) | Чистый Rust CDP (без V8) | ⚠️ PARTIAL | 1/4 | 2,013 ms | 8.8 MiB | **9.6 MiB** | **10.4 MiB** | **19 MiB·с** | 254 MB |

[^moli]: **Moli v1.1.28** получил **4/4 PASS (`21.6 с`)** в изолированном одиночном прогоне. В последовательном прогоне всех 10 движков он полностью прошёл Тест 4 (Подача заявки + Отклонение в корпоративной панели + Проверка статуса в Public UI) за `11.66 с`, но в Тесте 3 истёк таймаут, так как клик по чекбоксу согласия (KVKK) не сработал во время прокрутки.

---

## Методология измерения RAM

Пиковое потребление памяти (Peak RAM) само по себе может вводить в заблуждение: более быстрый движок может кратковременно занять больше RAM, но в итоге обойтись дешевле по суммарному резервированию памяти во времени. Поэтому для каждого движка фиксируются сразу четыре метрики:

- **RAM в простое (Idle):** Базовое потребление памяти внешним CDP-контейнером непосредственно перед запуском тестов.
- **Средняя RAM (Avg):** Среднее арифметическое всех замеров памяти за время тестового прогона.
- **Пиковая RAM (Peak):** Максимальное мгновенное потребление памяти, зафиксированное во время прогона.
- **Стоимость RAM (`MiB·с`):** `Средняя RAM (MiB) × Общая длительность (с)` — прямое сравнение затрат память×время (memory-seconds) в CI-контейнерах.

Источники замеров ([`e2e/run-benchmarks.mjs`](e2e/run-benchmarks.mjs)):
1. **Локальные движки Playwright (`linux-proc-rss:browser-subprocesses`):** Каждые `250 ms` сканируется всё дерево дочерних процессов, запущенных Playwright; `node`, `npm`, `npx`, `sh`, `bash`, `dash` и `ps` исключаются, чтобы суммировать `RSS` исключительно реальных процессов браузера (`chrome-headless-shell`, `chrome`, `firefox`, `Isolated Web Co`, `WPEWebProcess`, `WPENetworkProcess` и др.).
2. **Внешние CDP-контейнеры (`docker-stats`):** Каждые `350 ms` выполняется запрос к Docker Engine API (`GET /containers/<name>/stats?stream=false&one-shot=true`) через read-only `/var/run/docker.sock` и записывается значение `memory_stats.usage - inactive_file`.

---

## Ключевые технические выводы

### 1. Встроенные движки Playwright: почему рекомендуется `chromium-headless-shell`
Все 5 встроенных движков (**`playwright-recommended`**, **`chromium-full`**, **`google-chrome`**, **`playwright-firefox`**, **`playwright-webkit`**) без проблем прошли все 4 сценария с результатом **4/4 PASS**. Телеметрия памяти в реальном времени наглядно подтверждает рекомендацию Playwright для CI:

- **Google Chrome Stable** оказался самым быстрым полностью совместимым движком в одиночном прогоне (**`21.1 с`**), но потребил **`1,236.7 MiB` пиковой RAM**.
- **`chromium-headless-shell`** обеспечил те же 4/4 при **`709.7 MiB` пиковой RAM** и стоимости **`14,867 MiB·с`** — на **35–45% ниже по стоимости RAM**, чем Full Chromium (`25,170 MiB·с`), Chrome (`23,052 MiB·с`), Firefox (`24,050 MiB·с`) и WebKit (`26,050 MiB·с`).

### 2. Moli v1.1.28 (`Rust + V8 + Stylo`) — самый способный движок не на Chromium
- **Единственный из 5 альтернативных движков, сумевший пройти весь цикл целиком: заполнить Angular + OpenNG-форму, загрузить файл, войти в корпоративную панель, вынести решение об отклонении и проверить статус на публичном портале** (Тест 4: `11.66 с`, в изолированном прогоне `4/4` за `21.6 с`).
- Показал **~7.5× ниже пиковую RAM** (`163.8 MiB` против `1,236.7 MiB`) и **~8.5× ниже стоимость RAM** (`2,685 MiB·с` против `23,052 MiB·с`) по сравнению с Chrome.
- **Требования Docker:** Для динамических Angular/SPA-взаимодействий обязателен флаг **`--realtime`** вместо `--layout`; кроме того, HTTP-эндпоинт CDP ожидает в заголовке `Host` IPv4-адрес вместо имени контейнера (решено через `dns.lookup()` в [`e2e/tests/engine-fixture.ts`](e2e/tests/engine-fixture.ts)), а для рендеринга шрифтов требуется пакет `libfontconfig1` ([`browsers/moli/Dockerfile`](browsers/moli/Dockerfile)).

### 3. Cloudflare Kitesurf (`Rust / Blitz + Stylo + V8`) — рендеринг уровня Chrome и один блокер с `<tr>`
- Заполнил **все 15 компонентов OpenNG** в публичной форме (включая `DateTimePicker` и `FileUpload`), сохранил запись в PostgreSQL, вошёл в корпоративную панель и успешно отфильтровал таблицу заявок.
- Споткнулся на проверке Playwright `expect(getByTestId('row-...')).toBeVisible()`: движок вёрстки Blitz возвращает пустую геометрию прямоугольника для узлов `display: table-row` (`<tr>`), из-за чего Playwright считает строку скрытой (`hidden`).
- Из-за среды выполнения `workerd` потребляет **`362.8 MiB` в простое**, **`838.6 MiB` пиковой RAM** и **`32,175 MiB·с`**, что неожиданно тяжелее даже `chromium-headless-shell`.

### 4. Obscura v0.2.7 (`Rust + V8`)
- Очень экономичный: **`3.7 MiB` в простое / `79.8 MiB` пиковой RAM** и **`2,337 MiB·с`**; корректно обработал компоненты OpenNG `Select`, `AutoComplete` и `MultiSelect`.
- Ушёл в таймаут на шаге выбора даты/времени, так как всплывающая панель OpenNG `p-datepicker` не открылась в DOM; также в наборе шрифтов образа отсутствует глиф `₺`.
- **Требования Docker:** Требуется `OBSCURA_CDP_TOKEN` длиной не менее 32 байт и флаг `--allow-private-network` для доступа к внутренней сети Docker.

### 5. Lightpanda 1.0.6 (`Zig + V8`)
- Рекордно компактный: **`2.9 MiB` RAM в простое**, **`59.8 MiB` пиковой RAM**, размер образа **`243 MB`** и **самая быстрая загрузка/валидация страницы среди всех 10 движков в Тесте 2 (`852 ms`)**.
- Минималистичный CSS-движок сжимает правила CSS Grid/Flex темы OpenNG Aura в узкие столбцы шириной в один символ, из-за чего поле `#sector` (`AutoComplete`) становится недоступным для взаимодействия. Отлично подходит для скрапинга и лёгких DOM-сценариев, но пока не готов к сложным SPA-библиотекам компонентов.
- **Требования Docker:** `--advertise-host lightpanda --remote-allow-origins * --cdp-max-message-size 10485760`.

### 6. OxiBrowser v0.28.0 (`100% Pure Rust + boa_engine`, без V8)
- Без V8 потребляет всего **`8.8 MiB` в простое / `10.4 MiB` пиковой RAM** (собран из исходного кода в [`browsers/oxibrowser/Dockerfile`](browsers/oxibrowser/Dockerfile)).
- Хотя WebSocket-соединение устанавливается, начальное рукопожатие Playwright `connectOverCDP` обрывается с ошибкой **`Protocol error (Browser.setDownloadBehavior): Browser.setDownloadBehavior not implemented`**. Заслуживает внимания для прямой CDP/WebSocket-автоматизации, но поддержка Playwright CDP пока на ранней стадии.

---

## Сравнение визуального рендеринга

Реальные скриншоты тестов, показывающие, как альтернативные движки отрисовывают один и тот же интерфейс Angular 22 + OpenNG Aura:

### Cloudflare Kitesurf — Корпоративная таблица заявок
Рендеринг после заполнения всех 15 компонентов OpenNG, входа в корпоративную панель и фильтрации записи `APP-2026-9C2CDA` (символ `₺`, 5-звёздочный рейтинг, бейджи `ACİL` и `Beklemede` на уровне Chrome; не хватает только геометрии видимости `<tr>`):

![Рендеринг корпоративной таблицы в Cloudflare Kitesurf](docs/screenshots/kitesurf-corporate-table.png)

### Moli v1.1.28 (`--realtime`) — Публичная форма заявки
Полноценный рендеринг Stylo + V8 для `DateTimePicker` (`18.12.2026 11:30`), `DatePicker` (`25.06.2027`), `InputNumber` (`₺480.000,00`), `Slider` (`80/100`), `Rating` (`5/5`), `ToggleSwitch`, `RadioButton`, `Textarea` и `FileUpload` (`sample-document.txt`):

![Публичная форма заявки в Moli v1.1.28](docs/screenshots/moli-public-form.png)

### Obscura v0.2.7 — Публичная форма заявки
`Select`, `AutoComplete` и `MultiSelect` (`3 items selected`) работают чисто; в поле бюджета отсутствует глиф `₺` (`□350.000,00`), а тест останавливается на выборе даты, так как оверлей `p-datepicker` не открывается:

![Публичная форма заявки в Obscura v0.2.7](docs/screenshots/obscura-public-form.png)

### Lightpanda 1.0.6 — Влияние минимального CSS-движка
Из-за минимального CSS-движка сетка OpenNG Aura Grid/Flex ломается, а текст выпадающих списков переносится в вертикальные столбцы по одной букве:

![Публичная форма заявки в Lightpanda 1.0.6](docs/screenshots/lightpanda-public-form.png)

---

## Тестируемое приложение и охват компонентов OpenNG

Сценарий охватывает два отдельных портала: на **Public Portal** любой пользователь подаёт новую заявку на проект/грант, на **Corporate Portal** авторизованный рецензент проверяет заявку и **Одобряет** или **Отклоняет** её, после чего результат мгновенно проверяется на Public Portal по коду отслеживания.

- **Бэкенд (`.NET 10` + `EF Core 10` + `PostgreSQL 16`):**
  - `PublicApi` (`:5001`): создание заявки (`POST /api/applications`), загрузка вложения (`POST /api/applications/{id}/attachment`), проверка статуса по коду отслеживания, сводная статистика.
  - `CorporateApi` (`:5002`): демо-вход (`POST /api/auth/login`), список заявок с фильтрацией, принятие решения (`POST /api/review/applications/{id}/decision` — Одобрить/Отклонить).
  - Общий `AppDbContext` при старте без состояния гонки заполняет начальные данные через PostgreSQL `pg_advisory_lock`.
- **Фронтенд (`Angular 22` + `@openng/optimus-ui@2.1.0` + `@openng/icons@1.0.0`):**
  - **Public UI (`:4201`):** `InputText`, `InputMask` (телефон), `Select` с поиском, `Select` города, `AutoComplete`, `MultiSelect`, `DatePicker` (`showTime` дата+время и только дата), `InputNumber` (валюта TRY), `Slider`, `Rating`, `ToggleSwitch`, `RadioButton`, `Textarea`, `FileUpload`, `Checkbox`, `Tabs`, `Tag`, `Toast`.
  - **Corporate UI (`:4202`):** `Password`, `InputText`, `Select`, `ToggleSwitch`, `Table`, `Dialog`, `Button`, `Tag`, `Toast`.
- **4 E2E-сценария ([`e2e/tests/application-workflow.spec.ts`](e2e/tests/application-workflow.spec.ts)):**
  1. Контракты health-check и аутентификации `.NET 10` PublicApi + CorporateApi
  2. Клиентская валидация Public UI и обратная связь по доступности (a11y)
  3. Полная форма OpenNG + загрузка файла → Корпоративное **Одобрение** → Проверка статуса в Public UI
  4. Подача в Public UI → Корпоративное **Отклонение** → Проверка статуса в Public UI

---

## Параллельная нагрузка и масштабируемость (`w=1, 2, 4, 6` × 12 тяжёлых сценариев)

Однопоточные прогоны (`w=1`) показывают совместимость, но реальные CI-конвейеры выполняют тесты параллельно. В нагрузочном бенчмарке каждый движок прошёл стресс-тест на **12 уникальных полных E2E-циклах** (15 компонентов OpenNG + загрузка файла + вход в корпоративную панель [Reviewer и Admin] + фильтрация таблицы + модальное окно Одобрения/Отклонения + проверка отслеживания в Public UI) в профилях **`w=1`, `w=2`, `w=4` и `w=6`** — всего **304 тяжёлых E2E-прогона** (`10 vCPU` / `7.75 GiB RAM` Docker VM ARM64; перед каждым прогоном PostgreSQL сбрасывался до 2 начальных записей).

Полные отчёты по параллельной нагрузке: [Markdown-отчёт](docs/parallel-load-report.md) · [Интерактивный HTML-отчёт](docs/parallel-load-report.html) · [Исходные JSON-данные](docs/parallel-load-report.json)

### 6 полнофункциональных движков — Сводка параллельного масштабирования

> **Почему `PSS` (Proportional Set Size)?** При параллельных воркерах суммирование сырого `RSS` многократно учитывает общие разделяемые `.so`-библиотеки в каждом процессе, завышая расход памяти в 2.5–3.4× (например, для `google-chrome w=6` сырой `RSS` составляет `6,983.7 MiB`, тогда как реальный физический `PSS` — `2,032.8 MiB`). В таблице ниже выполнено честное сравнение физической RAM: **`Linux PSS (/proc/<pid>/smaps_rollup)`** для локальных движков и **Docker cgroup (`usage - inactive_file`)** для внешних CDP-контейнеров.

| Движок | Пройдено (`w=1→6`) | Длительность `w=1` | Лучшее время (ускорение) | Пропускная способность (макс.) | Пик физ. RAM (`w=4` / `w=6`) | Пик всего дерева (`w=4` / `w=6`) | Стоимость RAM (`w=1` → `w=4` → `w=6`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Playwright Recommended** (`chromium-headless-shell`) | **48/48** ✅ | 107.33 с | **34.37 с** (`w=4`, **3.12×**) | **20.9 тестов/мин** | **1,022.9** / 1,404.3 MiB | **1,619.7** / 2,254.6 MiB | `35,183` → **`26,065`** → `37,046 MiB·с` |
| **Full Chromium** (`channel: chromium`) | **48/48** ✅ | 118.27 с | 39.14 с (`w=4`, 3.02×) | 18.4 тестов/мин | 1,459.6 / 2,122.8 MiB | 2,074.6 / 2,971.0 MiB | `58,177` → `44,556` → `63,780 MiB·с` |
| **Google Chrome Stable** (`channel: chrome`) | **48/48** ✅ | 111.41 с | 39.66 с (`w=4`, 2.81×) | 18.1 тестов/мин | 1,510.2 / 2,032.8 MiB | 2,094.5 / 2,840.4 MiB | `56,126` → `45,906` → `63,493 MiB·с` |
| **Playwright Firefox** (Gecko) | **48/48** ✅ | 126.16 с | 63.08 с (`w=6`, 2.00×) | 11.4 тестов/мин | 2,368.7 / 3,362.6 MiB | 2,967.8 / **4,240.2 MiB** | `83,646` → `125,586` → `159,512 MiB·с` |
| **Playwright WebKit** (Safari) | **48/48** ✅ | 158.50 с | 82.87 с (`w=6`, 1.91×) | 8.7 тестов/мин | 2,609.7 / **3,478.3 MiB** | 3,235.2 / **4,326.6 MiB** | `94,659` → `134,521` → `187,363 MiB·с` |
| **Moli v1.1.28** (`--realtime`, Rust + V8) | 22/48 ⚠️[^moli-par] | 172.90 с | 69.04 с (`w=2`, 10/12) | 8.7 тестов/мин | 443.8 / **552.4 MiB** | — (CDP-контейнер) | `30,120` → `16,153` → `16,513 MiB·с` |

[^moli-par]: **Moli v1.1.28** показал впечатляющие `10/12 PASS` при `w=2` и всего `302.0 MiB` пиковой RAM, но просел до `6/12` на `w=4` и `1/12` на `w=6`, вызывая коллизии CDP-целей **`Error: Duplicate target`** при высокой конкурентности.

### 5 критических выводов для CI из параллельной нагрузки

1. **Смена лидера под параллельной нагрузкой — `chromium-headless-shell` одновременно самый быстрый и самый дешёвый:** Если в одиночном прогоне `google-chrome` был немного быстрее, то на 12 тяжёлых параллельных сценариях (`w=4`) **`chromium-headless-shell` (`34.37 с`, `20.9 тестов/мин`)** обогнал и `google-chrome` (`39.66 с`), и `chromium-full` (`39.14 с`) на **13–15%** — при этом с **на 43% меньшей стоимостью RAM (`26,065` против `45,906 MiB·с`)** и даже на **26% дешевле** по память-секундам, чем его собственный последовательный прогон `w=1`.
2. **Точка перелома для семейства Chromium — `w=4`:** Все три варианта (`headless-shell`, `chromium-full`, `google-chrome`) достигли максимальной скорости при **`w=4`** (`817–861%` пик CPU). Увеличение до **`w=6`** полностью насытило 10 vCPU (`954–963%` пик CPU), не сократив общее время (`headless-shell` даже замедлился с `34.37 с` → `36.24 с`), подняло P95-задержку отдельного теста с `11.5 с` → `19.6 с` и увеличило стоимость RAM на **+42%**.
3. **Firefox и WebKit сильно раздуваются в параллели (риск OOM на CI-раннере 4 GiB):** Gecko и WebKit на `w=6` дали лишь `1.91–2.00×` ускорения (`32–33%` эффективности параллелизма), но память всего дерева процессов выросла до **4.24–4.33 GiB**, превысив стандартный лимит CI-контейнера 4 GiB. Стоимость RAM выросла в **6.1× (Firefox)** и **7.2× (WebKit)** относительно `headless-shell w=4`. Для ночных кроссбраузерных прогонов оптимальный порог — **`w=2`**.
4. **Экспериментальные внешние CDP-движки (параллельная проба `w=4`):**
   - **Cloudflare Kitesurf**, **Obscura v0.2.7** и **Lightpanda 1.0.6** поддержали изоляцию **`isolated-context`** (`Target.createBrowserContext`) при `w=4` без падений и конфликтов вкладок, но упёрлись в те же блокеры совместимости OpenNG (`<tr>`, `p-datepicker`, `#sector`), что и в последовательном прогоне.
   - Пиковая RAM при `w=4`: **Lightpanda `229.5 MiB`**, **Obscura `314.2 MiB`**, **Cloudflare Kitesurf `1,279.0 MiB`** (выше, чем у `headless-shell w=4` с `1,022.9 MiB`!). **OxiBrowser (`17.6 MiB`)** снова остановился на ошибке рукопожатия `Browser.setDownloadBehavior`.
5. **Рекомендации по числу CI-воркеров:**
   - **CI-контейнер 2–4 GiB (PR Gate):** `playwright-recommended` + `workers: 4` (`~1.62 GiB` пик всего дерева, ускорение `3.12×`)
   - **Ночные кроссбраузерные прогоны (Firefox / WebKit):** `workers: 2` (`~1.67–1.81 GiB` пик всего дерева, вдвое ниже стоимость памяти по сравнению с `w=4/6`)

---

## Какой движок и когда использовать

| Сценарий | Рекомендуемый движок и воркеры | Почему? |
| :--- | :--- | :--- |
| **Ежедневные CI / PR E2E-тесты (по умолчанию)** | `playwright-recommended` (`w=4`) | 100% совместимость, **самый быстрый в параллели (`34.37 с`)**, максимальный throughput (`20.9 тестов/мин`) и **на 43–86% ниже стоимость RAM**. |
| **Полное соответствие продакшен-Chrome** | `google-chrome` (`w=2` или `w=4`) | Идентичность официальному Chrome; `39.66 с` и `2.09 GiB` пик дерева при `w=4`. |
| **Кроссбраузерная проверка** | `playwright-firefox` + `playwright-webkit` (`w=2`) | Выше `w=2` ускорение Gecko/WebKit выходит на плато, а RAM уходит за 4+ GiB — для ночных прогонов оптимален `w=2`. |
| **Эксперименты с лёгким Rust SPA** | `moli-rust` (`w=1` / `w=2`) | Проходит 10/12 на `w=2` при пике всего `302 MiB` RAM; на `w=4/6` всё ещё есть проблемы со стабильностью и `Duplicate target`. |
| **Ультралёгкий HTML/DOM-скрапинг и параллельные smoke-тесты** | `lightpanda-zig` / `obscura-rust` (`w=4`) | Поддержка изолированных контекстов `w=4` при пике всего `229–314 MiB` RAM; не подходят для сложных OpenNG/CSS Grid UI. |

---

## Быстрый старт (Docker Compose)

### Предварительные требования
- Docker и Docker Compose v2 (Linux / macOS Apple Silicon или x86_64)

### 1. Запуск стека приложения
```bash
docker compose up -d --build
```

| Сервис | Локальный адрес | Описание |
| :--- | :--- | :--- |
| **Public UI** | http://localhost:4201 | Публичный портал заявок на OpenNG |
| **Corporate UI** | http://localhost:4202 | Корпоративная панель рассмотрения и согласования |
| **Public API** | http://localhost:5001 | `.NET 10` Public Minimal API |
| **Corporate API** | http://localhost:5002 | `.NET 10` Corporate Minimal API |
| **PostgreSQL 16** | `localhost:5439` | Общая база данных (`portal_user` / `portal_pass` / `e2e_portal`) |

> **Демо-доступ в корпоративную панель:** `reviewer@corp.local` / `CorpPass123!`

### 2. Бенчмарк всех 10 браузерных движков
```bash
# Запустить 5 внешних Rust/Zig CDP-контейнеров
docker compose --profile e2e up -d --build obscura lightpanda kitesurf moli oxibrowser

# Последовательно прогнать все 10 движков и сгенерировать отчёты по RAM
docker compose --profile e2e run --rm --build e2e-runner
```

### 3. Запуск только выбранных движков
```bash
docker compose --profile e2e run --rm \
  -e ONLY_ENGINES=playwright-recommended,google-chrome,moli-rust,kitesurf-cloudflare \
  e2e-runner
```

Допустимые значения `ONLY_ENGINES`:
`playwright-recommended`, `chromium-full`, `google-chrome`, `playwright-firefox`, `playwright-webkit`, `moli-rust`, `kitesurf-cloudflare`, `obscura-rust`, `lightpanda-zig`, `oxibrowser-rust`.

### 4. Запуск бенчмарка параллельной нагрузки и масштабируемости (`w=1, 2, 4, 6` × 12 сценариев)
```bash
# 6 полнофункциональных движков (w=1,2,4,6 × 12 тяжёлых сценариев) + проба w=4 для 4 экспериментальных CDP-движков
docker compose --profile e2e run --rm --build \
  -e WORKER_PROFILES=1,2,4,6 \
  -e LOAD_SCENARIOS=12 \
  -e INCLUDE_CDP_PROBE=true \
  e2e-runner node run-parallel-benchmark.mjs

# Пользовательский профиль нагрузки на выбранных движках (напр., 24 сценария, w=1,4)
docker compose --profile e2e run --rm \
  -e ONLY_ENGINES=playwright-recommended,google-chrome \
  -e WORKER_PROFILES=1,4 \
  -e LOAD_SCENARIOS=24 \
  e2e-runner node run-parallel-benchmark.mjs
```

Результаты сохраняются локально в каталог `e2e/reports/`:
- `e2e/reports/comparison-report.{html,md,json}` — базовый отчёт по совместимости и RAM для 10 движков
- `e2e/reports/parallel-load-report.{html,md,json}` — отчёт по параллельной нагрузке (`w=1,2,4,6`), масштабированию, `PSS/RSS`, CPU% и P95-задержкам
- `e2e/reports/<engine-id>/html/index.html` и `e2e/reports/parallel/<engine-id>-w<N>/html/index.html` — HTML-отчёты Playwright по каждому движку/профилю воркеров

Архивы последних чистых прогонов доступны прямо в репозитории:
- Базовый бенчмарк 10 движков: [`docs/comparison-report.md`](docs/comparison-report.md) · [`docs/comparison-report.html`](docs/comparison-report.html) · [`docs/comparison-report.json`](docs/comparison-report.json)
- Бенчмарк параллельной нагрузки (`304` тяжёлых прогона): [`docs/parallel-load-report.md`](docs/parallel-load-report.md) · [`docs/parallel-load-report.html`](docs/parallel-load-report.html) · [`docs/parallel-load-report.json`](docs/parallel-load-report.json)

---

## Структура проекта

```text
.
├── backend/
│   ├── Shared/                  # Общие модели, DTO и PostgreSQL AppDbContext
│   ├── PublicApi/               # .NET 10 публичный API подачи заявок
│   └── CorporateApi/            # .NET 10 корпоративный API рассмотрения и согласования
├── frontend/
│   ├── public-ui/               # Angular 22 + OpenNG (@openng/optimus-ui) Public Portal
│   └── corporate-ui/            # Angular 22 + OpenNG корпоративная панель управления
├── browsers/
│   ├── moli/                    # Кастомный Dockerfile для Moli v1.1.28 (Rust + V8 + Stylo)
│   └── oxibrowser/              # Dockerfile сборки из исходников для OxiBrowser v0.28.0 (Pure Rust + boa_engine)
├── e2e/
│   ├── Dockerfile.playwright    # Playwright 1.65.1 + 5 встроенных движков (включая ARM64 Chrome)
│   ├── run-benchmarks.mjs       # Оркестратор базового теста 10 движков + сборщик RSS и Docker Stats RAM
│   ├── run-parallel-benchmark.mjs # Оркестратор параллельной нагрузки (w=1..N, Linux PSS + RSS + CPU% + сброс БД)
│   ├── playwright.config.ts     # Конфигурация Playwright по движку, набору тестов и числу воркеров
│   └── tests/
│       ├── engine-fixture.ts    # Внешние CDP-подключения + защита изолированных вкладок в параллели
│       ├── workflow-helpers.ts  # Общие хелперы формы OpenNG и корпоративного одобрения/отклонения
│       ├── application-workflow.spec.ts # 4 базовых сценария совместимости
│       └── parallel-load.spec.ts        # Нагрузочный пакет из 12+ тяжёлых полных циклов
├── docs/
│   ├── comparison-report.{md,html,json}    # Архив базового бенчмарка 10 движков
│   ├── parallel-load-report.{md,html,json} # Архив параллельного бенчмарка 10 движков (w=1,2,4,6)
│   └── screenshots/                        # Скриншоты визуального рендеринга по движкам
├── README*.md                   # Многоязычная документация (EN, TR, RU, ZH-CN, JA, DE)
├── docker-compose.yml           # Оркестрация всех 11 сервисов
└── LICENSE                      # Лицензия MIT
```
