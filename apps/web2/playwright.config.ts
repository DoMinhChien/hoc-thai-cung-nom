import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT ?? 4183);

/**
 * E2E V2: Chrome desktop + iPhone 15 (WebKit). Build với **dữ liệu thử** `e2e/fixture/` (CI không
 * có `content-v2/`) vào `dist-e2e/` (không đè bản build thật). So ảnh với bản gốc:
 * playwright.parity.config.ts.
 */
export default defineConfig({
  testDir: './e2e',
  testIgnore: /parity\.spec\.ts/,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'on-first-retry', serviceWorkers: 'block' },
  projects: [
    {
      name: 'chromium-1280',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    { name: 'webkit-iphone15', use: devices['iPhone 15'] },
  ],
  webServer: {
    command: `node node_modules/vite/bin/vite.js build --outDir dist-e2e && node node_modules/vite/bin/vite.js preview --outDir dist-e2e --port ${PORT} --strictPort`,
    env: { V2_CONTENT_DIR: 'e2e/fixture' },
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
