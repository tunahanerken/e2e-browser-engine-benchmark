# E2E 浏览器引擎基准测试 — 10 款引擎 + 实时 RAM 成本

[![.NET 10](https://img.shields.io/badge/.NET-10.0-512BD4?logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/)
[![Angular 22](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)](https://angular.dev/)
[![OpenNG](https://img.shields.io/badge/UI-OpenNG%20Optimus%202.1-10B981)](https://www.npmjs.com/package/@openng/optimus-ui)
[![Playwright](https://img.shields.io/badge/Playwright-1.65.1-2EAD33?logo=playwright&logoColor=white)](https://playwright.dev/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

🌐 [English](README.md) | [Türkçe](README.tr.md) | [Русский](README.ru.md) | **简体中文** | [日本語](README.ja.md) | [Deutsch](README.de.md)

基于真实的企业级申请与审批工作流（**2× .NET 10 API + PostgreSQL 16 + 2× Angular 22 (`@openng/optimus-ui`)**），对 **10 款浏览器引擎**（5 款 Playwright 内置引擎 + 5 款新一代 Rust/Zig CDP 引擎）进行 **E2E 兼容性、执行耗时、视觉渲染质量与实时 RAM 成本（`MiB·s`）** 全面横向对比。

> **为什么要做这项基准测试？**  
> 一方面用于量化 Playwright 为 CI 环境默认推荐的 `chromium-headless-shell` 与完整版 Chromium、Google Chrome、Firefox、WebKit 之间真实的速度与内存差距；另一方面也将 Reddit/HN 和 Rust 生态中备受关注的新兴无头引擎（**Moli**、**Cloudflare Kitesurf**、**Obscura**、**Lightpanda** 以及纯 Rust 的 **OxiBrowser**）放到包含丰富交互组件（DateTimePicker、MultiSelect、AutoComplete、FileUpload、DataTable、Dialog）的 Angular/OpenNG 应用中同台竞技。

---

## 系统架构

```mermaid
flowchart LR
    subgraph App["应用技术栈 (Docker)"]
        PUI["Public UI<br/>Angular 22 + OpenNG<br/>:4201"] --> PAPI["Public API<br/>.NET 10 Minimal API<br/>:5001"]
        CUI["Corporate UI<br/>Angular 22 + OpenNG<br/>:4202"] --> CAPI["Corporate API<br/>.NET 10 Minimal API<br/>:5002"]
        PAPI --> DB[("PostgreSQL 16<br/>:5439")]
        CAPI --> DB
    end

    subgraph Runner["E2E 基准测试与遥测"]
        PW["e2e-runner<br/>Playwright 1.65.1<br/>+ 实时 RAM 采样器"]
        DS["/var/run/docker.sock<br/>(Docker Engine Stats API)"]
    end

    subgraph Builtin["5 款内置 Playwright 引擎 (RSS 采样)"]
        B1["chromium-headless-shell"]
        B2["Full Chromium"]
        B3["Google Chrome Stable"]
        B4["Firefox (Gecko)"]
        B5["WebKit (Safari)"]
    end

    subgraph External["5 个外部 Rust/Zig CDP 容器 (Docker Stats)"]
        E1["Moli v1.1.28<br/>Rust + V8 + Stylo (:9224)"]
        E2["Cloudflare Kitesurf<br/>Rust/Blitz + Stylo + V8 (:8787)"]
        E3["Obscura v0.2.7<br/>Rust + V8 (:9222)"]
        E4["Lightpanda 1.0.6<br/>Zig + V8 (:9223)"]
        E5["OxiBrowser v0.28.0<br/>100% 纯 Rust boa_engine (:9225)"]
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

## 10 款引擎基准测试结果

最近一次纯净运行时间：**`2026-11-28T22:20:09Z`**（Apple Silicon / Docker Desktop Linux ARM64，Playwright `1.65.1`）。  
完整报告：[Markdown 报告](docs/comparison-report.md) · [交互式 HTML 报告](docs/comparison-report.html) · [原始 JSON 数据](docs/comparison-report.json)

| # | 引擎 | 类别 | 结果 | 通过 | 耗时 | 空闲 RAM | 平均 RAM | 峰值 RAM | RAM 成本 (`MiB·s`) | 镜像大小 |
| :-: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | **Playwright 推荐** (`chromium-headless-shell` 159) | Playwright 内置（CI 默认） | ✅ PASS | **4/4** | 27,967 ms | — | **531.6 MiB** | **709.7 MiB** | **14,867 MiB·s** | `e2e-runner`（4.04 GB 共享） |
| 2 | **完整 Chromium** (`channel: chromium` 159) | Playwright 内置完整引擎 | ✅ PASS | **4/4** | 24,655 ms | — | 1,020.9 MiB | 1,203.0 MiB | 25,170 MiB·s | `e2e-runner`（共享） |
| 3 | **Google Chrome Stable** (`channel: chrome` 158 ARM64) | 官方 Chrome (.deb) | ✅ PASS | **4/4** | **21,114 ms** | — | 1,091.8 MiB | 1,236.7 MiB | 23,052 MiB·s | `e2e-runner`（共享） |
| 4 | **Playwright Firefox** (Gecko 159.0) | 非 Chromium 完整引擎 | ✅ PASS | **4/4** | 25,359 ms | — | 948.4 MiB | 1,212.2 MiB | 24,050 MiB·s | `e2e-runner`（共享） |
| 5 | **Playwright WebKit** (Safari 27.2) | 非 Chromium 完整引擎 | ✅ PASS | **4/4** | 33,427 ms | — | 779.3 MiB | 1,234.1 MiB | 26,050 MiB·s | `e2e-runner`（共享） |
| 6 | **Moli v1.1.28** (`--realtime`, Rust + V8 + Stylo) | Rust + V8 CDP 替代引擎 | ⚠️ PARTIAL | **3/4**[^moli] | 32,663 ms | 12.3 MiB | 82.2 MiB | 163.8 MiB | **2,685 MiB·s** | 330 MB |
| 7 | **Cloudflare Kitesurf** (`2026.11.12`, Rust / Blitz + Stylo) | Cloudflare Rust/WASM CDP | ⚠️ PARTIAL | 2/4 | 47,025 ms | 362.8 MiB | 684.2 MiB | 838.6 MiB | 32,175 MiB·s | 480 MB |
| 8 | **Obscura v0.2.7** (Rust + V8 Headless) | Rust + V8 CDP 替代引擎 | ⚠️ PARTIAL | 2/4 | 34,013 ms | 3.7 MiB | 68.7 MiB | 79.8 MiB | 2,337 MiB·s | 370 MB |
| 9 | **Lightpanda 1.0.6** (Zig + V8 Headless) | Zig + V8 CDP 替代引擎 | ⚠️ PARTIAL | 2/4 | 54,978 ms | **2.9 MiB** | 49.2 MiB | 59.8 MiB | 2,705 MiB·s | **243 MB** |
| 10 | **OxiBrowser v0.28.0** (100% 纯 Rust, `boa_engine`) | 无 V8 纯 Rust CDP | ⚠️ PARTIAL | 1/4 | 2,013 ms | 8.8 MiB | **9.6 MiB** | **10.4 MiB** | **19 MiB·s** | 254 MB |

[^moli]: **Moli v1.1.28** 在单独隔离运行时取得了 **4/4 PASS（`21.6 秒`）**。在 10 款引擎的连续测试中，它于 `11.66 秒`内完整通过了测试 4（提交申请 + 企业端驳回 + 公共端状态校验），但在测试 3 中由于滚动过程中隐私协议勾选框（KVKK）点击未触发而超时。

---

## RAM 测量方法论

仅看峰值内存（Peak RAM）容易产生误导：执行更快的引擎即便短时间占用更高内存，从整体内存预留时间来看可能反而更省成本。因此，本测试为每款引擎同时记录四项指标：

- **空闲 RAM（Idle）：** 测试开始前外部 CDP 容器的基础内存占用。
- **平均 RAM（Avg）：** 整个测试运行期间所有采样点的算术平均值。
- **峰值 RAM（Peak）：** 测试运行期间测得的最高瞬时内存。
- **RAM 成本（`MiB·s`）：** `平均 RAM (MiB) × 总耗时 (s)` —— 用于直接对比 CI 容器中的“内存-秒”（memory-seconds）成本。

采集来源（[`e2e/run-benchmarks.mjs`](e2e/run-benchmarks.mjs)）：
1. **本地 Playwright 引擎（`linux-proc-rss:browser-subprocesses`）：** 每 `250 ms` 扫描一次由 Playwright 启动的完整子进程树，排除 `node`、`npm`、`npx`、`sh`、`bash`、`dash`、`ps`，仅累加真实浏览器进程（`chrome-headless-shell`、`chrome`、`firefox`、`Isolated Web Co`、`WPEWebProcess`、`WPENetworkProcess` 等）的 `RSS`。
2. **外部 CDP 容器（`docker-stats`）：** 每 `350 ms` 通过只读挂载的 `/var/run/docker.sock` 调用 Docker Engine API（`GET /containers/<name>/stats?stream=false&one-shot=true`），记录 `memory_stats.usage - inactive_file`。

---

## 核心技术发现

### 1. Playwright 内置引擎：为何推荐 `chromium-headless-shell`？
全部 5 款内置引擎（**`playwright-recommended`**、**`chromium-full`**、**`google-chrome`**、**`playwright-firefox`**、**`playwright-webkit`**）均以 **4/4 PASS** 顺利通过 4 个核心场景。实时内存遥测清晰印证了 Playwright 的 CI 推荐策略：

- **Google Chrome Stable** 是单次运行中最快的全兼容引擎（**`21.1 秒`**），但峰值内存高达 **`1,236.7 MiB`**。
- **`chromium-headless-shell`** 在同样 4/4 全通过的前提下，仅占用 **`709.7 MiB` 峰值 RAM** 与 **`14,867 MiB·s`** 内存成本，相比完整 Chromium（`25,170 MiB·s`）、Chrome（`23,052 MiB·s`）、Firefox（`24,050 MiB·s`）和 WebKit（`26,050 MiB·s`）**降低了 35–45% 的 RAM 成本**。

### 2. Moli v1.1.28（`Rust + V8 + Stylo`）—— 能力最强的非 Chromium 替代引擎
- 在 5 款替代引擎中，**唯一能端到端填完 Angular + OpenNG 表单、上传附件、登录企业后台作出驳回决定并回到公共门户校验结果的引擎**（测试 4 耗时 `11.66 秒`，单引擎隔离运行 `4/4` 耗时 `21.6 秒`）。
- 相比 Chrome，实现了 **~7.5× 更低的峰值 RAM**（`163.8 MiB` vs `1,236.7 MiB`）和 **~8.5× 更低的 RAM 成本**（`2,685 MiB·s` vs `23,052 MiB·s`）。
- **Docker 配置要点：** 动态 Angular/SPA 交互必须使用 **`--realtime`** 标志而非 `--layout`；其 CDP HTTP 端点的 `Host` 请求头只接受 IPv4 字面量而非容器名（已在 [`e2e/tests/engine-fixture.ts`](e2e/tests/engine-fixture.ts) 中通过 `dns.lookup()` 解决）；此外需安装 `libfontconfig1` 以正常渲染字体（[`browsers/moli/Dockerfile`](browsers/moli/Dockerfile)）。

### 3. Cloudflare Kitesurf（`Rust / Blitz + Stylo + V8`）—— Chrome 级渲染，仅受阻于 `<tr>`
- 成功填写公共表单中的**全部 15 个 OpenNG 组件**（含 `DateTimePicker` 与 `FileUpload`）并写入 PostgreSQL，随后登录企业后台并正确筛选出申请记录。
- 唯一卡点在于 Playwright 的 `expect(getByTestId('row-...')).toBeVisible()` 断言：Blitz 布局引擎对 `display: table-row`（`<tr>`）节点返回空的盒模型几何尺寸，导致 Playwright 判定该行不可见（`hidden`）。
- 受 `workerd` 运行时影响，其**空闲内存达 `362.8 MiB`**、**峰值 RAM 达 `838.6 MiB`**、成本高达 **`32,175 MiB·s`**，出乎意料地甚至比 `chromium-headless-shell` 更重。

### 4. Obscura v0.2.7（`Rust + V8`）
- 资源占用极低：**空闲 `3.7 MiB` / 峰值 `79.8 MiB` RAM**、成本仅 **`2,337 MiB·s`**；能够干净地处理 OpenNG 的 `Select`、`AutoComplete` 和 `MultiSelect` 组件。
- 在日期时间选择步骤超时，原因是 OpenNG `p-datepicker` 弹层未能在 DOM 中打开；此外容器内置字体集缺少 `₺` 货币符号字形。
- **Docker 配置要点：** 需要至少 32 字节的 `OBSCURA_CDP_TOKEN`，并添加 `--allow-private-network` 以访问 Docker 内部网络。

### 5. Lightpanda 1.0.6（`Zig + V8`）
- 拥有全场最低基础占用：**`2.9 MiB` 空闲 RAM**、**`59.8 MiB` 峰值 RAM**、**`243 MB` 镜像体积**，并在测试 2 中跑出全部 10 款引擎里**最快的页面加载与校验耗时（`852 ms`）**。
- 其极简 CSS 布局引擎将 OpenNG Aura 主题的 CSS Grid/Flex 规则压缩成了单字符宽的竖列，导致 `#sector`（`AutoComplete`）无法交互。非常适合网页抓取与轻量 DOM 自动化，但尚不足以支撑复杂 SPA 组件库。
- **Docker 配置要点：** `--advertise-host lightpanda --remote-allow-origins * --cdp-max-message-size 10485760`。

### 6. OxiBrowser v0.28.0（`100% 纯 Rust + boa_engine`，无 V8）
- 不依赖 V8，仅消耗 **`8.8 MiB` 空闲 / `10.4 MiB` 峰值 RAM**（在 [`browsers/oxibrowser/Dockerfile`](browsers/oxibrowser/Dockerfile) 中从源码编译）。
- 虽然成功建立 WebSocket 连接，但在 Playwright `connectOverCDP` 初始握手阶段因 **`Protocol error (Browser.setDownloadBehavior): Browser.setDownloadBehavior not implemented`** 中断。值得关注其原生 CDP/WebSocket 自动化潜力，但 Playwright CDP 兼容仍处早期阶段。

---

## 视觉渲染对比

以下真实测试截图展示了各替代引擎对同一套 Angular 22 + OpenNG Aura 界面的实际渲染效果：

### Cloudflare Kitesurf — 企业评审列表
填完全部 15 个 OpenNG 组件、登录企业后台并筛选 `APP-2026-9C2CDA` 记录后的渲染效果（`₺` 符号、5 星评分以及 `ACİL`、`Beklemede` 标签均达到 Chrome 级水准，仅缺少 `<tr>` 可见性几何信息）：

![Cloudflare Kitesurf 企业表格渲染](docs/screenshots/kitesurf-corporate-table.png)

### Moli v1.1.28 (`--realtime`) — 公共申请表单
Stylo + V8 完整渲染了 `DateTimePicker`（`18.12.2026 11:30`）、`DatePicker`（`25.06.2027`）、`InputNumber`（`₺480.000,00`）、`Slider`（`80/100`）、`Rating`（`5/5`）、`ToggleSwitch`、`RadioButton`、`Textarea` 和 `FileUpload`（`sample-document.txt`）：

![Moli v1.1.28 公共申请表单](docs/screenshots/moli-public-form.png)

### Obscura v0.2.7 — 公共申请表单
`Select`、`AutoComplete` 和 `MultiSelect`（`3 items selected`）渲染正常；预算输入框缺少 `₺` 字形（`□350.000,00`），且由于 `p-datepicker` 弹层无法打开，流程停在日期选择步骤：

![Obscura v0.2.7 公共申请表单](docs/screenshots/obscura-public-form.png)

### Lightpanda 1.0.6 — 极简 CSS 布局影响
由于极简 CSS 引擎的限制，OpenNG Aura 的 Grid/Flex 布局坍塌，下拉选项文本被折行成单字符竖排：

![Lightpanda 1.0.6 公共申请表单](docs/screenshots/lightpanda-public-form.png)

---

## 被测应用与 OpenNG 组件覆盖范围

业务流程横跨两个独立门户：任何用户均可在 **Public Portal** 提交新的项目/资助申请；授权审核员在 **Corporate Portal** 查看并**批准（Approve）**或**驳回（Reject）**申请；随后申请人在 Public Portal 通过追踪码实时核验审核结果。

- **后端（`.NET 10` + `EF Core 10` + `PostgreSQL 16`）：**
  - `PublicApi`（`:5001`）：提交申请（`POST /api/applications`）、上传附件（`POST /api/applications/{id}/attachment`）、按追踪码查询状态、统计概览。
  - `CorporateApi`（`:5002`）：演示登录（`POST /api/auth/login`）、条件筛选申请列表、提交审批决定（`POST /api/review/applications/{id}/decision` — 批准/驳回）。
  - 共享 `AppDbContext` 在启动时借助 PostgreSQL `pg_advisory_lock` 无竞态地写入示例种子数据。
- **前端（`Angular 22` + `@openng/optimus-ui@2.1.0` + `@openng/icons@1.0.0`）：**
  - **Public UI（`:4201`）：** `InputText`、`InputMask`（电话）、可搜索 `Select`、城市 `Select`、`AutoComplete`、`MultiSelect`、`DatePicker`（含 `showTime` 日期时间与纯日期）、`InputNumber`（TRY 货币）、`Slider`、`Rating`、`ToggleSwitch`、`RadioButton`、`Textarea`、`FileUpload`、`Checkbox`、`Tabs`、`Tag`、`Toast`。
  - **Corporate UI（`:4202`）：** `Password`、`InputText`、`Select`、`ToggleSwitch`、`Table`、`Dialog`、`Button`、`Tag`、`Toast`。
- **4 个核心 E2E 测试场景（[`e2e/tests/application-workflow.spec.ts`](e2e/tests/application-workflow.spec.ts)）：**
  1. `.NET 10` PublicApi + CorporateApi 健康检查与认证契约
  2. Public UI 前端表单校验与无障碍（a11y）反馈
  3. 完整 OpenNG 表单 + 文件上传 → 企业端**批准** → 公共端状态核验
  4. 公共端提交申请 → 企业端**驳回** → 公共端状态核验

---

## 并发负载与可扩展性基准测试（`w=1, 2, 4, 6` × 12 个重型场景）

单 Worker（`w=1`）结果只能体现基础兼容性，而真实 CI 流水线普遍并发运行测试。在并发负载基准测试中，每款引擎都在 **12 个互不相同的完整端到端生命周期**（15 个 OpenNG 组件 + 文件上传 + 企业端登录 [Reviewer & Admin] + 表格筛选 + 批准/驳回弹窗 + 公共端追踪核验）上以 **`w=1`、`w=2`、`w=4`、`w=6`** 并发配置接受压力测试，累计完成 **304 次重型 E2E 运行**（`10 vCPU` / `7.75 GiB RAM` Docker VM ARM64，每次运行前将 PostgreSQL 重置为 2 条种子记录）。

完整并发负载报告：[Markdown 报告](docs/parallel-load-report.md) · [交互式 HTML 报告](docs/parallel-load-report.html) · [原始 JSON 数据](docs/parallel-load-report.json)

### 6 款完整工作流引擎 — 并发扩展汇总

> **为什么使用 `PSS`（Proportional Set Size）？** 在多 Worker 并发下，直接累加原始 `RSS` 会把各浏览器进程共享的 `.so` 动态库重复计入，使报告内存虚高 2.5–3.4×（例如 `google-chrome w=6` 的原始 `RSS` 为 `6,983.7 MiB`，而真实物理内存 `PSS` 仅为 `2,032.8 MiB`）。下表对本地引擎采用 **`Linux PSS (/proc/<pid>/smaps_rollup)`**、对外部 CDP 容器采用 **Docker cgroup (`usage - inactive_file`)**，确保物理 RAM 的公平对齐比较。

| 引擎 | 通过 (`w=1→6`) | `w=1` 耗时 | 最快耗时 (加速比) | 吞吐量 (峰值) | 峰值物理 RAM (`w=4` / `w=6`) | 整棵进程树峰值 (`w=4` / `w=6`) | RAM 成本 (`w=1` → `w=4` → `w=6`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Playwright 推荐** (`chromium-headless-shell`) | **48/48** ✅ | 107.33 秒 | **34.37 秒** (`w=4`, **3.12×**) | **20.9 测试/分钟** | **1,022.9** / 1,404.3 MiB | **1,619.7** / 2,254.6 MiB | `35,183` → **`26,065`** → `37,046 MiB·s` |
| **完整 Chromium** (`channel: chromium`) | **48/48** ✅ | 118.27 秒 | 39.14 秒 (`w=4`, 3.02×) | 18.4 测试/分钟 | 1,459.6 / 2,122.8 MiB | 2,074.6 / 2,971.0 MiB | `58,177` → `44,556` → `63,780 MiB·s` |
| **Google Chrome Stable** (`channel: chrome`) | **48/48** ✅ | 111.41 秒 | 39.66 秒 (`w=4`, 2.81×) | 18.1 测试/分钟 | 1,510.2 / 2,032.8 MiB | 2,094.5 / 2,840.4 MiB | `56,126` → `45,906` → `63,493 MiB·s` |
| **Playwright Firefox** (Gecko) | **48/48** ✅ | 126.16 秒 | 63.08 秒 (`w=6`, 2.00×) | 11.4 测试/分钟 | 2,368.7 / 3,362.6 MiB | 2,967.8 / **4,240.2 MiB** | `83,646` → `125,586` → `159,512 MiB·s` |
| **Playwright WebKit** (Safari) | **48/48** ✅ | 158.50 秒 | 82.87 秒 (`w=6`, 1.91×) | 8.7 测试/分钟 | 2,609.7 / **3,478.3 MiB** | 3,235.2 / **4,326.6 MiB** | `94,659` → `134,521` → `187,363 MiB·s` |
| **Moli v1.1.28** (`--realtime`, Rust + V8) | 22/48 ⚠️[^moli-par] | 172.90 秒 | 69.04 秒 (`w=2`, 10/12) | 8.7 测试/分钟 | 443.8 / **552.4 MiB** | — (CDP 容器) | `30,120` → `16,153` → `16,513 MiB·s` |

[^moli-par]: **Moli v1.1.28** 在 `w=2` 下以仅 `302.0 MiB` 峰值 RAM 跑出了亮眼的 `10/12 PASS`，但在 `w=4` 时降至 `6/12`、`w=6` 时降至 `1/12`，在高并发下出现了 **`Error: Duplicate target`** 的 CDP 目标冲突。

### 并发负载测试的 5 项关键 CI 结论

1. **并发负载下榜首易主 —— `chromium-headless-shell` 既最快又最省钱：** 单线程时 `google-chrome` 略微领先，但在 12 场景并发负载（`w=4`）下，**`chromium-headless-shell`（`34.37 秒`，`20.9 测试/分钟`）**反超 `google-chrome`（`39.66 秒`）和 `chromium-full`（`39.14 秒`）达 **13–15%**；同时 **RAM 成本降低 43%（`26,065` vs `45,906 MiB·s`）**，总内存-秒成本甚至比其自身 `w=1` 串行运行还要便宜 **26%**。
2. **Chromium 家族的拐点在 `w=4`：** `headless-shell`、`chromium-full` 和 `google-chrome` 三者均在 **`w=4`** 达到速度极值（峰值 CPU `817–861%`）。继续拉到 **`w=6`** 时 10 vCPU 完全饱和（峰值 CPU `954–963%`），总耗时不仅没有缩短（`headless-shell` 反而从 `34.37 秒` 退化到 `36.24 秒`），单个测试 P95 延迟从 `11.5 秒` 飙升至 `19.6 秒`，RAM 成本暴涨 **+42%**。
3. **Firefox 与 WebKit 并发下内存剧烈膨胀（4 GiB CI Runner 存在 OOM 风险）：** Gecko 和 WebKit 在 `w=6` 时仅获得 `1.91–2.00×` 加速（并发效率仅 `32–33%`），但整棵进程树内存却攀升至 **4.24–4.33 GiB**，突破了标准 4 GiB CI 容器上限。其 RAM 成本高达 `headless-shell w=4` 的 **6.1×（Firefox）**与 **7.2×（WebKit）**。跨浏览器夜间回归（Nightly）建议将 Firefox/WebKit 限制在 **`w=2`**。
4. **实验性外部 CDP 引擎（`w=4` 并发会话探测）：**
   - **Cloudflare Kitesurf**、**Obscura v0.2.7** 和 **Lightpanda 1.0.6** 在 `w=4` 下均无崩溃、无标签页冲突地支持了 **`isolated-context`**（`Target.createBrowserContext`）隔离，但同样止步于串行运行中遇到的 OpenNG 兼容性障碍（`<tr>` 可见性、`p-datepicker`、`#sector`）。
   - `w=4` 峰值 RAM：**Lightpanda `229.5 MiB`**、**Obscura `314.2 MiB`**、**Cloudflare Kitesurf `1,279.0 MiB`**（甚至高于 `headless-shell w=4` 的 `1,022.9 MiB`！）。**OxiBrowser（`17.6 MiB`）**则再次在 `Browser.setDownloadBehavior` 握手错误处中止。
5. **CI 并发 Worker 配置指南：**
   - **2–4 GiB CI 容器（PR 门禁）：** `playwright-recommended` + `workers: 4`（整棵进程树峰值 `~1.62 GiB`，`3.12×` 加速）
   - **跨浏览器夜间测试（Firefox / WebKit）：** `workers: 2`（整棵进程树峰值 `~1.67–1.81 GiB`，内存成本仅为 `w=4/6` 的一半）

---

## 引擎选型建议

| 使用场景 | 推荐引擎与 Worker 数 | 原因 |
| :--- | :--- | :--- |
| **日常 CI / PR E2E 测试（默认）** | `playwright-recommended` (`w=4`) | 100% 兼容、并发负载下**最快（`34.37 秒`）**、吞吐量最高（`20.9 测试/分钟`），且 **RAM 成本降低 43–86%**。 |
| **生产级 Chrome 严格一致** | `google-chrome` (`w=2` 或 `w=4`) | 与正式版 Chrome 完全一致；`w=4` 下耗时 `39.66 秒`，整棵进程树峰值 `2.09 GiB`。 |
| **跨浏览器兼容性验证** | `playwright-firefox` + `playwright-webkit` (`w=2`) | 超过 `w=2` 后 Gecko/WebKit 加速趋于平缓而内存飙升至 4+ GiB，夜间流水线以 `w=2` 最优。 |
| **低内存 Rust SPA 探索实验** | `moli-rust` (`w=1` / `w=2`) | `w=2` 下仅需 `302 MiB` 峰值 RAM 即可通过 10/12；`w=4/6` 高并发下仍有稳定性与 `Duplicate target` 问题。 |
| **超轻量 HTML/DOM 抓取与并发冒烟测试** | `lightpanda-zig` / `obscura-rust` (`w=4`) | 支持 `w=4` 隔离上下文且峰值 RAM 仅 `229–314 MiB`；但不适用于复杂的 OpenNG/CSS Grid 界面。 |

---

## 快速开始（Docker Compose）

### 环境要求
- Docker 与 Docker Compose v2（Linux / macOS Apple Silicon 或 x86_64）

### 1. 启动应用技术栈
```bash
docker compose up -d --build
```

| 服务 | 本地地址 | 说明 |
| :--- | :--- | :--- |
| **Public UI** | http://localhost:4201 | 面向公众的 OpenNG 申请门户 |
| **Corporate UI** | http://localhost:4202 | 企业端评审与审批控制台 |
| **Public API** | http://localhost:5001 | `.NET 10` Public Minimal API |
| **Corporate API** | http://localhost:5002 | `.NET 10` Corporate Minimal API |
| **PostgreSQL 16** | `localhost:5439` | 共享数据库（`portal_user` / `portal_pass` / `e2e_portal`） |

> **企业后台演示账号：** `reviewer@corp.local` / `CorpPass123!`

### 2. 运行全部 10 款浏览器引擎基准测试
```bash
# 启动 5 个外部 Rust/Zig CDP 浏览器容器
docker compose --profile e2e up -d --build obscura lightpanda kitesurf moli oxibrowser

# 依次运行全部 10 款引擎并生成实时 RAM 报告
docker compose --profile e2e run --rm --build e2e-runner
```

### 3. 仅运行指定引擎
```bash
docker compose --profile e2e run --rm \
  -e ONLY_ENGINES=playwright-recommended,google-chrome,moli-rust,kitesurf-cloudflare \
  e2e-runner
```

可用的 `ONLY_ENGINES` 取值：
`playwright-recommended`、`chromium-full`、`google-chrome`、`playwright-firefox`、`playwright-webkit`、`moli-rust`、`kitesurf-cloudflare`、`obscura-rust`、`lightpanda-zig`、`oxibrowser-rust`。

### 4. 运行并发负载与可扩展性基准测试（`w=1, 2, 4, 6` × 12 场景）
```bash
# 以 w=1,2,4,6 × 12 重型场景运行 6 款完整引擎，并对 4 款实验性 CDP 引擎执行 w=4 探测
docker compose --profile e2e run --rm --build \
  -e WORKER_PROFILES=1,2,4,6 \
  -e LOAD_SCENARIOS=12 \
  -e INCLUDE_CDP_PROBE=true \
  e2e-runner node run-parallel-benchmark.mjs

# 仅对选定引擎运行自定义负载配置（例如 24 场景、w=1,4）
docker compose --profile e2e run --rm \
  -e ONLY_ENGINES=playwright-recommended,google-chrome \
  -e WORKER_PROFILES=1,4 \
  -e LOAD_SCENARIOS=24 \
  e2e-runner node run-parallel-benchmark.mjs
```

测试产物会写入本地 `e2e/reports/` 目录：
- `e2e/reports/comparison-report.{html,md,json}` — 10 款引擎基础兼容性与 RAM 报告
- `e2e/reports/parallel-load-report.{html,md,json}` — 并发负载（`w=1,2,4,6`）扩展性、`PSS/RSS`、CPU% 与 P95 延迟报告
- `e2e/reports/<engine-id>/html/index.html` 与 `e2e/reports/parallel/<engine-id>-w<N>/html/index.html` — 按引擎/Worker 维度生成的 Playwright HTML 报告

本仓库已直接归档最近一次纯净运行的完整报告：
- 10 款引擎基础基准测试：[`docs/comparison-report.md`](docs/comparison-report.md) · [`docs/comparison-report.html`](docs/comparison-report.html) · [`docs/comparison-report.json`](docs/comparison-report.json)
- 并发负载基准测试（`304` 次重型运行）：[`docs/parallel-load-report.md`](docs/parallel-load-report.md) · [`docs/parallel-load-report.html`](docs/parallel-load-report.html) · [`docs/parallel-load-report.json`](docs/parallel-load-report.json)

---

## 项目结构

```text
.
├── backend/
│   ├── Shared/                  # 共享模型、DTO 与 PostgreSQL AppDbContext
│   ├── PublicApi/               # .NET 10 公共申请 API
│   └── CorporateApi/            # .NET 10 企业评审与审批 API
├── frontend/
│   ├── public-ui/               # Angular 22 + OpenNG (@openng/optimus-ui) Public Portal
│   └── corporate-ui/            # Angular 22 + OpenNG 企业管理后台
├── browsers/
│   ├── moli/                    # Moli v1.1.28 (Rust + V8 + Stylo) 自定义 Dockerfile
│   └── oxibrowser/              # OxiBrowser v0.28.0 (纯 Rust + boa_engine) 源码构建 Dockerfile
├── e2e/
│   ├── Dockerfile.playwright    # Playwright 1.65.1 + 5 款内置引擎（含 ARM64 Chrome）
│   ├── run-benchmarks.mjs       # 10 引擎基础编排器 + 实时 RSS 与 Docker Stats RAM 采样器
│   ├── run-parallel-benchmark.mjs # 并发负载编排器（w=1..N、Linux PSS + RSS + CPU% + 数据库重置）
│   ├── playwright.config.ts     # 按引擎、套件与 Worker 数量动态配置的 Playwright 配置
│   └── tests/
│       ├── engine-fixture.ts    # 外部 CDP 连接与并发隔离标签页保护
│       ├── workflow-helpers.ts  # 共享 OpenNG 表单与企业审批辅助函数
│       ├── application-workflow.spec.ts # 4 个基础兼容性测试场景
│       └── parallel-load.spec.ts        # 12+ 重型完整生命周期并发负载测试集
├── docs/
│   ├── comparison-report.{md,html,json}    # 10 引擎基础基准测试归档
│   ├── parallel-load-report.{md,html,json} # 10 引擎并发负载基准测试归档 (w=1,2,4,6)
│   └── screenshots/                        # 各引擎视觉渲染截图
├── README*.md                   # 多语言文档 (EN, TR, RU, ZH-CN, JA, DE)
├── docker-compose.yml           # 全部 11 个服务的容器编排
└── LICENSE                      # MIT 许可证
```
