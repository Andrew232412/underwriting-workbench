import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env['CI'];
const appPort = 4200;
const apiPort = 3001;

export default defineConfig({
  testDir: './e2e',
  // One worker: several tests change data on the shared mock API (and reset it first), so running
  // them in parallel could reset another test's data mid-flight. The suite takes ~15 s anyway.
  fullyParallel: false,
  workers: 1,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI
    ? [['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${appPort}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      // The smallest width the layout supports: repeat the axe and overflow sweep there.
      name: 'tablet',
      testMatch: 'a11y.spec.ts',
      use: { ...devices['Desktop Chrome'], viewport: { width: 768, height: 1024 } },
    },
  ],
  webServer: [
    {
      // Small latency keeps loading states realistic without slowing the suite down.
      command: 'npm run start:api',
      url: `http://localhost:${apiPort}/api/health`,
      env: { MOCK_API_PORT: String(apiPort), MOCK_LATENCY_MS: '0,50' },
      reuseExistingServer: !isCI,
      timeout: 60_000,
    },
    {
      command: `npm start -- --port ${appPort}`,
      url: `http://localhost:${appPort}`,
      reuseExistingServer: !isCI,
      timeout: 120_000,
    },
  ],
});
