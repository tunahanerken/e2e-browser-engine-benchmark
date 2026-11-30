import { defineConfig } from '@playwright/test';

const engine = process.env.TEST_ENGINE || 'playwright-recommended';
const workers = Math.max(1, Number(process.env.TEST_WORKERS || '1') || 1);
const suite = process.env.TEST_SUITE || 'baseline';
const reportSubdir = process.env.REPORT_SUBDIR || engine;
const reportBase = `/work/reports/${reportSubdir}`;
const artifactsBase = `/tmp/pw-artifacts/${reportSubdir}`;
const testTimeoutMs = Math.max(15_000, Number(process.env.TEST_TIMEOUT_MS || '60000') || 60_000);
const expectTimeoutMs = Math.max(4_000, Number(process.env.EXPECT_TIMEOUT_MS || '12000') || 12_000);

function resolveTestMatch(): RegExp {
  switch (suite) {
    case 'parallel-load':
      return /parallel-load\.spec\.ts$/;
    case 'all':
      return /.*\.spec\.ts$/;
    case 'baseline':
    default:
      return /application-workflow\.spec\.ts$/;
  }
}

function resolveUseConfig() {
  const isLightweightCdp =
    engine === 'obscura-rust' ||
    engine === 'lightpanda-zig' ||
    engine === 'kitesurf-cloudflare' ||
    engine === 'moli-rust' ||
    engine === 'oxibrowser-rust';
  const base = {
    viewport: { width: 1440, height: 900 },
    actionTimeout: 15_000,
    navigationTimeout: 25_000,
    screenshot: 'only-on-failure' as const,
    trace: isLightweightCdp ? ('off' as const) : ('retain-on-failure' as const)
  };

  switch (engine) {
    case 'playwright-recommended':
      return {
        ...base,
        channel: 'chromium-headless-shell'
      };
    case 'chromium-full':
      return {
        ...base,
        channel: 'chromium'
      };
    case 'google-chrome':
      return {
        ...base,
        channel: 'chrome'
      };
    case 'playwright-firefox':
      return {
        ...base,
        browserName: 'firefox' as const
      };
    case 'playwright-webkit':
      return {
        ...base,
        browserName: 'webkit' as const
      };
    case 'obscura-rust':
    case 'lightpanda-zig':
    case 'kitesurf-cloudflare':
    case 'moli-rust':
    case 'oxibrowser-rust':
      return {
        ...base
      };
    default:
      return base;
  }
}

export default defineConfig({
  testDir: './tests',
  testMatch: resolveTestMatch(),
  fullyParallel: workers > 1 || process.env.FULLY_PARALLEL === 'true',
  workers,
  retries: 0,
  timeout: testTimeoutMs,
  expect: {
    timeout: expectTimeoutMs
  },
  outputDir: artifactsBase,
  reporter: [
    ['list'],
    ['json', { outputFile: `${reportBase}/results.json` }],
    ['html', { outputFolder: `${reportBase}/html`, open: 'never' }]
  ],
  projects: [
    {
      name: `${engine}-w${workers}`,
      use: resolveUseConfig()
    }
  ]
});
