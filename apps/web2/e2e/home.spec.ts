/**
 * E2E M14.1 — trang chính, hướng dẫn người mới, câu động viên, danh sách bài, khung bài học.
 * Chạy trên dữ liệu thử `e2e/fixture/` (b1: 6 từ / 3 câu; Chuyên sâu 2: c1, Loại từ, ใจ & ขี้).
 */
import { expect, test, type Page } from '@playwright/test';
import { axeSerious as axe } from './axe';

const KEY = 'thai-a2-jai-khi-v1';

async function start(page: Page, S: Record<string, unknown> | null, hash = '#home') {
  await page.goto('/#home');
  await page.evaluate(
    ([k, s]) => {
      localStorage.clear();
      if (s) localStorage.setItem(k, JSON.stringify(s));
    },
    [KEY, S] as const,
  );
  await page.goto('/' + hash);
  await page.reload();
}

const seen = () => ({ w: {}, s: {}, best: {}, at: 1, onb: 1, motd: new Date().toDateString() });
const store = (page: Page) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), KEY);

test('lần đầu: hướng dẫn 3 bước → S.onb, không hiện lại', async ({ page }) => {
  await start(page, null);
  const ob = page.getByTestId('onboard');
  await expect(ob).toBeVisible();
  await expect(ob.locator('h2')).toHaveText('Chào mừng bạn! 🎉');
  await ob.getByRole('button', { name: 'Tiếp ▶' }).click();
  await expect(ob.locator('h2')).toHaveText('Bắt đầu từ đâu?');
  await ob.getByRole('button', { name: 'Tiếp ▶' }).click();
  await expect(ob.locator('h2')).toHaveText('Bật giọng đọc tiếng Thái');
  await ob.getByRole('button', { name: /Bắt đầu học/ }).click();
  await expect(ob).toBeHidden();
  const S = await store(page);
  expect(S.onb).toBe(1);
  expect(S.motd).toBe(await page.evaluate(() => new Date().toDateString()));
  await page.reload();
  await page.waitForTimeout(900);
  await expect(page.locator('.modal')).toHaveCount(0);
});

test('câu động viên: popup 1 lần mỗi ngày', async ({ page }) => {
  await start(page, { w: {}, s: {}, best: {}, at: 1, onb: 1 });
  await expect(page.getByTestId('motd-popup')).toBeVisible();
  await page.getByRole('button', { name: /Vào học thôi/ }).click();
  await expect(page.locator('.modal')).toHaveCount(0);
  await page.reload();
  await page.waitForTimeout(900);
  await expect(page.locator('.modal')).toHaveCount(0);
});

test('trang chính: 3 khóa, Luyện thêm 8 ô, Thế giới, Của tôi, tiến độ từ', async ({ page }) => {
  await start(page, {
    ...seen(),
    w: { หนึ่ง: { c: 3, x: 0, st: 3, dd: ['a', 'b'], rc: 1 } },
    my: [{ th: 'x' }, { th: 'y' }],
  });
  await expect(page.locator('a.course')).toHaveCount(3);
  // Chuyên sâu 1 (thử): b1 6 từ + b2 4 từ trùng → 10 lượt từ, 1 từ đã thuộc ở cả 2 bài.
  await expect(page.locator('a.course[href="#chuyen-sau-1"] em')).toHaveText('2/10 từ');
  await expect(page.locator('a.course[href="#chuyen-sau-2"] small')).toHaveText(
    'Khóa A2 · 3 bài ngữ pháp',
  );
  await expect(page.locator('.dhead')).toBeVisible();
  await expect(page.locator('.motd')).toContainText('สู้ๆ');
  await expect(page.locator('.ptiles').first().locator('a.ptile')).toHaveCount(8);
  await expect(page.locator('a.wband[href="#the-gioi"]')).toBeVisible();
  await expect(page.locator('a.ptile[href="#kho-tu"] small')).toHaveText('2 từ');
  expect(await axe(page)).toEqual([]);
});

test('Chuyên sâu 2: thứ tự bài (Loại từ = 3, ใจ & ขี้ = 9), ôn trộn cuối', async ({ page }) => {
  await start(page, seen(), '#chuyen-sau-2');
  await expect(page.locator('.lessons a.lrow')).toHaveCount(4);
  const hrefs = await page
    .locator('.lessons a.lrow')
    .evaluateAll((a) => a.map((x) => x.getAttribute('href')));
  expect(hrefs).toEqual(['#c1', '#lt', '#jk', '#cs2-all']);
  await expect(page.locator('a.lrow[href="#lt"] .lnum')).toHaveText('ตัว');
  expect(await axe(page)).toEqual([]);
  await page.locator('a.back').click();
  await expect(page).toHaveURL(/#home$/);
});

test('Chuyên sâu 1: bài tạm soạn có nhãn, mở bài → khung bài học', async ({ page }) => {
  await start(page, seen(), '#chuyen-sau-1');
  await expect(page.locator('a.lrow[href="#b2"] .tag.me')).toHaveText('Tạm soạn');
  await page.locator('a.lrow[href="#b1"]').click();
  await expect(page.locator('#view h1')).toHaveText('Bài 1: Bài thử 1');
  await expect(page.locator('a.back')).toHaveText('← Chuyên sâu 1');
});

test('bài học: thước, tab, bộ lọc, ⭐ từ khó, danh sách từ', async ({ page }) => {
  await start(
    page,
    {
      ...seen(),
      w: {
        หนึ่ง: { c: 3, x: 0, st: 3, dd: ['a', 'b'], rc: 1 },
        สอง: { c: 3, x: 0, st: 3, dd: ['a'] },
      },
      s: { 'b1-0': { c: 2, x: 0, st: 2 } },
    },
    '#b1',
  );
  await expect(page.getByTestId('meter-words').locator('b')).toHaveText('1/6');
  await expect(page.getByTestId('meter-sents').locator('b')).toHaveText('1/3');
  const tabs = page.locator('nav.ltabs a');
  await expect(tabs).toHaveText(['🃏 Từ vựng', '🧱 Dịch câu', '🎲 Tổng hợp']);
  await expect(tabs.first()).toHaveAttribute('aria-current', 'page');

  const f = page.getByTestId('word-filters');
  await expect(f.locator('.fchip').nth(1)).toHaveText('Chưa thuộc 5');
  await f.locator('.fchip').nth(1).click();
  await expect(page.getByTestId('word-filters').locator('.fchip').nth(1)).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  // Danh sách từ: ⭐ đánh dấu khó → S.h, bộ ⭐ đếm lại.
  await page.locator('details.list summary').click();
  const row = page.locator('.wrow').first();
  await expect(row.locator('.wth')).toHaveText('หนึ่ง');
  await expect(row.locator('.tipmini')).toHaveText('Mẹo thử: số một.');
  await row.locator('.star').click();
  await expect(row.locator('.star')).toHaveText('⭐ Từ khó');
  expect((await store(page)).h).toEqual({ หนึ่ง: 1 });

  // Trò theo kỹ năng: có nhóm 🎧 Nghe; bấm trò → báo đợt M14.2 (chưa có máy trò chơi).
  await expect(page.locator('h3.cat').first()).toContainText('🎧 Nghe');
  expect(await axe(page)).toEqual([]);
  // M14.2: bấm ô trò mở trò (chi tiết ở games.spec).
  await page.locator('.tile[data-game="flash"]').click();
  await expect(page.locator('#gTitle')).toHaveText('Thẻ ghi nhớ');
});

test('tab chưa làm giữ đầu bài + báo đợt; Loại từ có nhóm luyện loại từ', async ({ page }) => {
  await start(page, seen(), '#b1-dich');
  await expect(page.locator('#view h1')).toHaveText('Bài 1: Bài thử 1');
  await expect(page.locator('nav.ltabs a[aria-current="page"]')).toHaveText('🧱 Dịch câu');
  await expect(page.getByTestId('soon-wave')).toContainText('M14.3');

  await page.goto('/#lt');
  await expect(page.locator('nav.ltabs a').first()).toHaveText('🗺️ Sơ đồ');
  await expect(page.locator('.ltpractice h3')).toContainText('Luyện loại từ');
  await expect(page.locator('.ltpractice .tile[data-game="ltree"]')).toBeVisible();
  // Trò bị bỏ ở gốc (DROPV) không hiện.
  await expect(page.locator('.tile[data-game="ltf"]')).toHaveCount(0);
  await expect(page.locator('.tile[data-game="odd"]')).toHaveCount(0);
});

test('Cụm từ giao tiếp là một bài (như gốc), về Trang chính', async ({ page }) => {
  await start(page, seen(), '#cum-tu');
  await expect(page.locator('#view h1')).toHaveText('Cụm từ giao tiếp');
  await expect(page.locator('a.back')).toHaveText('← Trang chính');
});
