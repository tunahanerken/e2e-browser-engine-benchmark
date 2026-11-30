import dns from 'node:dns/promises';
import { test as base, chromium, expect, Browser, BrowserContext, Page } from '@playwright/test';

const ENGINE = process.env.TEST_ENGINE || 'playwright-recommended';
const TEST_WORKERS = Math.max(1, Number(process.env.TEST_WORKERS || '1') || 1);
const IS_PARALLEL = TEST_WORKERS > 1;

const OBSCURA_CDP_URL =
  process.env.OBSCURA_CDP_URL ||
  'ws://obscura:9222/devtools/browser?token=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
const OBSCURA_CDP_TOKEN =
  process.env.OBSCURA_CDP_TOKEN ||
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
const LIGHTPANDA_CDP_URL = process.env.LIGHTPANDA_CDP_URL || 'ws://lightpanda:9222';
const KITESURF_CDP_URL = process.env.KITESURF_CDP_URL || 'ws://kitesurf:8787/devtools/browser';
const MOLI_CDP_URL = process.env.MOLI_CDP_URL || 'http://moli:9222';
const OXIBROWSER_CDP_URL =
  process.env.OXIBROWSER_CDP_URL || 'ws://oxibrowser:9222/ws?token=oxibrowser-e2e-token-2026';

const EXTERNAL_CDP_ENGINES = new Set([
  'obscura-rust',
  'lightpanda-zig',
  'kitesurf-cloudflare',
  'moli-rust',
  'oxibrowser-rust'
]);

const IS_EXTERNAL_CDP = EXTERNAL_CDP_ENGINES.has(ENGINE);

async function resolveRemoteCdpWsUrl(httpBaseUrl: string, fallbackWsUrl: string): Promise<string> {
  const target = new URL(httpBaseUrl);
  let resolvedHost = target.hostname;
  try {
    const lookup = await dns.lookup(target.hostname, { family: 4 });
    resolvedHost = lookup.address;
  } catch {
    // keep hostname if lookup fails
  }

  const port = target.port || '9222';
  const ipHttpBase = `${target.protocol}//${resolvedHost}:${port}`;

  try {
    const res = await fetch(`${ipHttpBase}/json/version`);
    if (res.ok) {
      const info = (await res.json()) as { webSocketDebuggerUrl?: string };
      if (info.webSocketDebuggerUrl) {
        const ws = new URL(info.webSocketDebuggerUrl);
        ws.hostname = resolvedHost;
        ws.port = port;
        return ws.toString();
      }
    }
  } catch {
    // fallback below
  }

  const fallback = new URL(fallbackWsUrl);
  fallback.hostname = resolvedHost;
  fallback.port = port;
  return fallback.toString();
}

async function connectExternalCdp(engine: string): Promise<Browser> {
  switch (engine) {
    case 'obscura-rust':
      return chromium.connectOverCDP(OBSCURA_CDP_URL, {
        timeout: 20_000,
        headers: { Authorization: `Bearer ${OBSCURA_CDP_TOKEN}` }
      });
    case 'lightpanda-zig':
      return chromium.connectOverCDP(LIGHTPANDA_CDP_URL, { timeout: 20_000 });
    case 'kitesurf-cloudflare':
      return chromium.connectOverCDP(KITESURF_CDP_URL, { timeout: 20_000 });
    case 'moli-rust': {
      const wsUrl = await resolveRemoteCdpWsUrl(MOLI_CDP_URL, 'ws://moli:9222/devtools/browser');
      return chromium.connectOverCDP(wsUrl, { timeout: 20_000 });
    }
    case 'oxibrowser-rust':
      return chromium.connectOverCDP(OXIBROWSER_CDP_URL, { timeout: 20_000 });
    default:
      throw new Error(`Desteklenmeyen harici CDP motoru: ${engine}`);
  }
}

export interface EngineFixtures {
  engineName: string;
  workerCount: number;
}

export const test = base.extend<EngineFixtures, { cdpBrowser: Browser | null }>({
  engineName: [ENGINE, { option: true }],
  workerCount: [TEST_WORKERS, { option: true }],

  cdpBrowser: [
    async ({}, use) => {
      if (!IS_EXTERNAL_CDP) {
        await use(null);
        return;
      }

      const browser = await connectExternalCdp(ENGINE);
      try {
        await use(browser);
      } finally {
        await browser.close().catch(() => {});
      }
    },
    { scope: 'worker' }
  ],

  context: async ({ browser, cdpBrowser, contextOptions }, use, testInfo) => {
    if (!IS_EXTERNAL_CDP) {
      const ctx = await browser.newContext(contextOptions);
      try {
        await use(ctx);
      } finally {
        await ctx.close();
      }
      return;
    }

    if (!cdpBrowser) {
      throw new Error(`${ENGINE} CDP browser bağlantısı kurulamadı.`);
    }

    let ctx: BrowserContext;
    let createdOwnContext = false;
    try {
      ctx = await cdpBrowser.newContext({
        viewport: { width: 1440, height: 900 }
      });
      createdOwnContext = true;
      testInfo.annotations.push({ type: 'cdpIsolation', description: 'isolated-context' });
    } catch {
      const existing = cdpBrowser.contexts()[0];
      if (!existing) {
        throw new Error(`${ENGINE} CDP üzerinde yeni veya mevcut BrowserContext alınamadı.`);
      }
      ctx = existing;
      testInfo.annotations.push({ type: 'cdpIsolation', description: 'shared-context' });
    }

    try {
      await use(ctx);
    } finally {
      if (createdOwnContext) {
        await ctx.close().catch(() => {});
      }
    }
  },

  page: async ({ context }, use) => {
    let page: Page;
    if (IS_EXTERNAL_CDP) {
      try {
        page = await context.newPage();
      } catch (err) {
        if (IS_PARALLEL) {
          const msg = err instanceof Error ? err.message : String(err);
          throw new Error(
            `${ENGINE} paralel modda (w=${TEST_WORKERS}) izole sekme (newPage) açamadı; tek sekme paylaşımı reddedildi: ${msg}`
          );
        }
        const existing = context.pages()[0];
        if (!existing) {
          throw new Error(`${ENGINE} CDP üzerinde yeni veya mevcut Page açılamadı.`);
        }
        page = existing;
      }
      try {
        await page.setViewportSize({ width: 1440, height: 900 });
      } catch {
        // Lightweight CDP engines may ignore viewport resize commands.
      }
    } else {
      page = await context.newPage();
    }

    try {
      await use(page);
    } finally {
      await page.close().catch(() => {});
    }
  }
});

export { expect };
