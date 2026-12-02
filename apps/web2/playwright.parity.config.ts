import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT ?? 4184);

/**
 * So ảnh V2 ↔ bản học viên (spec V2 §6) — chạy **trên máy** (cần `sources/ban-hoc-vien/index.html`,
 * gitignored): `pnpm --filter @nom/web2 parity`. Ảnh + báo cáo ở `docs/v2-parity/` (không commit).
 */
export default defineConfig({
  testDir: './e2e',
  testMatch: /parity\.spec\.ts/,
  workers: 1,
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}`, serviceWorkers: 'block' },
  projects: [
    {
      name: 'desktop-1280',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    { name: 'iphone15', use: { ...devices['iPhone 15'], defaultBrowserType: 'chromium' } },
  ],
  webServer: {
    command: `node node_modules/vite/bin/vite.js build && node node_modules/vite/bin/vite.js preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
