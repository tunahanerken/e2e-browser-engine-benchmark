import { spawn, execFile } from 'node:child_process';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const REPORTS_ROOT = '/work/reports';
const DOCKER_SOCK = '/var/run/docker.sock';
const PUBLIC_API_URL = process.env.PUBLIC_API_URL || 'http://public-api:8080';
const CORPORATE_API_URL = process.env.CORPORATE_API_URL || 'http://corporate-api:8080';
const PUBLIC_UI_URL = process.env.PUBLIC_UI_URL || 'http://public-ui';
const CORPORATE_UI_URL = process.env.CORPORATE_UI_URL || 'http://corporate-ui';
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

const ALL_ENGINES = [
  {
    id: 'playwright-recommended',
    label: 'Playwright Önerilen (chromium-headless-shell)',
    category: 'Playwright Built-in (Recommended CI)',
    description: 'Playwright varsayılan hafif headless kabuğu (Chrome for Testing headless-shell)',
    memoryMode: 'local-proc'
  },
  {
    id: 'chromium-full',
    label: 'Tam Chromium (channel: chromium / New Headless)',
    category: 'Playwright Bundled Full Engine',
    description: 'Tam Chromium motoru, headed tarayıcı ile aynı modern rendering pipeline',
    memoryMode: 'local-proc'
  },
  {
    id: 'google-chrome',
    label: 'Google Chrome Stable (channel: chrome)',
    category: 'Official Branded Chrome (ARM64)',
    description: 'Resmi Google Chrome Stable (son kullanıcı tarayıcısı birebir eşleniği)',
    memoryMode: 'local-proc'
  },
  {
    id: 'playwright-firefox',
    label: 'Playwright Firefox (Gecko)',
    category: 'Non-Chromium Full Engine (Playwright)',
    description: 'Playwright paketli Mozilla Firefox / Gecko motoru',
    memoryMode: 'local-proc'
  },
  {
    id: 'playwright-webkit',
    label: 'Playwright WebKit (Safari Engine)',
    category: 'Non-Chromium Full Engine (Playwright)',
    description: 'Playwright paketli Apple WebKit motoru',
    memoryMode: 'local-proc'
  },
  {
    id: 'moli-rust',
    label: 'Moli v1.1.28 (Rust + V8 + Stylo --realtime)',
    category: 'Rust + V8 Alternative (CDP)',
    description: 'Rust + V8 + html5ever + Servo Stylo, dinamik --realtime layout ile CDP sunucusu',
    memoryMode: 'docker-container',
    containerName: 'e2e-moli'
  },
  {
    id: 'kitesurf-cloudflare',
    label: 'Cloudflare Kitesurf (Rust / Blitz + Stylo)',
    category: 'Cloudflare Rust/WASM Alternative (CDP)',
    description: 'Cloudflare açık kaynak hafif tarayıcı motoru (Blitz layout + Stylo CSS + V8)',
    memoryMode: 'docker-container',
    containerName: 'e2e-kitesurf'
  },
  {
    id: 'obscura-rust',
    label: 'Obscura v0.2.7 (Rust + V8 Headless)',
    category: 'Rust + V8 Alternative (Reddit)',
    description: 'Rust + V8 ile yazılmış hafif headless browser, Playwright connectOverCDP üzerinden',
    memoryMode: 'docker-container',
    containerName: 'e2e-obscura'
  },
  {
    id: 'lightpanda-zig',
    label: 'Lightpanda 1.0.6 (Zig + V8 Headless)',
    category: 'Zig + V8 Alternative (Reddit / HN)',
    description: 'Zig + V8 ile yazılmış, minimal layout/grafik pipeline ultra-hafif CDP tarayıcı',
    memoryMode: 'docker-container',
    containerName: 'e2e-lightpanda'
  },
  {
    id: 'oxibrowser-rust',
    label: 'OxiBrowser v0.28.0 (%100 Saf Rust, boa_engine)',
    category: 'Pure Rust Alternative (No V8, CDP)',
    description: 'V8 olmadan %100 saf Rust (boa_engine JS + html5ever + Stylo/Taffy) CDP tarayıcı',
    memoryMode: 'docker-container',
    containerName: 'e2e-oxibrowser'
  }
];

function round1(n) {
  return Math.round(n * 10) / 10;
}

function getDockerContainerMemoryMb(containerName) {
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
            resolve(round1(usedBytes / (1024 * 1024)));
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

async function sampleLocalProcessTreeMb(rootPid) {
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

    // Collect all descendants of rootPid + any orphaned browser processes inside this container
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

    let browserKb = 0;
    let totalTreeKb = 0;
    for (const p of procs) {
      const isDesc = descendants.has(p.pid);
      const isBrowser =
        (isDesc && !RUNNER_PROC_REGEX.test(p.comm)) || BROWSER_PROC_REGEX.test(p.comm);
      if (isDesc) {
        totalTreeKb += p.rssKb;
      }
      if (isBrowser) {
        browserKb += p.rssKb;
      }
    }

    return {
      browserMb: round1(browserKb / 1024),
      totalTreeMb: round1(totalTreeKb / 1024)
    };
  } catch {
    return null;
  }
}

async function runPlaywrightWithMemorySampling(engine) {
  let idleMb = null;
  if (engine.memoryMode === 'docker-container') {
    idleMb = await getDockerContainerMemoryMb(engine.containerName);
  } else {
    idleMb = 0;
  }

  const browserSamples = [];
  const totalTreeSamples = [];
  const timeline = [];
  const startMs = Date.now();

  return await new Promise((resolve) => {
    const child = spawn('npx', ['playwright', 'test'], {
      cwd: '/work',
      env: {
        ...process.env,
        TEST_ENGINE: engine.id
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

    let finished = false;
    let sampling = false;

    const takeSample = async () => {
      if (finished || sampling) return;
      sampling = true;
      try {
        const elapsedMs = Date.now() - startMs;
        if (engine.memoryMode === 'docker-container') {
          const mb = await getDockerContainerMemoryMb(engine.containerName);
          if (mb !== null) {
            browserSamples.push(mb);
            timeline.push({ tMs: elapsedMs, browserMb: mb });
          }
        } else if (child.pid) {
          const snap = await sampleLocalProcessTreeMb(child.pid);
          if (snap) {
            // Only push browserMb when a browser process is actually spawned, still track total tree
            if (snap.browserMb > 0) {
              browserSamples.push(snap.browserMb);
            }
            if (snap.totalTreeMb > 0) {
              totalTreeSamples.push(snap.totalTreeMb);
            }
            timeline.push({ tMs: elapsedMs, browserMb: snap.browserMb, totalTreeMb: snap.totalTreeMb });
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

      // Final post-run snapshot for Docker CDP containers (catches fast tests like OxiBrowser)
      if (engine.memoryMode === 'docker-container') {
        const postMb = await getDockerContainerMemoryMb(engine.containerName);
        if (postMb !== null) {
          browserSamples.push(postMb);
        }
      }

      const wallDurationMs = Date.now() - startMs;
      const peakMb = browserSamples.length ? round1(Math.max(...browserSamples)) : idleMb;
      const avgMb = browserSamples.length
        ? round1(browserSamples.reduce((a, b) => a + b, 0) / browserSamples.length)
        : idleMb;
      const totalTreePeakMb = totalTreeSamples.length ? round1(Math.max(...totalTreeSamples)) : null;
      const ramCostMbSec = avgMb !== null ? Math.round(avgMb * (wallDurationMs / 1000)) : null;

      console.log(
        `[RAM] ${engine.id} -> idle=${idleMb ?? 'N/A'} MiB | avg=${avgMb ?? 'N/A'} MiB | peak=${peakMb ?? 'N/A'} MiB | cost=${ramCostMbSec ?? 'N/A'} MiB·sn (${browserSamples.length} örnek)`
      );

      resolve({
        exitCode: code ?? -1,
        wallDurationMs,
        stdout,
        stderr,
        memory: {
          source:
            engine.memoryMode === 'docker-container'
              ? `docker-stats:${engine.containerName}`
              : 'linux-proc-rss:browser-subprocesses',
          idleMb,
          avgMb,
          peakMb,
          totalTreePeakMb,
          ramCostMbSec,
          sampleCount: browserSamples.length,
          timeline: timeline.slice(0, 120)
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

async function waitForUrl(name, url, headers = {}, retries = 30, useIp = false) {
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
    await new Promise((r) => setTimeout(r, 1500));
  }
  console.warn(`[WARN] ${name} (${url}) hazır yanıt vermedi.`);
  return false;
}

async function probeJsonVersion(baseUrl, headers = {}, useIp = false) {
  try {
    const resolvedBase = useIp ? await toIpUrl(baseUrl) : baseUrl;
    const res = await fetch(`${resolvedBase}/json/version`, { headers });
    if (res.ok) {
      const text = await res.text();
      try {
        return JSON.parse(text);
      } catch {
        return { raw: text };
      }
    }
  } catch {
    // ignore
  }
  return null;
}

function collectTestsFromSuite(suite, acc = []) {
  for (const spec of suite.specs || []) {
    for (const testItem of spec.tests || []) {
      const lastResult = (testItem.results || [])[testItem.results.length - 1] || {};
      const uaAnnotation = (testItem.annotations || []).find((a) => a.type === 'userAgent');
      const rawError =
        lastResult.error?.message ||
        (lastResult.errors && lastResult.errors[0]?.message) ||
        null;
      const cleanError = rawError
        ? rawError.replace(/\u001b\[[0-9;]*m/g, '').split('\n').slice(0, 6).join('\n')
        : null;

      acc.push({
        title: spec.title,
        status: lastResult.status || testItem.status || 'unknown',
        durationMs: lastResult.duration || 0,
        userAgent: uaAnnotation?.description || null,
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

function fmtMb(val) {
  return val === null || val === undefined ? 'N/A' : `${val.toFixed(1)} MiB`;
}

function fmtCost(val) {
  return val === null || val === undefined ? 'N/A' : `${val.toLocaleString('tr-TR')} MiB·sn`;
}

function renderMarkdown(summary) {
  const lines = [];
  lines.push(`# E2E Tarayıcı Motoru Kıyaslama Raporu — ${summary.engines.length} Motor (.NET 10 + Angular 22 OpenNG)`);
  lines.push('');
  lines.push(`- **Çalıştırma Zamanı (UTC):** \`${summary.generatedAt}\``);
  lines.push(`- **Mimari:** 2x .NET 10 API (\`PublicApi\`, \`CorporateApi\`) + PostgreSQL 16 + 2x Angular 22 & OpenNG (\`@openng/optimus-ui\`)`);
  lines.push(`- **RAM Ölçüm Yöntemi:** Yerel Playwright motorlarında her \`250 ms\` tarayıcı alt süreçlerinin gerçek \`RSS\` toplamı; harici CDP konteynerlerinde her \`350 ms\` Docker Engine API (\`usage - inactive_file\`) örneklemesi. **RAM Maliyeti** = \`Ort. RAM (MiB) × Toplam Süre (sn)\` (\`MiB·sn\`).`);
  for (const [k, v] of Object.entries(summary.cdpProbes || {})) {
    lines.push(`- **${k} CDP Probe:** \`${v ? JSON.stringify(v) : 'Yanıt yok / WS-only'}\``);
  }
  lines.push('');
  lines.push('## Özet Kıyaslama Tablosu');
  lines.push('');
  lines.push('| Motor | Kategori | Sonuç | Geçen | Süre | Peak RAM | Ort. RAM | RAM Maliyeti (MiB·sn) |');
  lines.push('| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |');

  for (const r of summary.engines) {
    const badge =
      r.failed === 0 && r.passed === r.total && r.total > 0
        ? '✅ PASS'
        : r.passed > 0
          ? '⚠️ PARTIAL'
          : '❌ FAIL';
    lines.push(
      `| **${r.label}** | ${r.category} | ${badge} | ${r.passed}/${r.total} | ${r.wallDurationMs} ms | ${fmtMb(r.memory?.peakMb)} | ${fmtMb(r.memory?.avgMb)} | ${fmtCost(r.memory?.ramCostMbSec)} |`
    );
  }

  lines.push('');
  lines.push('## Test Bazlı Detaylar');
  lines.push('');

  for (const r of summary.engines) {
    lines.push(`### ${r.label} (\`${r.id}\`)`);
    lines.push(`- **Playwright HTML Raporu:** \`e2e/reports/${r.id}/html/index.html\``);
    lines.push(`- **Exit Code:** \`${r.exitCode}\` | **Süre:** \`${r.wallDurationMs} ms\` | **User-Agent:** \`${r.userAgent || 'N/A'}\``);
    lines.push(
      `- **RAM Profili (\`${r.memory?.source}\`):** Boşta \`${fmtMb(r.memory?.idleMb)}\` | Ortalama \`${fmtMb(r.memory?.avgMb)}\` | Zirve \`${fmtMb(r.memory?.peakMb)}\` | Maliyet \`${fmtCost(r.memory?.ramCostMbSec)}\` (${r.memory?.sampleCount ?? 0} örnek)${r.memory?.totalTreePeakMb ? ` | Toplam Süreç Ağacı Zirvesi (Node + Tarayıcı): \`${fmtMb(r.memory.totalTreePeakMb)}\`` : ''}`
    );
    lines.push('');
    if (r.tests.length === 0) {
      lines.push(`> Test sonucu üretilemedi. Çıktı özeti:\n\`\`\`\n${r.stderrTail || r.stdoutTail || 'Detay yok'}\n\`\`\``);
    } else {
      lines.push('| Test Senaryosu | Durum | Süre (ms) | Hata / Not |');
      lines.push('| :--- | :---: | :---: | :--- |');
      for (const t of r.tests) {
        const icon = t.status === 'passed' ? '✅ passed' : `❌ ${t.status}`;
        const errOneLine = t.error ? t.error.replace(/\n/g, ' ⏎ ').slice(0, 260) : '—';
        lines.push(`| ${t.title} | ${icon} | ${t.durationMs} | ${errOneLine} |`);
      }
    }
    lines.push('');
  }

  return lines.join('\n');
}

function renderHtml(summary) {
  const maxPeakMb = Math.max(
    1,
    ...summary.engines.map((e) => e.memory?.peakMb || 0)
  );

  const rows = summary.engines
    .map((r) => {
      const statusClass =
        r.failed === 0 && r.passed === r.total && r.total > 0
          ? 'pass'
          : r.passed > 0
            ? 'partial'
            : 'fail';
      const statusText =
        statusClass === 'pass' ? 'PASS' : statusClass === 'partial' ? 'PARTIAL' : 'FAIL';
      const peakMb = r.memory?.peakMb ?? 0;
      const barPct = Math.min(100, Math.round((peakMb / maxPeakMb) * 100));
      const barColor = peakMb <= 120 ? '#22c55e' : peakMb <= 350 ? '#f59e0b' : '#ef4444';

      return `
        <tr>
          <td>
            <strong>${escapeHtml(r.label)}</strong><br />
            <small class="muted">${escapeHtml(r.description)}</small>
          </td>
          <td>${escapeHtml(r.category)}</td>
          <td><span class="badge ${statusClass}">${statusText}</span></td>
          <td><strong>${r.passed} / ${r.total}</strong></td>
          <td>${(r.wallDurationMs / 1000).toFixed(2)} sn</td>
          <td>
            <strong>${escapeHtml(fmtMb(r.memory?.peakMb))}</strong>
            <div class="ram-bar"><div class="ram-fill" style="width:${barPct}%;background:${barColor};"></div></div>
            <small class="muted">Ort: ${escapeHtml(fmtMb(r.memory?.avgMb))}</small>
          </td>
          <td><strong>${escapeHtml(fmtCost(r.memory?.ramCostMbSec))}</strong></td>
          <td><a href="./${escapeHtml(r.id)}/html/index.html" target="_blank">Playwright HTML →</a></td>
        </tr>`;
    })
    .join('\n');

  const detailBlocks = summary.engines
    .map((r) => {
      const testRows = r.tests.length
        ? r.tests
            .map((t) => {
              const cls = t.status === 'passed' ? 'pass' : 'fail';
              return `
                <tr>
                  <td>${escapeHtml(t.title)}</td>
                  <td><span class="badge ${cls}">${escapeHtml(t.status)}</span></td>
                  <td>${t.durationMs} ms</td>
                  <td>${t.error ? `<pre class="err">${escapeHtml(t.error)}</pre>` : '—'}</td>
                </tr>`;
            })
            .join('\n')
        : `<tr><td colspan="4"><pre class="err">${escapeHtml(r.stderrTail || r.stdoutTail || 'Rapor üretilemedi')}</pre></td></tr>`;

      return `
        <section class="engine-card">
          <div class="engine-head">
            <div>
              <h2>${escapeHtml(r.label)}</h2>
              <p class="muted">${escapeHtml(r.description)}</p>
              <div class="ram-chips">
                <span class="chip">Boşta: <strong>${escapeHtml(fmtMb(r.memory?.idleMb))}</strong></span>
                <span class="chip">Ortalama: <strong>${escapeHtml(fmtMb(r.memory?.avgMb))}</strong></span>
                <span class="chip">Zirve (Peak): <strong>${escapeHtml(fmtMb(r.memory?.peakMb))}</strong></span>
                <span class="chip">RAM Maliyeti: <strong>${escapeHtml(fmtCost(r.memory?.ramCostMbSec))}</strong></span>
                <span class="chip muted">Kaynak: ${escapeHtml(r.memory?.source || 'N/A')} (${r.memory?.sampleCount ?? 0} örnek)</span>
              </div>
            </div>
            <a class="report-link" href="./${escapeHtml(r.id)}/html/index.html" target="_blank">Tam Playwright Raporunu Aç</a>
          </div>
          <table>
            <thead>
              <tr><th>Test Senaryosu</th><th>Durum</th><th>Süre</th><th>Hata / Not</th></tr>
            </thead>
            <tbody>${testRows}</tbody>
          </table>
        </section>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>E2E Tarayıcı Motoru Kıyaslama Raporu (${summary.engines.length} Motor + RAM Maliyeti)</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif; background: #0f172a; color: #e2e8f0; line-height: 1.5; }
    header { background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); border-bottom: 1px solid #334155; padding: 2rem 1.5rem; }
    .container { max-width: 1380px; margin: 0 auto; padding: 1.5rem; }
    header h1 { margin: 0 0 0.4rem; font-size: 1.7rem; color: #f8fafc; }
    .muted { color: #94a3b8; font-size: 0.85rem; }
    .card, .engine-card { background: #1e293b; border: 1px solid #334155; border-radius: 14px; padding: 1.25rem; margin-bottom: 1.5rem; overflow-x: auto; }
    .engine-head { display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 0.9rem; }
    .engine-head h2 { margin: 0; font-size: 1.2rem; color: #f8fafc; }
    .ram-chips { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.5rem; }
    .chip { background: #0f172a; border: 1px solid #334155; border-radius: 8px; padding: 0.25rem 0.6rem; font-size: 0.8rem; color: #cbd5e1; }
    .ram-bar { width: 120px; height: 7px; background: #0f172a; border-radius: 999px; overflow: hidden; margin: 0.28rem 0; border: 1px solid #334155; }
    .ram-fill { height: 100%; border-radius: 999px; }
    table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
    th, td { text-align: left; padding: 0.75rem; border-bottom: 1px solid #334155; vertical-align: top; }
    th { color: #94a3b8; font-weight: 600; font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.04em; }
    code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.8rem; color: #7dd3fc; word-break: break-all; }
    a { color: #38bdf8; text-decoration: none; font-weight: 600; }
    a:hover { text-decoration: underline; }
    .report-link { background: #0284c7; color: #fff; padding: 0.45rem 0.85rem; border-radius: 8px; font-size: 0.85rem; }
    .report-link:hover { background: #0369a1; text-decoration: none; }
    .badge { display: inline-block; padding: 0.2rem 0.55rem; border-radius: 999px; font-weight: 700; font-size: 0.75rem; }
    .badge.pass { background: #14532d; color: #86efac; }
    .badge.partial { background: #713f12; color: #fde047; }
    .badge.fail { background: #7f1d1d; color: #fca5a5; }
    .method-note { background: #0f172a; border: 1px solid #334155; border-radius: 10px; padding: 0.8rem 1rem; margin-bottom: 1rem; font-size: 0.85rem; color: #cbd5e1; }
    pre.err { margin: 0; white-space: pre-wrap; word-break: break-word; background: #0f172a; border: 1px solid #7f1d1d; border-radius: 8px; padding: 0.6rem; color: #fecaca; font-size: 0.78rem; max-width: 520px; }
  </style>
</head>
<body>
  <header>
    <div class="container" style="padding: 0;">
      <h1>E2E Tarayıcı Motoru Kıyaslama Raporu (${summary.engines.length} Motor + RAM Maliyeti)</h1>
      <p class="muted">.NET 10 (PublicApi + CorporateApi) • PostgreSQL 16 • 2x Angular 22 + OpenNG (@openng/optimus-ui) • Oluşturulma: ${escapeHtml(summary.generatedAt)}</p>
    </div>
  </header>
  <main class="container">
    <section class="card">
      <h2 style="margin-top:0;">${summary.engines.length} Motor Yan Yana Özet (Süre + RAM Maliyeti)</h2>
      <div class="method-note">
        <strong>RAM Ölçüm Metodolojisi:</strong> Yerel Playwright motorlarında (Chrome/Chromium/Firefox/WebKit) her <code>250 ms</code> tarayıcı alt süreçlerinin gerçek <code>RSS</code> toplamı; harici CDP konteynerlerinde (Moli/Kitesurf/Obscura/Lightpanda/OxiBrowser) her <code>350 ms</code> Docker Engine API (<code>usage - inactive_file</code>) örneklemesi alınır. <strong>RAM Maliyeti</strong> = <code>Ort. RAM (MiB) × Toplam Süre (sn)</code> (<code>MiB·sn</code>, bulut/CI bellek-süre maliyeti göstergesi).
      </div>
      <table>
        <thead>
          <tr>
            <th>Motor</th>
            <th>Kategori</th>
            <th>Sonuç</th>
            <th>Geçen</th>
            <th>Süre</th>
            <th>Zirve / Ort. RAM</th>
            <th>RAM Maliyeti</th>
            <th>Detay Rapor</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </section>
    ${detailBlocks}
  </main>
</body>
</html>`;
}

async function main() {
  fs.mkdirSync(REPORTS_ROOT, { recursive: true });

  const onlyList = (process.env.ONLY_ENGINES || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const enginesToRun = onlyList.length
    ? ALL_ENGINES.filter((e) => onlyList.includes(e.id))
    : ALL_ENGINES;

  console.log('=== Servis Sağlık Kontrolleri ===');
  await waitForUrl('PublicApi', `${PUBLIC_API_URL}/api/health`);
  await waitForUrl('CorporateApi', `${CORPORATE_API_URL}/api/health`);
  await waitForUrl('PublicUI', PUBLIC_UI_URL);
  await waitForUrl('CorporateUI', CORPORATE_UI_URL);
  await waitForUrl('Obscura CDP', `${OBSCURA_HTTP_URL}/json/version`, { Authorization: `Bearer ${OBSCURA_CDP_TOKEN}` }, 8);
  await waitForUrl('Lightpanda CDP', `${LIGHTPANDA_HTTP_URL}/json/version`, {}, 8);
  await waitForUrl('Kitesurf CDP', `${KITESURF_HTTP_URL}/json/version`, {}, 8);
  await waitForUrl('Moli CDP', `${MOLI_HTTP_URL}/json/version`, {}, 8, true);
  await waitForUrl('OxiBrowser CDP', `${OXIBROWSER_HTTP_URL}/json/version`, {}, 5, true);

  const cdpProbes = {
    Obscura: await probeJsonVersion(OBSCURA_HTTP_URL, { Authorization: `Bearer ${OBSCURA_CDP_TOKEN}` }),
    Lightpanda: await probeJsonVersion(LIGHTPANDA_HTTP_URL),
    Kitesurf: await probeJsonVersion(KITESURF_HTTP_URL),
    Moli: await probeJsonVersion(MOLI_HTTP_URL, {}, true),
    OxiBrowser: await probeJsonVersion(OXIBROWSER_HTTP_URL, {}, true)
  };

  const results = [];

  for (const engine of enginesToRun) {
    console.log(`\n=======================================================`);
    console.log(`>>> Motor Başlatılıyor: ${engine.label} [${engine.id}]`);
    console.log(`=======================================================`);

    const engineDir = path.join(REPORTS_ROOT, engine.id);
    fs.mkdirSync(engineDir, { recursive: true });

    const run = await runPlaywrightWithMemorySampling(engine);

    const jsonPath = path.join(engineDir, 'results.json');
    let tests = [];
    if (fs.existsSync(jsonPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
        for (const suite of parsed.suites || []) {
          collectTestsFromSuite(suite, tests);
        }
      } catch (err) {
        console.error(`JSON rapor okunamadı (${engine.id}):`, err);
      }
    }

    const passed = tests.filter((t) => t.status === 'passed').length;
    const failed = tests.filter((t) => t.status !== 'passed').length;
    const probeMap = {
      'obscura-rust': cdpProbes.Obscura,
      'lightpanda-zig': cdpProbes.Lightpanda,
      'kitesurf-cloudflare': cdpProbes.Kitesurf,
      'moli-rust': cdpProbes.Moli,
      'oxibrowser-rust': cdpProbes.OxiBrowser
    };
    const fallbackProbe = probeMap[engine.id];
    const userAgent =
      tests.find((t) => t.userAgent)?.userAgent ||
      (fallbackProbe ? fallbackProbe['User-Agent'] || fallbackProbe.Browser || fallbackProbe.browser : null);

    results.push({
      ...engine,
      exitCode: run.exitCode,
      wallDurationMs: run.wallDurationMs,
      total: tests.length,
      passed,
      failed,
      userAgent,
      memory: run.memory,
      tests,
      stdoutTail: (run.stdout || '').split('\n').slice(-20).join('\n'),
      stderrTail: (run.stderr || '').split('\n').slice(-20).join('\n')
    });
  }

  const summary = {
    generatedAt: new Date().toISOString(),
    cdpProbes,
    engines: results
  };

  fs.writeFileSync(path.join(REPORTS_ROOT, 'comparison-report.json'), JSON.stringify(summary, null, 2));
  fs.writeFileSync(path.join(REPORTS_ROOT, 'comparison-report.md'), renderMarkdown(summary));
  fs.writeFileSync(path.join(REPORTS_ROOT, 'comparison-report.html'), renderHtml(summary));

  console.log('\n=== KIYASLAMA RAPORLARI (RAM MALİYETİ DAHİL) OLUŞTURULDU ===');
  console.log(`- ${path.join(REPORTS_ROOT, 'comparison-report.md')}`);
  console.log(`- ${path.join(REPORTS_ROOT, 'comparison-report.html')}`);
  console.log(`- ${path.join(REPORTS_ROOT, 'comparison-report.json')}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
