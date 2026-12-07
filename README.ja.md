# E2E ブラウザエンジン・ベンチマーク — 10エンジン + リアルタイム RAM コスト

[![.NET 10](https://img.shields.io/badge/.NET-10.0-512BD4?logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/)
[![Angular 22](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)](https://angular.dev/)
[![OpenNG](https://img.shields.io/badge/UI-OpenNG%20Optimus%202.1-10B981)](https://www.npmjs.com/package/@openng/optimus-ui)
[![Playwright](https://img.shields.io/badge/Playwright-1.65.1-2EAD33?logo=playwright&logoColor=white)](https://playwright.dev/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

🌐 [English](README.md) | [Türkçe](README.tr.md) | [Русский](README.ru.md) | [简体中文](README.zh-CN.md) | **日本語** | [Deutsch](README.de.md)

実践的なエンタープライズ申請・承認ワークフロー（**2× .NET 10 API + PostgreSQL 16 + 2× Angular 22 (`@openng/optimus-ui`)**）を対象に、**10種類のブラウザエンジン**（Playwright 組み込み 5エンジン + 次世代 Rust/Zig 製 CDP 5エンジン）の **E2E 互換性・実行時間・描画品質・リアルタイム RAM コスト（`MiB·s`）** を徹底比較したベンチマークです。

> **このベンチマークの目的**  
> Playwright が CI 環境のデフォルトとして推奨する `chromium-headless-shell` と、Full Chromium・Google Chrome・Firefox・WebKit との実測上の速度・メモリ差を明らかにするとともに、Reddit/HN や Rust エコシステムで注目を集める新興ヘッドレスエンジン（**Moli**、**Cloudflare Kitesurf**、**Obscura**、**Lightpanda**、純 Rust 製 **OxiBrowser**）を、リッチコンポーネント（DateTimePicker、MultiSelect、AutoComplete、FileUpload、DataTable、Dialog）を備えた Angular/OpenNG アプリケーション上で横並びに検証します。

---

## アーキテクチャ

```mermaid
flowchart LR
    subgraph App["アプリケーションスタック (Docker)"]
        PUI["Public UI<br/>Angular 22 + OpenNG<br/>:4201"] --> PAPI["Public API<br/>.NET 10 Minimal API<br/>:5001"]
        CUI["Corporate UI<br/>Angular 22 + OpenNG<br/>:4202"] --> CAPI["Corporate API<br/>.NET 10 Minimal API<br/>:5002"]
        PAPI --> DB[("PostgreSQL 16<br/>:5439")]
        CAPI --> DB
    end

    subgraph Runner["E2E ベンチマーク & テレメトリ"]
        PW["e2e-runner<br/>Playwright 1.65.1<br/>+ Live RAM Sampler"]
        DS["/var/run/docker.sock<br/>(Docker Engine Stats API)"]
    end

    subgraph Builtin["Playwright 組み込み 5エンジン (RSS 計測)"]
        B1["chromium-headless-shell"]
        B2["Full Chromium"]
        B3["Google Chrome Stable"]
        B4["Firefox (Gecko)"]
        B5["WebKit (Safari)"]
    end

    subgraph External["外部 Rust/Zig CDP コンテナ 5種 (Docker Stats)"]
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

## 10エンジン比較結果

最新クリーン実行日時：**`2026-11-28T22:20:09Z`**（Apple Silicon / Docker Desktop Linux ARM64、Playwright `1.65.1`）。  
詳細レポート：[Markdown レポート](docs/comparison-report.md) · [インタラクティブ HTML レポート](docs/comparison-report.html) · [生 JSON データ](docs/comparison-report.json)

| # | エンジン | カテゴリ | 結果 | 合格 | 実行時間 | アイドル RAM | 平均 RAM | ピーク RAM | RAM コスト (`MiB·s`) | イメージサイズ |
| :-: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | **Playwright 推奨** (`chromium-headless-shell` 159) | Playwright 組み込み（CI 推奨） | ✅ PASS | **4/4** | 27,967 ms | — | **531.6 MiB** | **709.7 MiB** | **14,867 MiB·s** | `e2e-runner`（4.04 GB 共有） |
| 2 | **Full Chromium** (`channel: chromium` 159) | Playwright 組み込みフルエンジン | ✅ PASS | **4/4** | 24,655 ms | — | 1,020.9 MiB | 1,203.0 MiB | 25,170 MiB·s | `e2e-runner`（共有） |
| 3 | **Google Chrome Stable** (`channel: chrome` 158 ARM64) | 公式 Chrome (.deb) | ✅ PASS | **4/4** | **21,114 ms** | — | 1,091.8 MiB | 1,236.7 MiB | 23,052 MiB·s | `e2e-runner`（共有） |
| 4 | **Playwright Firefox** (Gecko 159.0) | 非 Chromium フルエンジン | ✅ PASS | **4/4** | 25,359 ms | — | 948.4 MiB | 1,212.2 MiB | 24,050 MiB·s | `e2e-runner`（共有） |
| 5 | **Playwright WebKit** (Safari 27.2) | 非 Chromium フルエンジン | ✅ PASS | **4/4** | 33,427 ms | — | 779.3 MiB | 1,234.1 MiB | 26,050 MiB·s | `e2e-runner`（共有） |
| 6 | **Moli v1.1.28** (`--realtime`, Rust + V8 + Stylo) | Rust + V8 CDP 代替エンジン | ⚠️ PARTIAL | **3/4**[^moli] | 32,663 ms | 12.3 MiB | 82.2 MiB | 163.8 MiB | **2,685 MiB·s** | 330 MB |
| 7 | **Cloudflare Kitesurf** (`2026.11.12`, Rust / Blitz + Stylo) | Cloudflare Rust/WASM CDP | ⚠️ PARTIAL | 2/4 | 47,025 ms | 362.8 MiB | 684.2 MiB | 838.6 MiB | 32,175 MiB·s | 480 MB |
| 8 | **Obscura v0.2.7** (Rust + V8 Headless) | Rust + V8 CDP 代替エンジン | ⚠️ PARTIAL | 2/4 | 34,013 ms | 3.7 MiB | 68.7 MiB | 79.8 MiB | 2,337 MiB·s | 370 MB |
| 9 | **Lightpanda 1.0.6** (Zig + V8 Headless) | Zig + V8 CDP 代替エンジン | ⚠️ PARTIAL | 2/4 | 54,978 ms | **2.9 MiB** | 49.2 MiB | 59.8 MiB | 2,705 MiB·s | **243 MB** |
| 10 | **OxiBrowser v0.28.0** (100% Pure Rust, `boa_engine`) | V8 非依存・純 Rust CDP | ⚠️ PARTIAL | 1/4 | 2,013 ms | 8.8 MiB | **9.6 MiB** | **10.4 MiB** | **19 MiB·s** | 254 MB |

[^moli]: **Moli v1.1.28** は単独分離実行で **4/4 PASS（`21.6 秒`）** を達成しました。10エンジン連続実行では、テスト 4（申請 + 管理者却下 + Public ステータス検証）を `11.66 秒` で完全通過したものの、テスト 3 ではスクロール中のプライバシー同意チェックボックス（KVKK）クリックが発火せずタイムアウトしました。

---

## RAM 計測メソドロジー

ピークメモリ単体では実態を見誤る場合があります。高速に完了するエンジンは瞬間的に多くの RAM を消費しても、時間を通じたメモリ確保コスト全体では安く抑えられることがあるためです。そのため、各エンジンで以下の 4指標を同時に記録しています。

- **アイドル RAM（Idle）：** テスト開始直前に外部 CDP コンテナが消費しているベースラインメモリ。
- **平均 RAM（Avg）：** テスト実行中に収集した全サンプルの算術平均。
- **ピーク RAM（Peak）：** テスト実行中に観測された最大の瞬間メモリ使用量。
- **RAM コスト（`MiB·s`）：** `平均 RAM (MiB) × 総実行時間 (秒)` — CI コンテナにおけるメモリ秒（memory-seconds）コストを直接比較するための指標。

計測ソース（[`e2e/run-benchmarks.mjs`](e2e/run-benchmarks.mjs)）：
1. **ローカル Playwright エンジン（`linux-proc-rss:browser-subprocesses`）：** `250 ms` ごとに Playwright が生成した子プロセスツリー全体を走査し、`node`、`npm`、`npx`、`sh`、`bash`、`dash`、`ps` を除外して、純粋なブラウザプロセス（`chrome-headless-shell`、`chrome`、`firefox`、`Isolated Web Co`、`WPEWebProcess`、`WPENetworkProcess` など）のみの `RSS` 合計を算出します。
2. **外部 CDP コンテナ（`docker-stats`）：** `350 ms` ごとに読み取り専用の `/var/run/docker.sock` 経由で Docker Engine API（`GET /containers/<name>/stats?stream=false&one-shot=true`）を呼び出し、`memory_stats.usage - inactive_file` を記録します。

---

## 主な技術的知見

### 1. Playwright 組み込みエンジン：なぜ `chromium-headless-shell` が推奨されるのか
組み込み 5エンジン（**`playwright-recommended`**、**`chromium-full`**、**`google-chrome`**、**`playwright-firefox`**、**`playwright-webkit`**）はすべて 4シナリオを **4/4 PASS** で問題なく通過しました。リアルタイムのメモリテレメトリは、Playwright の CI 推奨方針を明確に裏付けています。

- **Google Chrome Stable** は単独実行における完全互換エンジン中最速（**`21.1 秒`**）でしたが、**`1,236.7 MiB` のピーク RAM** を消費しました。
- **`chromium-headless-shell`** は同じ 4/4 合格率を維持しながら、**`709.7 MiB` ピーク RAM**・**`14,867 MiB·s`** の RAM コストにとどまり、Full Chromium（`25,170 MiB·s`）、Chrome（`23,052 MiB·s`）、Firefox（`24,050 MiB·s`）、WebKit（`26,050 MiB·s`）と比較して **35〜45% 低い RAM コスト** を実現しました。

### 2. Moli v1.1.28（`Rust + V8 + Stylo`）— 最も実力のある非 Chromium 代替エンジン
- 5つの代替エンジンの中で、**Angular + OpenNG フォーム入力、ファイルアップロード、Corporate 管理画面ログイン、却下処理、Public ポータルでの結果検証まで一気通貫で完了できた唯一のエンジン**です（テスト 4：`11.66 秒`、単独実行では `4/4`・`21.6 秒`）。
- Chrome 比で **ピーク RAM 約 7.5分の1**（`163.8 MiB` vs `1,236.7 MiB`）、**RAM コスト約 8.5分の1**（`2,685 MiB·s` vs `23,052 MiB·s`）を達成しました。
- **Docker 構成要件：** 動的な Angular/SPA 操作には `--layout` ではなく **`--realtime`** フラグが必須です。また CDP HTTP エンドポイントが `Host` ヘッダーにコンテナ名ではなく IPv4 リテラルを要求するため（[`e2e/tests/engine-fixture.ts`](e2e/tests/engine-fixture.ts) 内で `dns.lookup()` により解決）、さらにフォント描画のため `libfontconfig1` の導入が必要です（[`browsers/moli/Dockerfile`](browsers/moli/Dockerfile)）。

### 3. Cloudflare Kitesurf（`Rust / Blitz + Stylo + V8`）— Chrome 級の描画品質、唯一の `<tr>` の壁
- Public フォームの **15個すべての OpenNG コンポーネント**（`DateTimePicker`・`FileUpload` 含む）を入力して PostgreSQL に保存し、Corporate 管理画面へのログインおよびテーブル検索まで成功しました。
- しかし Playwright の `expect(getByTestId('row-...')).toBeVisible()` アサーションで停止しました。Blitz レイアウトエンジンが `display: table-row`（`<tr>`）ノードに対して空のボックスジオメトリを返すため、Playwright が行を非表示（`hidden`）と判定してしまうためです。
- `workerd` ランタイムの影響で**アイドル時 `362.8 MiB`**、**ピーク `838.6 MiB`**、コスト **`32,175 MiB·s`** と、意外にも `chromium-headless-shell` より重いメモリプロファイルとなりました。

### 4. Obscura v0.2.7（`Rust + V8`）
- **アイドル `3.7 MiB` / ピーク `79.8 MiB` RAM**、コスト **`2,337 MiB·s`** と非常に省メモリで、OpenNG の `Select`、`AutoComplete`、`MultiSelect` を問題なく処理しました。
- 一方、OpenNG `p-datepicker` オーバーレイを DOM 上で開けず日時選択ステップでタイムアウトしました。またイメージ内フォントセットに `₺` グリフが不足しています。
- **Docker 構成要件：** 32バイト以上の `OBSCURA_CDP_TOKEN` と、Docker 内部ネットワーク通信用の `--allow-private-network` が必要です。

### 5. Lightpanda 1.0.6（`Zig + V8`）
- **アイドル RAM `2.9 MiB`**、**ピーク RAM `59.8 MiB`**、**イメージサイズ `243 MB`** と最小フットプリントを記録し、テスト 2 では全 10エンジン中 **最速のページ読込・バリデーション時間（`852 ms`）** を叩き出しました。
- ただし最小限の CSS レイアウトエンジンにより OpenNG Aura テーマの CSS Grid/Flex が 1文字幅の縦列に潰れ、`#sector`（`AutoComplete`）が操作不能になりました。スクレイピングや軽量 DOM 処理では極めて高速ですが、複雑な SPA コンポーネント群にはまだ発展途上です。
- **Docker 構成要件：** `--advertise-host lightpanda --remote-allow-origins * --cdp-max-message-size 10485760`。

### 6. OxiBrowser v0.28.0（`100% Pure Rust + boa_engine`、V8 なし）
- V8 を使わずに **アイドル `8.8 MiB` / ピーク `10.4 MiB` RAM** のみで動作します（[`browsers/oxibrowser/Dockerfile`](browsers/oxibrowser/Dockerfile) にてソースからビルド）。
- WebSocket 接続自体は成功するものの、Playwright の `connectOverCDP` 初期ハンドシェイク時に **`Protocol error (Browser.setDownloadBehavior): Browser.setDownloadBehavior not implemented`** で中断しました。直接 CDP/WebSocket を叩く用途では注目に値しますが、Playwright CDP 連携はまだ初期段階です。

---

## ビジュアル描画比較

同一の Angular 22 + OpenNG Aura UI を各代替エンジンがどのようにレンダリングしたかを示す実測スクリーンショットです。

### Cloudflare Kitesurf — Corporate 審査テーブル
全 15個の OpenNG コンポーネントを入力して Corporate 管理画面へログインし、`APP-2026-9C2CDA` を絞り込んだ後の描画（`₺` 記号、5つ星評価、`ACİL`・`Beklemede` バッジは Chrome 並みの品質。欠けているのは `<tr>` の可視性ジオメトリのみ）：

![Cloudflare Kitesurf Corporate テーブル描画](docs/screenshots/kitesurf-corporate-table.png)

### Moli v1.1.28 (`--realtime`) — Public 申請フォーム
Stylo + V8 による `DateTimePicker`（`18.12.2026 11:30`）、`DatePicker`（`25.06.2027`）、`InputNumber`（`₺480.000,00`）、`Slider`（`80/100`）、`Rating`（`5/5`）、`ToggleSwitch`、`RadioButton`、`Textarea`、`FileUpload`（`sample-document.txt`）の完全な描画：

![Moli v1.1.28 Public 申請フォーム](docs/screenshots/moli-public-form.png)

### Obscura v0.2.7 — Public 申請フォーム
`Select`、`AutoComplete`、`MultiSelect`（`3 items selected`）は綺麗に動作する一方、予算欄は `₺` グリフが欠落（`□350.000,00`）し、`p-datepicker` オーバーレイが開けないため日付選択で停止します：

![Obscura v0.2.7 Public 申請フォーム](docs/screenshots/obscura-public-form.png)

### Lightpanda 1.0.6 — 最小限 CSS レイアウトの影響
最小限の CSS エンジンのため OpenNG Aura の Grid/Flex レイアウトが崩れ、ドロップダウンの文字列が 1文字ずつの縦列に折り返されます：

![Lightpanda 1.0.6 Public 申請フォーム](docs/screenshots/lightpanda-public-form.png)

---

## テスト対象アプリケーション & OpenNG コンポーネント範囲

2つの独立したポータルにまたがる業務フローを実装しています。**Public Portal** から誰でもプロジェクト／助成金申請を提出でき、**Corporate Portal** で権限を持つ審査担当者が内容を確認して**承認（Approve）**または**却下（Reject）**を行い、その結果を Public Portal 上の追跡コードで即座に確認できます。

- **バックエンド（`.NET 10` + `EF Core 10` + `PostgreSQL 16`）：**
  - `PublicApi`（`:5001`）：申請登録（`POST /api/applications`）、ファイル添付アップロード（`POST /api/applications/{id}/attachment`）、追跡コードによるステータス照会、サマリー統計。
  - `CorporateApi`（`:5002`）：デモログイン（`POST /api/auth/login`）、条件付き申請一覧取得、審査決定（`POST /api/review/applications/{id}/decision` — 承認／却下）。
  - 共有 `AppDbContext` は起動時に PostgreSQL の `pg_advisory_lock` を用いて競合状態なしにサンプルデータをシードします。
- **フロントエンド（`Angular 22` + `@openng/optimus-ui@2.1.0` + `@openng/icons@1.0.0`）：**
  - **Public UI（`:4201`）：** `InputText`、`InputMask`（電話番号）、検索付き `Select`、都市 `Select`、`AutoComplete`、`MultiSelect`、`DatePicker`（`showTime` 日時および日付のみ）、`InputNumber`（TRY 通貨）、`Slider`、`Rating`、`ToggleSwitch`、`RadioButton`、`Textarea`、`FileUpload`、`Checkbox`、`Tabs`、`Tag`、`Toast`。
  - **Corporate UI（`:4202`）：** `Password`、`InputText`、`Select`、`ToggleSwitch`、`Table`、`Dialog`、`Button`、`Tag`、`Toast`。
- **4つの E2E テストシナリオ（[`e2e/tests/application-workflow.spec.ts`](e2e/tests/application-workflow.spec.ts)）：**
  1. `.NET 10` PublicApi + CorporateApi のヘルスチェック & 認証コントラクト
  2. Public UI のクライアントサイドバリデーション & アクセシビリティフィードバック
  3. フル OpenNG フォーム + ファイルアップロード → Corporate **承認** → Public ステータス検証
  4. Public 申請 → Corporate **却下** → Public ステータス検証

---

## 並列負荷 & スケーラビリティ・ベンチマーク（`w=1, 2, 4, 6` × 12 重量シナリオ）

単一ワーカー（`w=1`）は互換性を確認できますが、実際の CI パイプラインはテストを並列実行します。並列負荷ベンチマークでは、各エンジンに **12件の固有フル E2E ライフサイクル**（15個の OpenNG コンポーネント + ファイルアップロード + Corporate ログイン [Reviewer & Admin] + テーブル絞り込み + 承認／却下モーダル + Public 追跡検証）を **`w=1`・`w=2`・`w=4`・`w=6`** のワーカー構成で課し、合計 **304回の重量 E2E 実行** を計測しました（`10 vCPU` / `7.75 GiB RAM` Docker VM ARM64、各実行前に PostgreSQL を 2件のシードデータにリセット）。

並列負荷の詳細レポート：[Markdown レポート](docs/parallel-load-report.md) · [インタラクティブ HTML レポート](docs/parallel-load-report.html) · [生 JSON データ](docs/parallel-load-report.json)

### フルワークフロー対応 6エンジン — 並列スケーリング要約

> **なぜ `PSS`（Proportional Set Size）を使うのか？** 並列ワーカー環境では生の `RSS` 合計が共有 `.so` ライブラリを各プロセスで重複計上するため、メモリ使用量が 2.5〜3.4倍に水増しされます（例：`google-chrome w=6` では生 `RSS` が `6,983.7 MiB` に対し、実際の物理 `PSS` は `2,032.8 MiB`）。下表では、ローカルエンジンに **`Linux PSS (/proc/<pid>/smaps_rollup)`**、外部 CDP コンテナに **Docker cgroup (`usage - inactive_file`)** を採用し、物理 RAM を公正に比較しています。

| エンジン | 合格 (`w=1→6`) | `w=1` 実行時間 | 最速時間 (高速化) | スループット (最大) | ピーク物理 RAM (`w=4` / `w=6`) | 全プロセスツリーピーク (`w=4` / `w=6`) | RAM コスト (`w=1` → `w=4` → `w=6`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Playwright 推奨** (`chromium-headless-shell`) | **48/48** ✅ | 107.33 秒 | **34.37 秒** (`w=4`, **3.12×**) | **20.9 テスト/分** | **1,022.9** / 1,404.3 MiB | **1,619.7** / 2,254.6 MiB | `35,183` → **`26,065`** → `37,046 MiB·s` |
| **Full Chromium** (`channel: chromium`) | **48/48** ✅ | 118.27 秒 | 39.14 秒 (`w=4`, 3.02×) | 18.4 テスト/分 | 1,459.6 / 2,122.8 MiB | 2,074.6 / 2,971.0 MiB | `58,177` → `44,556` → `63,780 MiB·s` |
| **Google Chrome Stable** (`channel: chrome`) | **48/48** ✅ | 111.41 秒 | 39.66 秒 (`w=4`, 2.81×) | 18.1 テスト/分 | 1,510.2 / 2,032.8 MiB | 2,094.5 / 2,840.4 MiB | `56,126` → `45,906` → `63,493 MiB·s` |
| **Playwright Firefox** (Gecko) | **48/48** ✅ | 126.16 秒 | 63.08 秒 (`w=6`, 2.00×) | 11.4 テスト/分 | 2,368.7 / 3,362.6 MiB | 2,967.8 / **4,240.2 MiB** | `83,646` → `125,586` → `159,512 MiB·s` |
| **Playwright WebKit** (Safari) | **48/48** ✅ | 158.50 秒 | 82.87 秒 (`w=6`, 1.91×) | 8.7 テスト/分 | 2,609.7 / **3,478.3 MiB** | 3,235.2 / **4,326.6 MiB** | `94,659` → `134,521` → `187,363 MiB·s` |
| **Moli v1.1.28** (`--realtime`, Rust + V8) | 22/48 ⚠️[^moli-par] | 172.90 秒 | 69.04 秒 (`w=2`, 10/12) | 8.7 テスト/分 | 443.8 / **552.4 MiB** | — (CDP コンテナ) | `30,120` → `16,153` → `16,513 MiB·s` |

[^moli-par]: **Moli v1.1.28** は `w=2` でわずか `302.0 MiB` のピーク RAM ながら `10/12 PASS` と優れた軽快さを示しましたが、`w=4` で `6/12`、`w=6` で `1/12` へと低下し、高並列時に **`Error: Duplicate target`** の CDP ターゲット競合が発生しました。

### 並列負荷から得られた 5つの重要な CI 知見

1. **並列負荷で首位逆転 — `chromium-headless-shell` が最速かつ最安：** 単独実行では `google-chrome` がわずかに速かったものの、12シナリオ並列負荷（`w=4`）では **`chromium-headless-shell`（`34.37 秒`、`20.9 テスト/分`）** が `google-chrome`（`39.66 秒`）および `chromium-full`（`39.14 秒`）を **13〜15% 上回り**、さらに **RAM コストを 43% 削減（`26,065` vs `45,906 MiB·s`）**。自身の直列 `w=1` 実行よりも総メモリ秒コストが **26% 安く** なりました。
2. **Chromium 系の変曲点は `w=4`：** `headless-shell`、`chromium-full`、`google-chrome` の 3エンジンはいずれも **`w=4`** で最高速に達しました（ピーク CPU `817〜861%`）。**`w=6`** に上げると 10 vCPU が飽和し（ピーク CPU `954〜963%`）、総時間は短縮せず（`headless-shell` は `34.37 秒` → `36.24 秒` に悪化）、単体テストの P95 レイテンシが `11.5 秒` → `19.6 秒` に跳ね上がり、RAM コストも **+42%** 増加しました。
3. **Firefox & WebKit は並列時に急激に肥大化（4 GiB CI ランナーで OOM リスク）：** Gecko と WebKit は `w=6` でも `1.91〜2.00×` しか高速化せず（並列効率 `32〜33%`）、一方で全プロセスツリーのメモリは **4.24〜4.33 GiB** に到達し、一般的な 4 GiB CI コンテナ上限を超過しました。RAM コストは `headless-shell w=4` の **6.1倍（Firefox）**・**7.2倍（WebKit）**。クロスブラウザの Nightly 実行では **`w=2`** が最も安全な閾値です。
4. **実験的な外部 CDP エンジン（`w=4` 並列セッション検証）：**
   - **Cloudflare Kitesurf**、**Obscura v0.2.7**、**Lightpanda 1.0.6** の 3エンジンは `w=4` 下でクラッシュやタブ競合なく **`isolated-context`**（`Target.createBrowserContext`）分離をサポートしましたが、直列実行と同じ OpenNG 互換性課題（`<tr>` 可視性、`p-datepicker`、`#sector`）で停止しました。
   - `w=4` ピーク RAM：**Lightpanda `229.5 MiB`**、**Obscura `314.2 MiB`**、**Cloudflare Kitesurf `1,279.0 MiB`**（`headless-shell w=4` の `1,022.9 MiB` より高い！）。**OxiBrowser（`17.6 MiB`）** は同様に `Browser.setDownloadBehavior` ハンドシェイクエラーで終了しました。
5. **CI 並列ワーカー設計ガイド：**
   - **2〜4 GiB CI コンテナ（PR ゲート）：** `playwright-recommended` + `workers: 4`（全ツリーピーク `~1.62 GiB`、`3.12×` 高速化）
   - **クロスブラウザ Nightly（Firefox / WebKit）：** `workers: 2`（全ツリーピーク `~1.67〜1.81 GiB`、`w=4/6` 比でメモリコスト半減）

---

## 用途別エンジン選定ガイド

| ユースケース | 推奨エンジン & ワーカー数 | 理由 |
| :--- | :--- | :--- |
| **日常の CI / PR E2E テスト（標準）** | `playwright-recommended` (`w=4`) | 100% 互換、並列負荷で**最速（`34.37 秒`）**・最高スループット（`20.9 テスト/分`）、**RAM コスト 43〜86% 削減**。 |
| **本番 Chrome との完全一致** | `google-chrome` (`w=2` または `w=4`) | 本番 Chrome と同一バイナリ構成。`w=4` で `39.66 秒`、全ツリーピーク `2.09 GiB`。 |
| **クロスブラウザ検証** | `playwright-firefox` + `playwright-webkit` (`w=2`) | `w=2` を超えると Gecko/WebKit は高速化が頭打ちになり RAM が 4 GiB 超へ膨らむため、Nightly は `w=2` が最適。 |
| **低 RAM Rust SPA 実験** | `moli-rust` (`w=1` / `w=2`) | `w=2` でわずか `302 MiB` ピーク RAM ながら 10/12 通過。`w=4/6` では安定性と `Duplicate target` の課題あり。 |
| **超軽量 HTML/DOM スクレイピング & 並列スモークテスト** | `lightpanda-zig` / `obscura-rust` (`w=4`) | `w=4` の分離コンテキスト対応かつピーク RAM `229〜314 MiB`。複雑な OpenNG/CSS Grid UI には不向き。 |

---

## クイックスタート（Docker Compose）

### 前提条件
- Docker & Docker Compose v2（Linux / macOS Apple Silicon または x86_64）

### 1. アプリケーションスタックの起動
```bash
docker compose up -d --build
```

| サービス | ローカル URL | 説明 |
| :--- | :--- | :--- |
| **Public UI** | http://localhost:4201 | 一般向け OpenNG 申請ポータル |
| **Corporate UI** | http://localhost:4202 | 企業向け審査・承認ダッシュボード |
| **Public API** | http://localhost:5001 | `.NET 10` Public Minimal API |
| **Corporate API** | http://localhost:5002 | `.NET 10` Corporate Minimal API |
| **PostgreSQL 16** | `localhost:5439` | 共有データベース（`portal_user` / `portal_pass` / `e2e_portal`） |

> **Corporate ポータル デモ認証情報：** `reviewer@corp.local` / `CorpPass123!`

### 2. 全 10ブラウザエンジンのベンチマーク実行
```bash
# 外部 Rust/Zig CDP ブラウザコンテナ 5種を起動
docker compose --profile e2e up -d --build obscura lightpanda kitesurf moli oxibrowser

# 全 10エンジンを順次実行し、リアルタイム RAM レポートを生成
docker compose --profile e2e run --rm --build e2e-runner
```

### 3. 特定エンジンのみ実行
```bash
docker compose --profile e2e run --rm \
  -e ONLY_ENGINES=playwright-recommended,google-chrome,moli-rust,kitesurf-cloudflare \
  e2e-runner
```

指定可能な `ONLY_ENGINES` の値：
`playwright-recommended`, `chromium-full`, `google-chrome`, `playwright-firefox`, `playwright-webkit`, `moli-rust`, `kitesurf-cloudflare`, `obscura-rust`, `lightpanda-zig`, `oxibrowser-rust`

### 4. 並列負荷 & スケーラビリティ・ベンチマーク実行（`w=1, 2, 4, 6` × 12 シナリオ）
```bash
# フルワークフロー対応 6エンジンを w=1,2,4,6 × 12 重量シナリオで実行 + 実験的 CDP 4エンジンを w=4 検証
docker compose --profile e2e run --rm --build \
  -e WORKER_PROFILES=1,2,4,6 \
  -e LOAD_SCENARIOS=12 \
  -e INCLUDE_CDP_PROBE=true \
  e2e-runner node run-parallel-benchmark.mjs

# 選択したエンジンのみカスタム負荷プロファイルで実行（例：24シナリオ、w=1,4）
docker compose --profile e2e run --rm \
  -e ONLY_ENGINES=playwright-recommended,google-chrome \
  -e WORKER_PROFILES=1,4 \
  -e LOAD_SCENARIOS=24 \
  e2e-runner node run-parallel-benchmark.mjs
```

出力ファイルはローカルの `e2e/reports/` に生成されます：
- `e2e/reports/comparison-report.{html,md,json}` — 10エンジン基本互換性 & RAM レポート
- `e2e/reports/parallel-load-report.{html,md,json}` — 並列負荷（`w=1,2,4,6`）スケーリング、`PSS/RSS`、CPU%、P95 レイテンシレポート
- `e2e/reports/<engine-id>/html/index.html` および `e2e/reports/parallel/<engine-id>-w<N>/html/index.html` — エンジン／ワーカー別 Playwright HTML レポート

最新クリーン実行のアーカイブは本リポジトリ内で直接参照できます：
- 10エンジン基本ベンチマーク：[`docs/comparison-report.md`](docs/comparison-report.md) · [`docs/comparison-report.html`](docs/comparison-report.html) · [`docs/comparison-report.json`](docs/comparison-report.json)
- 並列負荷ベンチマーク（`304` 回の重量実行）：[`docs/parallel-load-report.md`](docs/parallel-load-report.md) · [`docs/parallel-load-report.html`](docs/parallel-load-report.html) · [`docs/parallel-load-report.json`](docs/parallel-load-report.json)

---

## プロジェクト構成

```text
.
├── backend/
│   ├── Shared/                  # 共有モデル・DTO・PostgreSQL AppDbContext
│   ├── PublicApi/               # .NET 10 公開申請 API
│   └── CorporateApi/            # .NET 10 企業審査・承認 API
├── frontend/
│   ├── public-ui/               # Angular 22 + OpenNG (@openng/optimus-ui) Public Portal
│   └── corporate-ui/            # Angular 22 + OpenNG Corporate 管理ダッシュボード
├── browsers/
│   ├── moli/                    # Moli v1.1.28 (Rust + V8 + Stylo) カスタム Dockerfile
│   └── oxibrowser/              # OxiBrowser v0.28.0 (Pure Rust + boa_engine) ソースビルド Dockerfile
├── e2e/
│   ├── Dockerfile.playwright    # Playwright 1.65.1 + 組み込み 5エンジン（ARM64 Chrome 含む）
│   ├── run-benchmarks.mjs       # 10エンジン基本オーケストレーター + リアルタイム RSS & Docker Stats サンプラー
│   ├── run-parallel-benchmark.mjs # 並列負荷オーケストレーター（w=1..N、Linux PSS + RSS + CPU% + DB リセット）
│   ├── playwright.config.ts     # エンジン・スイート・ワーカー数別 Playwright 設定
│   └── tests/
│       ├── engine-fixture.ts    # 外部 CDP 接続 + 並列分離タブ保護
│       ├── workflow-helpers.ts  # 共通 OpenNG フォーム & Corporate 承認／却下ヘルパー
│       ├── application-workflow.spec.ts # 基本互換性 4シナリオ
│       └── parallel-load.spec.ts        # 12+ 重量フルライフサイクル並列負荷スイート
├── docs/
│   ├── comparison-report.{md,html,json}    # 10エンジン基本ベンチマークアーカイブ
│   ├── parallel-load-report.{md,html,json} # 10エンジン並列負荷ベンチマークアーカイブ (w=1,2,4,6)
│   └── screenshots/                        # エンジン別ビジュアル描画スクリーンショット
├── README*.md                   # 多言語ドキュメント (EN, TR, RU, ZH-CN, JA, DE)
├── docker-compose.yml           # 全 11サービスのオーケストレーション
└── LICENSE                      # MIT ライセンス
```
