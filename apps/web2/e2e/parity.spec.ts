/**
 * So ảnh V2 ↔ bản học viên mở bằng `file://` (spec V2 §6). Mỗi màn: chụp cùng phần tử ở cùng
 * viewport, tính % điểm ảnh khác trên vùng chung, ghi `docs/v2-parity/report.html`.
 * Ảnh / audio `/_blob/` của gốc trống khi mở file:// (chấp nhận theo spec).
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { expect, test, type Page } from '@playwright/test';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const GOC = path.join(ROOT, 'sources/ban-hoc-vien/index.html');
const OUT = path.join(ROOT, 'docs/v2-parity');
const KEY = 'thai-a2-jai-khi-v1';

interface Row {
  vp: string;
  screen: string;
  goc: string;
  v2: string;
  gocSize: string;
  v2Size: string;
  diff: number;
}
/** Mỗi màn ghi 1 tệp `rows/<vp>-<màn>.json` (mỗi project chạy ở worker riêng) → afterAll gộp. */
const ROWS = path.join(OUT, 'rows');

test.skip(
  !existsSync(GOC),
  'Thiếu sources/ban-hoc-vien/index.html (gitignored) — chỉ chạy trên máy owner',
);

/** Trạng thái chung: đã qua hướng dẫn + đã xem câu động viên hôm nay → không popup che. */
async function seed(page: Page, extra: Record<string, unknown> = {}) {
  await page.addInitScript(
    ([k, e]) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      const S = { w: {}, s: {}, best: {}, at: 1, onb: 1, motd: new Date().toDateString(), ...e };
      localStorage.setItem(k, JSON.stringify(S));
    },
    [KEY, extra] as const,
  );
}

async function openGoc(page: Page) {
  // Chặn mạng claude.ai / blob; cho Google Fonts để chữ giống (V2 dùng cùng font, tự host).
  await page.route(/claude\.ai|\/_blob\//, (r) => r.abort());
  await seed(page);
  await page.goto(pathToFileURL(GOC).href + '#home');
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => document.querySelectorAll('.modal').forEach((m) => m.remove()));
}

async function openV2(page: Page) {
  await seed(page);
  await page.goto('/#home');
  await page.evaluate(() => document.fonts.ready);
}

async function diffRatio(page: Page, a: Buffer, b: Buffer): Promise<number> {
  return page.evaluate(
    async ([x, y]) => {
      const load = (s: string) =>
        new Promise<HTMLImageElement>((ok) => {
          const i = new Image();
          i.onload = () => ok(i);
          i.src = 'data:image/png;base64,' + s;
        });
      const [i1, i2] = await Promise.all([load(x), load(y)]);
      const w = Math.min(i1.width, i2.width);
      const h = Math.min(i1.height, i2.height);
      const px = (img: HTMLImageElement) => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const g = c.getContext('2d')!;
        g.drawImage(img, 0, 0);
        return g.getImageData(0, 0, w, h).data;
      };
      const d1 = px(i1);
      const d2 = px(i2);
      let bad = 0;
      for (let k = 0; k < d1.length; k += 4)
        if (
          Math.abs(d1[k]! - d2[k]!) +
            Math.abs(d1[k + 1]! - d2[k + 1]!) +
            Math.abs(d1[k + 2]! - d2[k + 2]!) >
          48
        )
          bad++;
      return bad / (w * h);
    },
    [a.toString('base64'), b.toString('base64')] as const,
  );
}

async function shot(page: Page, sel: string) {
  const el = page.locator(sel).first();
  await expect(el).toBeVisible();
  const box = await el.boundingBox();
  return {
    buf: await el.screenshot({ animations: 'disabled' }),
    size: `${Math.round(box!.width)}×${Math.round(box!.height)}`,
  };
}

/** Màn theo route (M14.1): trang chính, 2 khóa, khung bài học (tab Từ vựng). */
const ROUTES = [
  '#home',
  '#chuyen-sau-1',
  '#chuyen-sau-2',
  '#b1',
  '#b3',
  '#c1',
  '#lt',
  '#jk',
  '#cs1-all',
];

async function go(p: Page, hash: string) {
  await p.evaluate((x) => {
    location.hash = x;
  }, hash);
  await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelectorAll('.modal').forEach((m) => m.remove()));
}

const SCREENS: {
  name: string;
  sel: string;
  goc: (p: Page) => Promise<void>;
  v2: (p: Page) => Promise<void>;
}[] = [
  {
    name: 'cai-dat',
    sel: '.modal .gbox',
    goc: async (p) => void (await p.evaluate('settingsPanel()')),
    v2: (p) => p.getByTestId('open-settings').click(),
  },
  {
    name: 'cai-dat-toi',
    sel: '.modal .gbox',
    goc: async (p) => {
      await p.evaluate('settingsPanel()');
      await p.locator('.modal .fchip', { hasText: 'Tối' }).click();
    },
    v2: async (p) => {
      await p.getByTestId('open-settings').click();
      await p.locator('.modal .fchip', { hasText: 'Tối' }).click();
    },
  },
  {
    name: 'giong-doc',
    sel: '.modal .gbox',
    goc: async (p) => void (await p.evaluate('voicePanel()')),
    v2: async (p) => {
      await p.getByTestId('open-settings').click();
      await p.getByRole('button', { name: /Chọn giọng/ }).click();
    },
  },
  ...ROUTES.map((r) => ({
    name: r.replace(/^#/, '') || 'home',
    sel: '#view',
    goc: (p: Page) => go(p, r),
    v2: (p: Page) => go(p, r),
  })),
];

for (const s of SCREENS) {
  test(s.name, async ({ browser, page }, info) => {
    const vp = info.project.name;
    mkdirSync(path.join(OUT, vp), { recursive: true });
    const ctx = await browser.newContext(info.project.use);
    const g = await ctx.newPage();
    await openGoc(g);
    await s.goc(g);
    const a = await shot(g, s.sel);
    await ctx.close();
    await openV2(page);
    await s.v2(page);
    const b = await shot(page, s.sel);
    const goc = `${vp}/${s.name}-goc.png`;
    const v2 = `${vp}/${s.name}-v2.png`;
    writeFileSync(path.join(OUT, goc), a.buf);
    writeFileSync(path.join(OUT, v2), b.buf);
    const row: Row = {
      vp,
      screen: s.name,
      goc,
      v2,
      gocSize: a.size,
      v2Size: b.size,
      diff: await diffRatio(page, a.buf, b.buf),
    };
    mkdirSync(ROWS, { recursive: true });
    writeFileSync(path.join(ROWS, `${vp}-${s.name}.json`), JSON.stringify(row));
  });
}

test.afterAll(() => {
  if (!existsSync(ROWS)) return;
  const all = readdirSync(ROWS)
    .map((f) => JSON.parse(readFileSync(path.join(ROWS, f), 'utf8')) as Row)
    .sort((x, y) => (x.vp + x.screen).localeCompare(y.vp + y.screen));
  const html = `<!doctype html><meta charset="utf-8"><title>V2 ↔ bản học viên</title>
<style>body{font:14px system-ui;margin:16px}td,th{border:1px solid #ccc;padding:6px;vertical-align:top}img{max-width:420px;display:block}</style>
<h1>So ảnh V2 ↔ bản học viên (M14.0–M14.1)</h1><p>${new Date().toLocaleString('vi-VN')} · % khác = điểm ảnh lệch trên vùng chung (ngưỡng 48/765).</p>
<table><tr><th>Viewport · màn</th><th>Bản học viên</th><th>V2</th><th>Kích thước</th><th>% khác</th></tr>
${all.map((r) => `<tr><td>${r.vp}<br><b>${r.screen}</b></td><td><img src="${r.goc}"></td><td><img src="${r.v2}"></td><td>gốc ${r.gocSize}<br>V2 ${r.v2Size}</td><td>${(r.diff * 100).toFixed(2)}%</td></tr>`).join('\n')}
</table>`;
  writeFileSync(path.join(OUT, 'report.html'), html);
});
