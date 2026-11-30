import { spawn, execFile } from 'node:child_process';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const REPORTS_ROOT = '/work/reports';
const DOCKER_SOCK = '/var/run/docker.sock';
const PUBLIC_API_URL = process.env.PUBLIC_API_URL || 'http://public-api:8080';
const CORPORATE_API_URL = process.env.CORPORATE_API_URL || 'http://corporate-api:8080';
const PUBLIC_UI_URL = process.env.PUBLIC_UI_URL || 'http://public-ui';
const CORPORATE_UI_URL = process.env.CORPORATE_UI_URL || 'http://corporate-ui';
const CORPORATE_ADMIN_TOKEN = process.env.CORPORATE_ADMIN_TOKEN || 'corp-token-admin-2026';

const OBSCURA_HTTP_URL = process.env.OBSCURA_HTTP_URL || 'http://obscura:9222';
const OBSCURA_CDP_TOKEN =
  process.env.OBSCURA_CDP_TOKEN ||
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
const LIGHTPANDA_HTTP_URL = process.env.LIGHTPANDA_HTTP_URL || 'http://lightpanda:9222';
const KITESURF_HTTP_URL = process.env.KITESURF_HTTP_URL || 'http://kitesurf:8787';
const MOLI_HTTP_URL = process.env.MOLI_HTTP_URL || 'http://moli:9222';
const OXIBROWSER_HTTP_URL = process.env.OXIBROWSER_HTTP_URL || 'http://oxibrowser:9222';

const RUNNER_PROC_REGEX = /^(node|npm|npx|sh|bash|dash|ps)$/i;
const BROWSER_PROC_REGEX =
  /(chrome|chromium|headless_shell|firefox|webkit|WebKit|WPE|MiniBrowser|Isolated|Web Content|crashpad|nacl)/i;

const SEED_TRACKING_CODES = new Set(['APP-2026-SEED01', 'APP-2026-SEED02']);

const ALL_ENGINES = [
  {
    id: 'playwright-recommended',
    label: 'Playwright Önerilen (chromium-headless-shell)',
    shortLabel: 'headless-shell',
    category: 'Playwright Built-in (Recommended CI)',
    description: 'Playwright varsayılan hafif headless kabuğu (Chrome for Testing headless-shell)',
    memoryMode: 'local-proc',
    defaultMatrix: true
  },
  {
    id: 'chromium-full',
    label: 'Tam Chromium (channel: chromium)',
    shortLabel: 'chromium-full',
    category: 'Playwright Bundled Full Engine',
    description: 'Tam Chromium motoru, headed tarayıcı ile aynı modern rendering pipeline',
    memoryMode: 'local-proc',
    defaultMatrix: true
  },
  {
    id: 'google-chrome',
    label: 'Google Chrome Stable (channel: chrome)',
    shortLabel: 'google-chrome',
    category: 'Official Branded Chrome (ARM64)',
    description: 'Resmi Google Chrome Stable (son kullanıcı tarayıcısı birebir eşleniği)',
    memoryMode: 'local-proc',
    defaultMatrix: true
  },
  {
    id: 'playwright-firefox',
    label: 'Playwright Firefox (Gecko)',
    shortLabel: 'firefox',
    category: 'Non-Chromium Full Engine (Playwright)',
    description: 'Playwright paketli Mozilla Firefox / Gecko motoru',
    memoryMode: 'local-proc',
    defaultMatrix: true
  },
  {
    id: 'playwright-webkit',
    label: 'Playwright WebKit (Safari Engine)',
    shortLabel: 'webkit',
    category: 'Non-Chromium Full Engine (Playwright)',
    description: 'Playwright paketli Apple WebKit motoru',
    memoryMode: 'local-proc',
    defaultMatrix: true
  },
  {
    id: 'moli-rust',
    label: 'Moli v1.1.28 (Rust + V8 + Stylo --realtime)',
    shortLabel: 'moli-rust',
    category: 'Rust + V8 Alternative (CDP)',
    description: 'Rust + V8 + html5ever + Servo Stylo, dinamik --realtime layout ile CDP sunucusu',
    memoryMode: 'docker-container',
    containerName: 'e2e-moli',
    defaultMatrix: true
  },
  {
    id: 'kitesurf-cloudflare',
    label: 'Cloudflare Kitesurf (Rust / Blitz + Stylo)',
    shortLabel: 'kitesurf',
    category: 'Cloudflare Rust/WASM Alternative (CDP)',
    description: 'Cloudflare açık kaynak hafif tarayıcı motoru (Blitz layout + Stylo CSS + V8)',
    memoryMode: 'docker-container',
    containerName: 'e2e-kitesurf',
    defaultMatrix: false
  },
  {
    id: 'obscura-rust',
    label: 'Obscura v0.2.7 (Rust + V8 Headless)',
    shortLabel: 'obscura',
    category: 'Rust + V8 Alternative (CDP)',
    description: 'Rust + V8 ile yazılmış hafif headless browser, Playwright connectOverCDP üzerinden',
    memoryMode: 'docker-container',
    containerName: 'e2e-obscura',
    defaultMatrix: false
  },
  {
    id: 'lightpanda-zig',
    label: 'Lightpanda 1.0.6 (Zig + V8 Headless)',
    shortLabel: 'lightpanda',
    category: 'Zig + V8 Alternative (CDP)',
    description: 'Zig + V8 ile yazılmış, minimal layout/grafik pipeline ultra-hafif CDP tarayıcı',
    memoryMode: 'docker-container',
    containerName: 'e2e-lightpanda',
    defaultMatrix: false
  },
  {
    id: 'oxibrowser-rust',
    label: 'OxiBrowser v0.28.0 (%100 Saf Rust, boa_engine)',
    shortLabel: 'oxibrowser',
    category: 'Pure Rust Alternative (No V8, CDP)',
    description: 'V8 olmadan %100 saf Rust (boa_engine JS + html5ever + Stylo/Taffy) CDP tarayıcı',
    memoryMode: 'docker-container',
    containerName: 'e2e-oxibrowser',
    defaultMatrix: false
  }
];

function round1(n) {
  return Math.round(n * 10) / 10;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function percentile(values, p) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Math.round(sorted[idx]);
}

function readLocalCgroupCpuUs() {
  try {
    const stat = fs.readFileSync('/sys/fs/cgroup/cpu.stat', 'utf-8');
    const match = stat.match(/^usage_usec\s+(\d+)/m);
    if (match) return Number(match[1]);
  } catch {
    // try cgroup v1 below
  }
  try {
    const ns = Number(fs.readFileSync('/sys/fs/cgroup/cpu/cpuacct.usage', 'utf-8').trim());
    if (!Number.isNaN(ns)) return Math.floor(ns / 1000);
  } catch {
    // unavailable
  }
  return null;
}

function readPidPssKb(pid) {
  try {
    const text = fs.readFileSync(`/proc/${pid}/smaps_rollup`, 'utf-8');
    const match = text.match(/^Pss:\s+(\d+)\s+kB/m);
    if (match) {
      return Number(match[1]);
    }
  } catch {
    // process may have exited or smaps_rollup unsupported
  }
  return null;
}

function getDockerContainerStats(containerName) {
  if (!fs.existsSync(DOCKER_SOCK)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    const req = http.request(
      {
        socketPath: DOCKER_SOCK,
        path: `/containers/${encodeURIComponent(containerName)}/stats?stream=false&one-shot=true`,
        method: 'GET',
        timeout: 4000
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          if (res.statusCode !== 200) {
            resolve(null);
            return;
          }
          try {
            const parsed = JSON.parse(data);
            const usage = parsed.memory_stats?.usage ?? 0;
            const stats = parsed.memory_stats?.stats ?? {};
            const cache = stats.inactive_file ?? stats.total_inactive_file ?? stats.cache ?? 0;
            const usedBytes = Math.max(0, usage - cache);
            const cpuTotalNs = parsed.cpu_stats?.cpu_usage?.total_usage ?? null;
            resolve({
              memMb: round1(usedBytes / (1024 * 1024)),
              cpuTotalNs,
              tsMs: performance.now()
            });
          } catch {
            resolve(null);
          }
        });
      }
    );
    req.on('error', () => resolve(null));
    req.on('timeout', () => {
      req.destroy();
      resolve(null);
    });
    req.end();
  });
}

async function sampleLocalProcessTree(rootPid) {
  try {
    const { stdout } = await execFileAsync('ps', ['-eo', 'pid=,ppid=,rss=,comm=']);
    const procs = [];
    for (const line of stdout.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const parts = trimmed.split(/\s+/);
      if (parts.length < 4) continue;
      const pid = Number(parts[0]);
      const ppid = Number(parts[1]);
      const rssKb = Number(parts[2]);
      const comm = parts.slice(3).join(' ');
      if (!Number.isNaN(pid) && !Number.isNaN(ppid) && !Number.isNaN(rssKb)) {
        procs.push({ pid, ppid, rssKb, comm });
      }
    }

    const childrenMap = new Map();
    for (const p of procs) {
      if (!childrenMap.has(p.ppid)) childrenMap.set(p.ppid, []);
      childrenMap.get(p.ppid).push(p);
    }

    const descendants = new Set([rootPid]);
    const queue = [rootPid];
    while (queue.length > 0) {
      const cur = queue.shift();
      for (const child of childrenMap.get(cur) || []) {
        if (!descendants.has(child.pid)) {
          descendants.add(child.pid);
          queue.push(child.pid);
        }
      }
    }

    let browserRssKb = 0;
    let browserPssKb = 0;
    let totalTreeRssKb = 0;
    let totalTreePssKb = 0;
    let browserProcCount = 0;
    let pssReads = 0;
    let pssAttempts = 0;

    for (const p of procs) {
      const isDesc = descendants.has(p.pid);
      const isBrowser =
        (isDesc && !RUNNER_PROC_REGEX.test(p.comm)) || BROWSER_PROC_REGEX.test(p.comm);

      if (!isDesc && !isBrowser) continue;

      pssAttempts++;
      const pss = readPidPssKb(p.pid);
      const effectivePss = pss !== null ? pss : p.rssKb;
      if (pss !== null) pssReads++;

      if (isDesc) {
        totalTreeRssKb += p.rssKb;
        totalTreePssKb += effectivePss;
      }
      if (isBrowser) {
        browserRssKb += p.rssKb;
        browserPssKb += effectivePss;
        browserProcCount++;
      }
    }

    return {
      browserPssMb: round1(browserPssKb / 1024),
      browserRssMb: round1(browserRssKb / 1024),
      totalTreePssMb: round1(totalTreePssKb / 1024),
      totalTreeRssMb: round1(totalTreeRssKb / 1024),
      browserProcCount,
      pssSupported: pssAttempts > 0 && pssReads > 0
    };
  } catch {
    return null;
  }
}

async function cleanupTestApplications() {
  try {
    const listRes = await fetch(`${CORPORATE_API_URL}/api/reviews`, {
      headers: { Authorization: `Bearer ${CORPORATE_ADMIN_TOKEN}` }
    });
    if (!listRes.ok) return 0;
    const rows = await listRes.json();
    const toDelete = rows.filter((r) => !SEED_TRACKING_CODES.has(r.trackingCode));
    if (!toDelete.length) return 0;

    let deleted = 0;
    const batchSize = 10;
    for (let i = 0; i < toDelete.length; i += batchSize) {
      const batch = toDelete.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (item) => {
          const res = await fetch(`${CORPORATE_API_URL}/api/reviews/${item.id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${CORPORATE_ADMIN_TOKEN}` }
          }).catch(() => null);
          if (res && (res.ok || res.status === 204)) deleted++;
        })
      );
    }
    return deleted;
  } catch {
    return 0;
  }
}

async function runPlaywrightProfile({ engine, workers, suite, scenarios, reportSubdir, runTimeoutMs }) {
  let idleMb = 0;
  let prevDockerCpu = null;
  if (engine.memoryMode === 'docker-container') {
    const snap = await getDockerContainerStats(engine.containerName);
    idleMb = snap?.memMb ?? null;
    if (snap && snap.cpuTotalNs !== null) {
      prevDockerCpu = { ns: snap.cpuTotalNs, tsMs: snap.tsMs };
    }
  }

  let prevLocalCpu = null;
  if (engine.memoryMode === 'local-proc') {
    const us = readLocalCgroupCpuUs();
    if (us !== null) prevLocalCpu = { us, tsMs: performance.now() };
  }

  const browserPssSamples = [];
  const browserRssSamples = [];
  const totalTreePssSamples = [];
  const cpuPctSamples = [];
  const procCountSamples = [];
  const timeline = [];
  let pssObserved = false;
  let timedOut = false;

  const startMs = performance.now();

  return await new Promise((resolve) => {
    const child = spawn('npx', ['playwright', 'test'], {
      cwd: '/work',
      env: {
        ...process.env,
        TEST_ENGINE: engine.id,
        TEST_WORKERS: String(workers),
        TEST_SUITE: suite,
        LOAD_SCENARIOS: String(scenarios),
        REPORT_SUBDIR: reportSubdir
      },
      stdio: ['ignore', 'pipe', 'pipe']
    });

    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      const text = chunk.toString('utf-8');
      stdout += text;
      process.stdout.write(text);
    });
    child.stderr.on('data', (chunk) => {
      const text = chunk.toString('utf-8');
      stderr += text;
      process.stderr.write(text);
    });

    const watchdog = setTimeout(() => {
      timedOut = true;
      console.warn(`[TIMEOUT] ${engine.id} (w=${workers}) ${runTimeoutMs} ms sınırını aştı, sonlandırılıyor...`);
      try {
        child.kill('SIGTERM');
        setTimeout(() => {
          try {
            child.kill('SIGKILL');
          } catch {
            // ignore
          }
        }, 5000);
      } catch {
        // ignore
      }
    }, runTimeoutMs);

    let finished = false;
    let sampling = false;

    const takeSample = async () => {
      if (finished || sampling) return;
      sampling = true;
      try {
        const elapsedMs = Math.round(performance.now() - startMs);
        if (engine.memoryMode === 'docker-container') {
          const snap = await getDockerContainerStats(engine.containerName);
          if (snap) {
            let cpuPct = null;
            if (snap.cpuTotalNs !== null && prevDockerCpu) {
              const deltaNs = snap.cpuTotalNs - prevDockerCpu.ns;
              const deltaMs = snap.tsMs - prevDockerCpu.tsMs;
              if (deltaMs > 50 && deltaNs >= 0) {
                cpuPct = round1((deltaNs / (deltaMs * 1_000_000)) * 100);
                cpuPctSamples.push(cpuPct);
              }
            }
            if (snap.cpuTotalNs !== null) {
              prevDockerCpu = { ns: snap.cpuTotalNs, tsMs: snap.tsMs };
            }
            browserPssSamples.push(snap.memMb);
            browserRssSamples.push(snap.memMb);
            timeline.push({ tMs: elapsedMs, pssMb: snap.memMb, cpuPct });
          }
        } else if (child.pid) {
          const snap = await sampleLocalProcessTree(child.pid);
          let cpuPct = null;
          const nowUs = readLocalCgroupCpuUs();
          const nowMs = performance.now();
          if (nowUs !== null && prevLocalCpu) {
            const deltaUs = nowUs - prevLocalCpu.us;
            const deltaMs = nowMs - prevLocalCpu.tsMs;
            if (deltaMs > 50 && deltaUs >= 0) {
              cpuPct = round1((deltaUs / (deltaMs * 1000)) * 100);
              cpuPctSamples.push(cpuPct);
            }
          }
          if (nowUs !== null) {
            prevLocalCpu = { us: nowUs, tsMs: nowMs };
          }

          if (snap) {
            if (snap.pssSupported) pssObserved = true;
            if (snap.browserPssMb > 0) {
              browserPssSamples.push(snap.browserPssMb);
              browserRssSamples.push(snap.browserRssMb);
            }
            if (snap.totalTreePssMb > 0) {
              totalTreePssSamples.push(snap.totalTreePssMb);
            }
            if (snap.browserProcCount > 0) {
              procCountSamples.push(snap.browserProcCount);
            }
            timeline.push({
              tMs: elapsedMs,
              pssMb: snap.browserPssMb,
              rssMb: snap.browserRssMb,
              totalTreePssMb: snap.totalTreePssMb,
              cpuPct
            });
          }
        }
      } finally {
        sampling = false;
      }
    };

    const intervalMs = engine.memoryMode === 'docker-container' ? 350 : 250;
    const timer = setInterval(() => {
      void takeSample();
    }, intervalMs);

    child.on('close', async (code) => {
      finished = true;
      clearInterval(timer);
      clearTimeout(watchdog);

      if (engine.memoryMode === 'docker-container') {
        const post = await getDockerContainerStats(engine.containerName);
        if (post) {
          browserPssSamples.push(post.memMb);
          browserRssSamples.push(post.memMb);
        }
      }

      const wallDurationMs = Math.round(performance.now() - startMs);
      const peakMb = browserPssSamples.length ? round1(Math.max(...browserPssSamples)) : idleMb;
      const avgMb = browserPssSamples.length
        ? round1(browserPssSamples.reduce((a, b) => a + b, 0) / browserPssSamples.length)
        : idleMb;
      const peakRssMb = browserRssSamples.length ? round1(Math.max(...browserRssSamples)) : idleMb;
      const avgRssMb = browserRssSamples.length
        ? round1(browserRssSamples.reduce((a, b) => a + b, 0) / browserRssSamples.length)
        : idleMb;
      const totalTreePeakMb = totalTreePssSamples.length ? round1(Math.max(...totalTreePssSamples)) : null;
      const totalTreeAvgMb = totalTreePssSamples.length
        ? round1(totalTreePssSamples.reduce((a, b) => a + b, 0) / totalTreePssSamples.length)
        : null;
      const peakCpuPct = cpuPctSamples.length ? round1(Math.max(...cpuPctSamples)) : null;
      const avgCpuPct = cpuPctSamples.length
        ? round1(cpuPctSamples.reduce((a, b) => a + b, 0) / cpuPctSamples.length)
        : null;
      const peakBrowserProcs = procCountSamples.length ? Math.max(...procCountSamples) : null;
      const ramCostMbSec = avgMb !== null ? Math.round(avgMb * (wallDurationMs / 1000)) : null;

      console.log(
        `[TELEMETRY] ${engine.id} (w=${workers}) -> wall=${(wallDurationMs / 1000).toFixed(2)}s | ` +
          `PSS avg=${avgMb ?? 'N/A'} MiB, peak=${peakMb ?? 'N/A'} MiB (RSS peak=${peakRssMb ?? 'N/A'} MiB) | ` +
          `treePeak=${totalTreePeakMb ?? 'N/A'} MiB | CPU avg=${avgCpuPct ?? 'N/A'}%, peak=${peakCpuPct ?? 'N/A'}% | ` +
          `cost=${ramCostMbSec ?? 'N/A'} MiB·sn`
      );

      resolve({
        exitCode: timedOut ? 124 : (code ?? -1),
        timedOut,
        wallDurationMs,
        stdout,
        stderr,
        memory: {
          source:
            engine.memoryMode === 'docker-container'
              ? `docker-stats:${engine.containerName}`
              : pssObserved
                ? 'linux-proc-pss:browser-subprocesses'
                : 'linux-proc-rss:browser-subprocesses',
          metric: engine.memoryMode === 'docker-container' ? 'cgroup' : pssObserved ? 'pss' : 'rss',
          idleMb,
          avgMb,
          peakMb,
          avgRssMb,
          peakRssMb,
          totalTreeAvgMb,
          totalTreePeakMb,
          ramCostMbSec,
          peakBrowserProcs,
          sampleCount: browserPssSamples.length,
          timeline: timeline.slice(0, 160)
        },
        cpu: {
          avgPct: avgCpuPct,
          peakPct: peakCpuPct,
          sampleCount: cpuPctSamples.length
        }
      });
    });
  });
}

async function toIpUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    const { address } = await dns.lookup(u.hostname, { family: 4 });
    u.hostname = address;
    return u.toString().replace(/\/$/, '');
  } catch {
    return rawUrl;
  }
}

async function waitForUrl(name, url, headers = {}, retries = 20, useIp = false) {
  for (let i = 1; i <= retries; i++) {
    try {
      const target = useIp ? await toIpUrl(url) : url;
      const res = await fetch(target, { headers });
      if (res.ok || res.status === 401 || res.status === 404) {
        console.log(`[READY] ${name} (${url}) -> HTTP ${res.status}`);
        return true;
      }
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 1200));
  }
  console.warn(`[WARN] ${name} (${url}) hazır yanıt vermedi.`);
  return false;
}

function collectTestsFromSuite(suite, acc = []) {
  for (const spec of suite.specs || []) {
    for (const testItem of spec.tests || []) {
      const lastResult = (testItem.results || [])[testItem.results.length - 1] || {};
      const uaAnnotation = (testItem.annotations || []).find((a) => a.type === 'userAgent');
      const isoAnnotation = (testItem.annotations || []).find((a) => a.type === 'cdpIsolation');
      const rawError =
        lastResult.error?.message ||
        (lastResult.errors && lastResult.errors[0]?.message) ||
        null;
      const cleanError = rawError
        ? rawError.replace(/\u001b\[[0-9;]*m/g, '').split('\n').slice(0, 5).join('\n')
        : null;

      acc.push({
        title: spec.title,
        status: lastResult.status || testItem.status || 'unknown',
        durationMs: lastResult.duration || 0,
        workerIndex: lastResult.workerIndex ?? null,
        userAgent: uaAnnotation?.description || null,
        cdpIsolation: isoAnnotation?.description || null,
        error: cleanError
      });
    }
  }
  for (const child of suite.suites || []) {
    collectTestsFromSuite(child, acc);
  }
  return acc;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtSec(ms) {
  return ms === null || ms === undefined ? 'N/A' : `${(ms / 1000).toFixed(2)} sn`;
}

function fmtMb(val) {
  return val === null || val === undefined ? 'N/A' : `${val.toFixed(1)} MiB`;
}

function fmtCost(val) {
  return val === null || val === undefined ? 'N/A' : `${val.toLocaleString('tr-TR')} MiB·sn`;
}

function fmtPct(val) {
  return val === null || val === undefined ? 'N/A' : `${val.toFixed(0)}%`;
}

function badgeStatus(run) {
  if (run.total > 0 && run.passed === run.total && run.failed === 0) return { cls: 'pass', icon: '✅ PASS', text: 'PASS' };
  if (run.passed > 0) return { cls: 'partial', icon: '⚠️ PARTIAL', text: 'PARTIAL' };
  return { cls: 'fail', icon: '❌ FAIL', text: 'FAIL' };
}

function renderMarkdown(summary) {
  const lines = [];
  const profilesStr = summary.config.workerProfiles.map((w) => `w=${w}`).join(', ');
  lines.push(`# E2E Paralel Yük & Ölçeklenebilirlik Kıyaslama Raporu (${summary.config.scenarios} Ağır Uçtan Uca Senaryo)`);
  lines.push('');
  lines.push(`- **Çalıştırma Zamanı (UTC):** \`${summary.generatedAt}\``);
  lines.push(`- **Donanım / Docker VM:** \`${summary.host.cpus} vCPU\` · \`${summary.host.totalRamGb} GiB RAM\` (\`${summary.host.arch}\`, Playwright \`1.65.1\`)`);
  lines.push(`- **Yük Profili:** Her koşuda **${summary.config.scenarios} benzersiz tam yaşam döngüsü** (15 OpenNG bileşeni + Dosya Yükleme + Kurumsal Giriş [Reviewer/Admin] + Tablo Filtreleme + Onay/Red Modalı + Public Takip Doğrulaması)`);
  lines.push(`- **Paralellik Profilleri:** \`${profilesStr}\` (Her koşu öncesi veritabanı temizlenip 2 temel tohum kaydına döndürülür)`);
  lines.push(`- **RAM & CPU Ölçümü:** Yerel Playwright motorlarında her \`250 ms\` gerçek fiziksel bellek (\`Linux PSS /proc/<pid>/smaps_rollup\` — paralel worker'lar arası ortak paylaşılan kütüphaneler çift sayılmaz; ek olarak \`RSS\` ve Node+Tarayıcı toplam ağaç \`PSS\` kaydedilir) + cgroup \`cpu.stat\` CPU%. Harici CDP konteynerlerinde her \`350 ms\` Docker Engine API (\`usage - inactive_file\` + CPU delta).`);
  lines.push('');

  lines.push('## 1. Motor × Paralellik Özet Matrisi');
  lines.push('');
  lines.push(
    '| Motor | Workers | Sonuç | Geçen | Duvar Süresi | Hızlanma | Verim | Throughput | Ort. Test (P95) | Peak Fiziksel RAM (PSS/cgroup) | Toplam Ağaç Peak (Node+Tarayıcı) | Peak CPU | RAM Maliyeti (`MiB·sn`) |'
  );
  lines.push('| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |');

  for (const r of summary.runs) {
    const st = badgeStatus(r);
    const speedup = r.speedupX !== null ? `${r.speedupX.toFixed(2)}×` : '—';
    const eff = r.parallelEfficiencyPct !== null ? `${r.parallelEfficiencyPct.toFixed(0)}%` : '—';
    const tp = `${r.throughputTestsPerMin.toFixed(1)}/dk`;
    const lat =
      r.latency.avgMs !== null
        ? `${(r.latency.avgMs / 1000).toFixed(1)}s (${r.latency.p95Ms ? (r.latency.p95Ms / 1000).toFixed(1) + 's' : '—'})`
        : '—';
    lines.push(
      `| **${r.shortLabel}** | \`w=${r.workers}\` | ${st.icon} | ${r.passed}/${r.total} | **${fmtSec(r.wallDurationMs)}** | ${speedup} | ${eff} | ${tp} | ${lat} | **${fmtMb(r.memory.peakMb)}** | ${fmtMb(r.memory.totalTreePeakMb)} | ${fmtPct(r.cpu.peakPct)} | ${fmtCost(r.memory.ramCostMbSec)} |`
    );
  }

  lines.push('');
  lines.push('## 2. Motor Bazlı Ölçeklenme Karşılaştırması (w=1 → Maks. Paralellik)');
  lines.push('');
  lines.push('| Motor | w=1 Süre | En Hızlı Paralel Süre | Maks. Hızlanma | w=1 Peak RAM | Maks. Paralel Peak RAM | RAM Artış Çarpanı | w=1 → Maks. RAM Maliyeti (`MiB·sn`) |');
  lines.push('| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |');

  for (const g of summary.engineSummaries) {
    const w1 = g.baseline;
    const best = g.fastestPassing || g.highestWorkers;
    const maxW = g.highestWorkers;
    const ramMult =
      w1?.memory.peakMb && maxW?.memory.peakMb && w1.memory.peakMb > 0
        ? `${(maxW.memory.peakMb / w1.memory.peakMb).toFixed(2)}×`
        : '—';
    lines.push(
      `| **${g.label}** | ${w1 ? fmtSec(w1.wallDurationMs) : '—'} | ${best ? `${fmtSec(best.wallDurationMs)} (\`w=${best.workers}\`)` : '—'} | ${best?.speedupX ? `**${best.speedupX.toFixed(2)}×**` : '—'} | ${w1 ? fmtMb(w1.memory.peakMb) : '—'} | ${maxW ? `${fmtMb(maxW.memory.peakMb)} (\`w=${maxW.workers}\`)` : '—'} | ${ramMult} | ${w1 ? fmtCost(w1.memory.ramCostMbSec) : '—'} → ${maxW ? fmtCost(maxW.memory.ramCostMbSec) : '—'} |`
    );
  }

  let nextSection = 3;
  if (summary.cdpProbes && summary.cdpProbes.length > 0) {
    lines.push('');
    lines.push(`## ${nextSection++}. Deneysel Harici CDP Motorları — Paralel Oturum Dayanıklılık Yoklaması (w=${summary.config.cdpProbeWorkers})`);
    lines.push('');
    lines.push('| Motor | Workers | Senaryo | Sonuç | Geçen | Süre | Peak RAM | İzolasyon Modu | İlk Hata Özeti |');
    lines.push('| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |');
    for (const p of summary.cdpProbes) {
      const st = badgeStatus(p);
      const iso = p.cdpIsolationModes.length ? p.cdpIsolationModes.join(', ') : '—';
      const firstErr =
        p.tests.find((t) => t.error)?.error?.replace(/\n/g, ' ⏎ ').slice(0, 180) ||
        (p.failed > 0 ? (p.stderrTail || p.stdoutTail || 'Hata').replace(/\n/g, ' ⏎ ').slice(0, 180) : '—');
      lines.push(
        `| **${p.label}** | \`w=${p.workers}\` | ${p.total} | ${st.icon} | ${p.passed}/${p.total} | ${fmtSec(p.wallDurationMs)} | ${fmtMb(p.memory.peakMb)} | \`${iso}\` | ${firstErr} |`
      );
    }
  }

  lines.push('');
  lines.push(`## ${nextSection}. Koşu Bazlı Detaylar & PSS vs RSS Karşılaştırması`);
  lines.push('');
  for (const r of summary.runs) {
    const st = badgeStatus(r);
    lines.push(`### ${r.label} — \`w=${r.workers}\` (${st.icon} ${r.passed}/${r.total})`);
    lines.push(
      `- **Playwright HTML Raporu:** \`e2e/reports/${r.reportSubdir}/html/index.html\``
    );
    lines.push(
      `- **Süre & Hız:** Duvar \`${fmtSec(r.wallDurationMs)}\` | Hızlanma \`${r.speedupX !== null ? r.speedupX.toFixed(2) + '×' : '—'}\` | Throughput \`${r.throughputTestsPerMin.toFixed(1)} test/dk\` | Test Gecikmesi Ort \`${r.latency.avgMs ?? '—'} ms\`, P50 \`${r.latency.p50Ms ?? '—'} ms\`, P95 \`${r.latency.p95Ms ?? '—'} ms\`, Max \`${r.latency.maxMs ?? '—'} ms\``
    );
    lines.push(
      `- **RAM & CPU (\`${r.memory.source}\`):** Fiziksel Ort \`${fmtMb(r.memory.avgMb)}\` | Fiziksel Peak \`${fmtMb(r.memory.peakMb)}\` | Ham RSS Peak \`${fmtMb(r.memory.peakRssMb)}\` | Ağaç Peak (Node+Tarayıcı) \`${fmtMb(r.memory.totalTreePeakMb)}\` | Maliyet \`${fmtCost(r.memory.ramCostMbSec)}\` (\`${r.ramCostPerPassedTest ?? '—'} MiB·sn/test\`) | CPU Ort \`${fmtPct(r.cpu.avgPct)}\`, Peak \`${fmtPct(r.cpu.peakPct)}\`${r.memory.peakBrowserProcs ? ` | Maks. Tarayıcı Süreci: \`${r.memory.peakBrowserProcs}\`` : ''}`
    );
    if (r.failed > 0) {
      const sampleErrors = r.tests
        .filter((t) => t.status !== 'passed')
        .slice(0, 4);
      if (sampleErrors.length) {
        lines.push('');
        lines.push('| Başarısız Senaryo | Durum | Süre (ms) | Hata Özeti |');
        lines.push('| :--- | :---: | :---: | :--- |');
        for (const t of sampleErrors) {
          const errOneLine = t.error ? t.error.replace(/\n/g, ' ⏎ ').slice(0, 220) : '—';
          lines.push(`| ${t.title} | ❌ ${t.status} | ${t.durationMs} | ${errOneLine} |`);
        }
      } else if (r.stderrTail || r.stdoutTail) {
        lines.push(`> Hata özeti:\n\`\`\`\n${r.stderrTail || r.stdoutTail}\n\`\`\``);
      }
    }
    lines.push('');
  }

  return lines.join('\n');
}

function renderHtml(summary) {
  const maxWallMs = Math.max(1, ...summary.runs.map((r) => r.wallDurationMs || 0));
  const maxPeakMb = Math.max(1, ...summary.runs.map((r) => r.memory?.peakMb || 0));
  const maxThroughput = Math.max(1, ...summary.runs.map((r) => r.throughputTestsPerMin || 0));

  const matrixRows = summary.runs
    .map((r) => {
      const st = badgeStatus(r);
      const wallPct = Math.min(100, Math.round((r.wallDurationMs / maxWallMs) * 100));
      const ramPct = Math.min(100, Math.round(((r.memory.peakMb || 0) / maxPeakMb) * 100));
      const tpPct = Math.min(100, Math.round((r.throughputTestsPerMin / maxThroughput) * 100));
      const ramColor =
        (r.memory.peakMb || 0) <= 600
          ? '#22c55e'
          : (r.memory.peakMb || 0) <= 1800
            ? '#38bdf8'
            : (r.memory.peakMb || 0) <= 3000
              ? '#f59e0b'
              : '#ef4444';

      return `
        <tr>
          <td>
            <strong>${escapeHtml(r.label)}</strong><br />
            <small class="muted">${escapeHtml(r.category)}</small>
          </td>
          <td><span class="w-pill w-${r.workers}">w=${r.workers}</span></td>
          <td><span class="badge ${st.cls}">${st.text}</span><br /><small class="muted">${r.passed}/${r.total}</small></td>
          <td>
            <strong>${escapeHtml(fmtSec(r.wallDurationMs))}</strong>
            <div class="bar"><div class="fill" style="width:${wallPct}%;background:#38bdf8;"></div></div>
            <small class="muted">${r.speedupX !== null ? `${r.speedupX.toFixed(2)}× (${r.parallelEfficiencyPct?.toFixed(0)}% verim)` : 'baz'}</small>
          </td>
          <td>
            <strong>${r.throughputTestsPerMin.toFixed(1)} test/dk</strong>
            <div class="bar"><div class="fill" style="width:${tpPct}%;background:#a855f7;"></div></div>
            <small class="muted">P95: ${r.latency.p95Ms ? (r.latency.p95Ms / 1000).toFixed(1) + ' sn' : 'N/A'}</small>
          </td>
          <td>
            <strong>${escapeHtml(fmtMb(r.memory.peakMb))}</strong>
            <div class="bar"><div class="fill" style="width:${ramPct}%;background:${ramColor};"></div></div>
            <small class="muted">Ort: ${escapeHtml(fmtMb(r.memory.avgMb))} · RSS Peak: ${escapeHtml(fmtMb(r.memory.peakRssMb))}</small>
          </td>
          <td>
            <strong>${escapeHtml(fmtMb(r.memory.totalTreePeakMb))}</strong><br />
            <small class="muted">CPU Peak: ${escapeHtml(fmtPct(r.cpu.peakPct))}</small>
          </td>
          <td>
            <strong>${escapeHtml(fmtCost(r.memory.ramCostMbSec))}</strong><br />
            <small class="muted">${r.ramCostPerPassedTest !== null ? `${r.ramCostPerPassedTest.toLocaleString('tr-TR')} MiB·sn/test` : '—'}</small>
          </td>
          <td><a href="./${escapeHtml(r.reportSubdir)}/html/index.html" target="_blank">Rapor →</a></td>
        </tr>`;
    })
    .join('\n');

  const engineCards = summary.engineSummaries
    .map((g) => {
      const subRows = g.runs
        .map((r) => {
          const st = badgeStatus(r);
          return `
            <tr>
              <td><span class="w-pill w-${r.workers}">w=${r.workers}</span></td>
              <td><span class="badge ${st.cls}">${r.passed}/${r.total}</span></td>
              <td><strong>${escapeHtml(fmtSec(r.wallDurationMs))}</strong></td>
              <td>${r.speedupX !== null ? `<strong>${r.speedupX.toFixed(2)}×</strong> (${r.parallelEfficiencyPct?.toFixed(0)}%)` : '1.00×'}</td>
              <td>${r.latency.avgMs ? (r.latency.avgMs / 1000).toFixed(2) + ' sn' : '—'} / ${r.latency.p95Ms ? (r.latency.p95Ms / 1000).toFixed(2) + ' sn' : '—'}</td>
              <td><strong>${escapeHtml(fmtMb(r.memory.peakMb))}</strong> <small class="muted">(Ort ${escapeHtml(fmtMb(r.memory.avgMb))})</small></td>
              <td>${escapeHtml(fmtMb(r.memory.peakRssMb))}</td>
              <td>${escapeHtml(fmtPct(r.cpu.avgPct))} / ${escapeHtml(fmtPct(r.cpu.peakPct))}</td>
              <td>${escapeHtml(fmtCost(r.memory.ramCostMbSec))}</td>
            </tr>`;
        })
        .join('\n');

      return `
        <section class="card">
          <div class="engine-head">
            <div>
              <h2>${escapeHtml(g.label)}</h2>
              <p class="muted">${escapeHtml(g.description)}</p>
            </div>
            <div class="kpi-strip">
              ${
                g.fastestPassing
                  ? `<span class="chip">En Hızlı PASS: <strong>${escapeHtml(fmtSec(g.fastestPassing.wallDurationMs))} (w=${g.fastestPassing.workers}, ${g.fastestPassing.speedupX?.toFixed(2)}×)</strong></span>`
                  : `<span class="chip">Tam PASS yok</span>`
              }
              ${
                g.highestWorkers
                  ? `<span class="chip">Maks. Peak RAM (w=${g.highestWorkers.workers}): <strong>${escapeHtml(fmtMb(g.highestWorkers.memory.peakMb))}</strong></span>`
                  : ''
              }
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Workers</th>
                <th>Geçen</th>
                <th>Duvar Süresi</th>
                <th>Hızlanma (Verim)</th>
                <th>Test Gecikmesi (Ort / P95)</th>
                <th>Fiziksel RAM (PSS/cgroup)</th>
                <th>Ham RSS Peak</th>
                <th>CPU (Ort / Peak)</th>
                <th>RAM Maliyeti</th>
              </tr>
            </thead>
            <tbody>${subRows}</tbody>
          </table>
        </section>`;
    })
    .join('\n');

  const probeSection =
    summary.cdpProbes && summary.cdpProbes.length > 0
      ? `
      <section class="card">
        <h2 style="margin-top:0;">Deneysel Harici CDP Motorları — Paralel Oturum Yoklaması (w=4)</h2>
        <table>
          <thead>
            <tr>
              <th>Motor</th>
              <th>Workers</th>
              <th>Sonuç</th>
              <th>Geçen</th>
              <th>Süre</th>
              <th>Peak RAM</th>
              <th>İzolasyon</th>
              <th>İlk Hata / Not</th>
            </tr>
          </thead>
          <tbody>
            ${summary.cdpProbes
              .map((p) => {
                const st = badgeStatus(p);
                const err = p.tests.find((t) => t.error)?.error || (p.failed > 0 ? p.stderrTail || p.stdoutTail : '—');
                return `
                  <tr>
                    <td><strong>${escapeHtml(p.label)}</strong></td>
                    <td><span class="w-pill w-${p.workers}">w=${p.workers}</span></td>
                    <td><span class="badge ${st.cls}">${st.text}</span></td>
                    <td>${p.passed}/${p.total}</td>
                    <td>${escapeHtml(fmtSec(p.wallDurationMs))}</td>
                    <td>${escapeHtml(fmtMb(p.memory.peakMb))}</td>
                    <td><code>${escapeHtml(p.cdpIsolationModes.join(', ') || '—')}</code></td>
                    <td>${err && err !== '—' ? `<pre class="err">${escapeHtml(err.slice(0, 320))}</pre>` : '—'}</td>
                  </tr>`;
              })
              .join('\n')}
          </tbody>
        </table>
      </section>`
      : '';

  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>E2E Paralel Yük & Ölçeklenebilirlik Raporu (${summary.config.scenarios} Senaryo)</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif; background: #0f172a; color: #e2e8f0; line-height: 1.5; }
    header { background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); border-bottom: 1px solid #334155; padding: 2rem 1.5rem; }
    .container { max-width: 1460px; margin: 0 auto; padding: 1.5rem; }
    header h1 { margin: 0 0 0.4rem; font-size: 1.7rem; color: #f8fafc; }
    .muted { color: #94a3b8; font-size: 0.82rem; }
    .card { background: #1e293b; border: 1px solid #334155; border-radius: 14px; padding: 1.25rem; margin-bottom: 1.5rem; overflow-x: auto; }
    .engine-head { display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 0.9rem; }
    .engine-head h2 { margin: 0; font-size: 1.2rem; color: #f8fafc; }
    .kpi-strip { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .chip { background: #0f172a; border: 1px solid #334155; border-radius: 8px; padding: 0.25rem 0.65rem; font-size: 0.82rem; color: #cbd5e1; }
    .w-pill { display: inline-block; padding: 0.18rem 0.55rem; border-radius: 6px; font-weight: 700; font-size: 0.78rem; background: #0f172a; border: 1px solid #475569; color: #e2e8f0; }
    .w-pill.w-1 { border-color: #64748b; color: #cbd5e1; }
    .w-pill.w-2 { border-color: #0ea5e9; color: #7dd3fc; }
    .w-pill.w-4 { border-color: #8b5cf6; color: #c4b5fd; }
    .w-pill.w-6 { border-color: #f59e0b; color: #fde68a; }
    .w-pill.w-8 { border-color: #ef4444; color: #fca5a5; }
    .bar { width: 120px; height: 7px; background: #0f172a; border-radius: 999px; overflow: hidden; margin: 0.25rem 0; border: 1px solid #334155; }
    .fill { height: 100%; border-radius: 999px; }
    table { width: 100%; border-collapse: collapse; font-size: 0.86rem; }
    th, td { text-align: left; padding: 0.68rem 0.6rem; border-bottom: 1px solid #334155; vertical-align: top; }
    th { color: #94a3b8; font-weight: 600; font-size: 0.74rem; text-transform: uppercase; letter-spacing: 0.04em; }
    code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.78rem; color: #7dd3fc; }
    a { color: #38bdf8; text-decoration: none; font-weight: 600; }
    a:hover { text-decoration: underline; }
    .badge { display: inline-block; padding: 0.18rem 0.52rem; border-radius: 999px; font-weight: 700; font-size: 0.73rem; }
    .badge.pass { background: #14532d; color: #86efac; }
    .badge.partial { background: #713f12; color: #fde047; }
    .badge.fail { background: #7f1d1d; color: #fca5a5; }
    .method-note { background: #0f172a; border: 1px solid #334155; border-radius: 10px; padding: 0.85rem 1rem; margin-bottom: 1rem; font-size: 0.84rem; color: #cbd5e1; }
    pre.err { margin: 0; white-space: pre-wrap; word-break: break-word; background: #0f172a; border: 1px solid #7f1d1d; border-radius: 8px; padding: 0.5rem; color: #fecaca; font-size: 0.75rem; max-width: 460px; }
  </style>
</head>
<body>
  <header>
    <div class="container" style="padding: 0;">
      <h1>E2E Paralel Yük &amp; Ölçeklenebilirlik Raporu (${summary.config.scenarios} Ağır Senaryo × [${summary.config.workerProfiles.map((w) => 'w=' + w).join(', ')}])</h1>
      <p class="muted">Donanım: ${summary.host.cpus} vCPU · ${summary.host.totalRamGb} GiB RAM (${escapeHtml(summary.host.arch)}) • .NET 10 + PostgreSQL 16 + 2x Angular 22 OpenNG • Oluşturulma: ${escapeHtml(summary.generatedAt)}</p>
    </div>
  </header>
  <main class="container">
    <section class="card">
      <h2 style="margin-top:0;">Tüm Koşular — Paralel Yük Kıyaslama Matrisi</h2>
      <div class="method-note">
        <strong>Metodoloji:</strong> Her koşu öncesinde PostgreSQL test kayıtları temizlenerek 2 tohum kaydına döndürülür. Yerel Playwright motorlarında her <code>250 ms</code> gerçek fiziksel bellek (<code>Linux PSS /proc/&lt;pid&gt;/smaps_rollup</code> — paralel worker'lar arası paylaşılan kütüphaneler çift sayılmaz) ve cgroup CPU% ölçülür; ham <code>RSS Peak</code> ayrıca raporlanır. Harici CDP konteynerlerinde Docker Engine API (<code>usage - inactive_file</code>) kullanılır.
      </div>
      <table>
        <thead>
          <tr>
            <th>Motor</th>
            <th>Workers</th>
            <th>Sonuç</th>
            <th>Duvar Süresi &amp; Hızlanma</th>
            <th>Throughput &amp; P95</th>
            <th>Fiziksel Peak RAM</th>
            <th>Ağaç Peak &amp; CPU</th>
            <th>RAM Maliyeti</th>
            <th>Detay</th>
          </tr>
        </thead>
        <tbody>${matrixRows}</tbody>
      </table>
    </section>
    ${engineCards}
    ${probeSection}
  </main>
</body>
</html>`;
}

async function executeRunRecord(engine, workers, suite, scenarios, reportPrefixDir, runTimeoutMs) {
  const deleted = await cleanupTestApplications();
  if (deleted > 0) {
    console.log(`[CLEANUP] PostgreSQL temizlendi: ${deleted} önceki test kaydı silindi.`);
  }

  const reportSubdir = path.posix.join(reportPrefixDir, `${engine.id}-w${workers}`);
  const fullEngineDir = path.join(REPORTS_ROOT, reportSubdir);
  fs.mkdirSync(fullEngineDir, { recursive: true });
  const staleJson = path.join(fullEngineDir, 'results.json');
  if (fs.existsSync(staleJson)) {
    fs.rmSync(staleJson, { force: true });
  }

  console.log(`\n===================================================================`);
  console.log(`>>> [PARALEL YÜK] ${engine.label} | workers=${workers} | senaryo=${scenarios} | suite=${suite}`);
  console.log(`===================================================================`);

  const run = await runPlaywrightProfile({
    engine,
    workers,
    suite,
    scenarios,
    reportSubdir,
    runTimeoutMs
  });

  const jsonPath = path.join(fullEngineDir, 'results.json');
  let tests = [];
  if (fs.existsSync(jsonPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
      for (const s of parsed.suites || []) {
        collectTestsFromSuite(s, tests);
      }
    } catch (err) {
      console.error(`JSON rapor okunamadı (${reportSubdir}):`, err);
    }
  }

  const passed = tests.filter((t) => t.status === 'passed').length;
  const failed = tests.filter((t) => t.status !== 'passed').length;
  const total = tests.length || scenarios;
  const durations = tests.map((t) => t.durationMs).filter((d) => d > 0);
  const avgMs = durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : null;
  const p50Ms = percentile(durations, 50);
  const p95Ms = percentile(durations, 95);
  const maxMs = durations.length ? Math.max(...durations) : null;

  const throughputTestsPerMin =
    run.wallDurationMs > 0 ? round2((passed / (run.wallDurationMs / 1000)) * 60) : 0;
  const ramCostPerPassedTest =
    passed > 0 && run.memory.ramCostMbSec !== null ? Math.round(run.memory.ramCostMbSec / passed) : null;
  const cdpIsolationModes = [...new Set(tests.map((t) => t.cdpIsolation).filter(Boolean))];
  const userAgent = tests.find((t) => t.userAgent)?.userAgent || null;

  // Brief cooldown so browser subprocesses and backend pools settle before the next run
  await new Promise((r) => setTimeout(r, 1500));

  return {
    id: engine.id,
    label: engine.label,
    shortLabel: engine.shortLabel,
    category: engine.category,
    description: engine.description,
    memoryMode: engine.memoryMode,
    workers,
    suite,
    scenarios,
    reportSubdir,
    exitCode: run.exitCode,
    timedOut: run.timedOut,
    wallDurationMs: run.wallDurationMs,
    speedupX: null,
    parallelEfficiencyPct: null,
    throughputTestsPerMin,
    total,
    passed,
    failed,
    passRatePct: total > 0 ? round1((passed / total) * 100) : 0,
    latency: { avgMs, p50Ms, p95Ms, maxMs },
    userAgent,
    cdpIsolationModes,
    memory: run.memory,
    cpu: run.cpu,
    ramCostPerPassedTest,
    tests,
    stdoutTail: (run.stdout || '').split('\n').slice(-18).join('\n'),
    stderrTail: (run.stderr || '').split('\n').slice(-18).join('\n')
  };
}

async function main() {
  fs.mkdirSync(REPORTS_ROOT, { recursive: true });

  const workerProfiles = (process.env.WORKER_PROFILES || '1,2,4,6')
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n >= 1);
  if (!workerProfiles.length) {
    throw new Error('Geçerli WORKER_PROFILES belirtilmelidir (örn: 1,2,4,6).');
  }

  const scenarios = Math.max(1, Number(process.env.LOAD_SCENARIOS || '12') || 12);
  const suite = process.env.TEST_SUITE || 'parallel-load';
  const reportPrefix = process.env.REPORT_PREFIX || 'parallel-load-report';
  const runTimeoutMs = Math.max(30_000, Number(process.env.RUN_TIMEOUT_MS || '420000') || 420_000);
  const includeCdpProbe = process.env.INCLUDE_CDP_PROBE === 'true';
  const cdpProbeWorkers = Math.max(2, Number(process.env.CDP_PROBE_WORKERS || '4') || 4);
  const cdpProbeScenarios = Math.max(2, Number(process.env.CDP_PROBE_SCENARIOS || '4') || 4);

  const onlyList = (process.env.ONLY_ENGINES || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const enginesToRun = onlyList.length
    ? ALL_ENGINES.filter((e) => onlyList.includes(e.id))
    : ALL_ENGINES.filter((e) => e.defaultMatrix);

  const cdpProbeEngines = includeCdpProbe
    ? ALL_ENGINES.filter((e) => !e.defaultMatrix && !enginesToRun.some((r) => r.id === e.id))
    : [];

  console.log('=== Paralel Yük Benchmark — Servis Sağlık Kontrolleri ===');
  await waitForUrl('PublicApi', `${PUBLIC_API_URL}/api/health`);
  await waitForUrl('CorporateApi', `${CORPORATE_API_URL}/api/health`);
  await waitForUrl('PublicUI', PUBLIC_UI_URL);
  await waitForUrl('CorporateUI', CORPORATE_UI_URL);

  const allTargetedIds = new Set([...enginesToRun, ...cdpProbeEngines].map((e) => e.id));
  if (allTargetedIds.has('moli-rust')) {
    await waitForUrl('Moli CDP', `${MOLI_HTTP_URL}/json/version`, {}, 8, true);
  }
  if (allTargetedIds.has('kitesurf-cloudflare')) {
    await waitForUrl('Kitesurf CDP', `${KITESURF_HTTP_URL}/json/version`, {}, 6);
  }
  if (allTargetedIds.has('obscura-rust')) {
    await waitForUrl('Obscura CDP', `${OBSCURA_HTTP_URL}/json/version`, { Authorization: `Bearer ${OBSCURA_CDP_TOKEN}` }, 6);
  }
  if (allTargetedIds.has('lightpanda-zig')) {
    await waitForUrl('Lightpanda CDP', `${LIGHTPANDA_HTTP_URL}/json/version`, {}, 6);
  }
  if (allTargetedIds.has('oxibrowser-rust')) {
    await waitForUrl('OxiBrowser CDP', `${OXIBROWSER_HTTP_URL}/json/version`, {}, 5, true);
  }

  const runs = [];
  const cdpProbes = [];

  const flushReports = () => {
    const engineSummaries = enginesToRun
      .map((engine) => {
        const engRuns = runs.filter((r) => r.id === engine.id);
        if (!engRuns.length) return null;
        const baseline = engRuns.find((r) => r.workers === 1) || engRuns[0] || null;
        const highestWorkers = engRuns[engRuns.length - 1] || null;
        const passing = engRuns.filter((r) => r.failed === 0 && r.passed === r.total && r.total > 0);
        const fastestPassing = passing.length
          ? passing.reduce((best, cur) => (cur.wallDurationMs < best.wallDurationMs ? cur : best))
          : null;
        return {
          id: engine.id,
          label: engine.label,
          shortLabel: engine.shortLabel,
          category: engine.category,
          description: engine.description,
          baseline,
          highestWorkers,
          fastestPassing,
          runs: engRuns
        };
      })
      .filter(Boolean);

    const summary = {
      generatedAt: new Date().toISOString(),
      host: {
        cpus: os.cpus().length,
        totalRamGb: round2(os.totalmem() / (1024 * 1024 * 1024)),
        arch: os.arch(),
        platform: os.platform()
      },
      config: {
        suite,
        scenarios,
        workerProfiles,
        engines: enginesToRun.map((e) => e.id),
        cdpProbeEngines: cdpProbeEngines.map((e) => e.id),
        cdpProbeWorkers,
        cdpProbeScenarios
      },
      engineSummaries,
      runs,
      cdpProbes
    };

    const jsonOut = path.join(REPORTS_ROOT, `${reportPrefix}.json`);
    const mdOut = path.join(REPORTS_ROOT, `${reportPrefix}.md`);
    const htmlOut = path.join(REPORTS_ROOT, `${reportPrefix}.html`);

    fs.writeFileSync(jsonOut, JSON.stringify(summary, null, 2));
    fs.writeFileSync(mdOut, renderMarkdown(summary));
    fs.writeFileSync(htmlOut, renderHtml(summary));
    return { jsonOut, mdOut, htmlOut };
  };

  for (const engine of enginesToRun) {
    let baselineWallMs = null;

    for (const workers of workerProfiles) {
      const rec = await executeRunRecord(engine, workers, suite, scenarios, 'parallel', runTimeoutMs);
      if (workers === 1 || baselineWallMs === null) {
        baselineWallMs = rec.wallDurationMs;
      }
      if (baselineWallMs > 0 && rec.wallDurationMs > 0) {
        rec.speedupX = round2(baselineWallMs / rec.wallDurationMs);
        rec.parallelEfficiencyPct = round1((rec.speedupX / workers) * 100);
      }
      runs.push(rec);
    }
    flushReports();
  }

  for (const engine of cdpProbeEngines) {
    const rec = await executeRunRecord(
      engine,
      cdpProbeWorkers,
      suite,
      cdpProbeScenarios,
      'parallel-probe',
      Math.min(runTimeoutMs, 180_000)
    );
    cdpProbes.push(rec);
    flushReports();
  }

  // Final DB cleanup so workspace stays pristine
  await cleanupTestApplications();

  const { jsonOut, mdOut, htmlOut } = flushReports();

  console.log('\n=== PARALEL YÜK KIYASLAMA RAPORLARI OLUŞTURULDU ===');
  console.log(`- ${mdOut}`);
  console.log(`- ${htmlOut}`);
  console.log(`- ${jsonOut}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
