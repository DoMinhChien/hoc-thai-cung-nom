import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const KEY = 'thai-a2-jai-khi-v1';

test.beforeEach(async ({ page }) => {
  await page.goto('/#home');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('khung V2: trang chính tạm, FAB, khung #game ẩn', async ({ page }) => {
  await expect(page.locator('#view h1')).toBeVisible();
  await expect(page.getByTestId('data-status')).toBeVisible();
  await expect(page.locator('#fab')).toBeVisible();
  await expect(page.locator('#game')).toBeHidden();
});

test('router giữ URL hash của gốc, màn chưa làm báo đợt', async ({ page }) => {
  await page.goto('/#luyen-nghe');
  await expect(page.getByTestId('soon-wave')).toContainText('M14.5');
  await page.goto('/#tra-tu');
  await expect(page.locator('#fab')).toBeHidden();
  await page.locator('a.back').click();
  await expect(page).toHaveURL(/#home$/);
  await expect(page.getByTestId('data-status')).toBeVisible();
});

test('cài đặt: tốc độ + giao diện tối lưu vào S, giữ sau tải lại', async ({ page }) => {
  await page.getByTestId('open-settings').click();
  const panel = page.getByTestId('settings-panel');
  await panel.getByRole('button', { name: /Thong thả/ }).click();
  await panel.getByRole('button', { name: /Tối/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const S = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), KEY);
  expect(S).toMatchObject({ pace: 'slow', ui: 'dark' });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByTestId('open-settings').click();
  await expect(panel.getByRole('button', { name: /Thong thả/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('giọng đọc: mở panel, lưu tốc độ', async ({ page }) => {
  await page.getByTestId('open-voice').click();
  const panel = page.getByTestId('voice-panel');
  await expect(panel).toBeVisible();
  await panel.getByLabel('Tốc độ', { exact: true }).fill('1.2');
  await panel.getByLabel('Tốc độ', { exact: true }).dispatchEvent('change');
  const S = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), KEY);
  expect(S.voice.rate).toBe(1.2);
});

test('nhập dữ liệu bản cũ (dán JSON khoá gốc)', async ({ page }) => {
  const old = {
    w: { ใจดี: { c: 3, x: 0, st: 3, dd: ['a', 'b'], rc: 1 } },
    s: {},
    best: {},
    at: 1,
    ui: 'dark',
  };
  page.on('dialog', (d) => void d.accept());
  await page.getByTestId('open-settings').click();
  await page.getByTestId('import-paste').click();
  await page.getByTestId('import-text').fill(JSON.stringify(old));
  await page.getByTestId('import-go').click();
  await expect(page.locator('#toast')).toContainText('Đã nhập 1 từ');
  const S = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), KEY);
  expect(S.w['ใจดี'].st).toBe(3);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('âm thanh: nút đúng / sai không lỗi, burst hiện', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.getByTestId('sfx-ok').click();
  await expect(page.locator('.burst.ok')).toBeVisible();
  await page.getByTestId('sfx-no').click();
  expect(errors).toEqual([]);
});

test('axe: không lỗi serious/critical (trang chính, cài đặt)', async ({ page }) => {
  const check = async () => {
    const r = await new AxeBuilder({ page }).analyze();
    return r.violations
      .filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .map((v) => v.id);
  };
  expect(await check()).toEqual([]);
  await page.getByTestId('open-settings').click();
  expect(await check()).toEqual([]);
});
