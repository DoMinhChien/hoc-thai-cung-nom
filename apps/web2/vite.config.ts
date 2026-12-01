import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL, URL } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/** Thư mục dữ liệu V2 (`pnpm v2:extract`). Có thể đổi bằng `V2_CONTENT_DIR` (test). */
const CONTENT = process.env.V2_CONTENT_DIR
  ? pathToFileURL(path.resolve(process.env.V2_CONTENT_DIR) + path.sep)
  : new URL('../../content-v2/', import.meta.url);

/**
 * `virtual:v2-data`: gói `content-v2/*.json` (theo manifest) vào bản build. Thiếu thư mục (CI khi
 * owner chưa cho commit) → object rỗng, app hiện "chưa có dữ liệu".
 */
function v2Data(): Plugin {
  const ID = 'virtual:v2-data';
  const RID = '\0' + ID;
  return {
    name: 'v2-data',
    resolveId: (id) => (id === ID ? RID : null),
    load(id) {
      if (id !== RID) return null;
      const mf = fileURLToPath(new URL('manifest.json', CONTENT));
      if (!existsSync(mf)) {
        this.warn('content-v2/ chưa có — build V2 không kèm dữ liệu (chạy pnpm v2:extract).');
        return 'export default {}; export const manifest = null;';
      }
      const manifest = JSON.parse(readFileSync(mf, 'utf8')) as {
        constants: Record<string, { file: string }>;
      };
      const data: Record<string, unknown> = {};
      for (const [k, { file }] of Object.entries(manifest.constants)) {
        const p = fileURLToPath(new URL(file, CONTENT));
        this.addWatchFile(p);
        data[k] = JSON.parse(readFileSync(p, 'utf8'));
      }
      return `export default ${JSON.stringify(data)};\nexport const manifest = ${JSON.stringify(manifest)};`;
    },
  };
}

// Preview PR: V2 chạy ở `/v2/` cạnh V1 (CI chép vào apps/web/dist/v2). Mặc định `/`.
const BASE = process.env.V2_BASE ?? '/';

export default defineConfig({
  base: BASE,
  // Dữ liệu V2 (~0,5 MB JSON) gói chung — gốc là 1 file HTML 1,2 MB.
  build: { chunkSizeWarningLimit: 1600 },
  plugins: [
    v2Data(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Ôn tiếng Thái – Chuyên sâu 1 và 2',
        short_name: 'Ôn tiếng Thái',
        lang: 'vi',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        background_color: '#F3F6F1',
        theme_color: '#F3F6F1',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,svg}'],
        navigateFallback: `${BASE}index.html`,
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});
