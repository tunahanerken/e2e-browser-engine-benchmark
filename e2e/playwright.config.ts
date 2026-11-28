import { defineConfig } from '@playwright/test';

const engine = process.env.TEST_ENGINE || 'playwright-recommended';
const reportBase = `/work/reports/${engine}`;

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
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: {
    timeout: 12_000
  },
  outputDir: `${reportBase}/artifacts`,
  reporter: [
    ['list'],
    ['json', { outputFile: `${reportBase}/results.json` }],
    ['html', { outputFolder: `${reportBase}/html`, open: 'never' }]
  ],
  projects: [
    {
      name: engine,
      use: resolveUseConfig()
    }
  ]
});
