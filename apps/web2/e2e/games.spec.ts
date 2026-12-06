/**
 * E2E M14.2 — máy trò chơi + trò từ vựng: mở trò từ ô, chơi hết → kết quả sao / kỷ lục, ôn phần
 * sai, 🔀 đổi trò trong game, ✕ / đổi trang đóng trò, trò chưa port báo đợt. Dữ liệu thử
 * `e2e/fixture/` (b1: 6 từ có hình, 2 nhóm).
 */
import { expect, test, type Page } from '@playwright/test';
import { axeSerious as axe } from './axe';

const KEY = 'thai-a2-jai-khi-v1';
const B1: Record<string, string> = {
  หนึ่ง: 'Một',
  สอง: 'Hai',
  สาม: 'Ba',
  สี่: 'Bốn',
  ห้า: 'Năm',
  หก: 'Sáu',
};

async function start(page: Page, hash: string) {
  await page.goto('/#home');
  await page.evaluate((k) => {
    localStorage.clear();
    const S = { w: {}, s: {}, best: {}, at: 1, onb: 1, motd: new Date().toDateString() };
    localStorage.setItem(k, JSON.stringify(S));
  }, KEY);
  await page.goto('/' + hash);
  await page.reload();
}
const store = (page: Page) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), KEY);
const tile = (page: Page, id: string) => page.locator(`.tile[data-game="${id}"]`);

test('Thẻ ghi nhớ: nhớ hết → 3 sao, kỷ lục, tính "tự nhớ", lịch ôn; Chọn trò khác', async ({
  page,
}) => {
  await start(page, '#b1');
  await tile(page, 'flash').click();
  const game = page.locator('#game');
  await expect(game).toBeVisible();
  await expect(page.locator('#gTitle')).toHaveText('Thẻ ghi nhớ');
  await expect(page.locator('#hud')).toContainText('1/6');
  await expect(page.locator('#gpager')).toHaveText('◁  1 / 6  ▷');
  await page.locator('.fc').click();
  await expect(page.locator('.fc')).toHaveClass(/flip/);
  for (let k = 0; k < 6; k++) await page.getByRole('button', { name: 'Nhớ rồi' }).click();
  const res = page.locator('#stage .res');
  await expect(res).toBeVisible();
  await expect(res.locator('.stars')).toHaveAttribute('aria-label', '3 sao');
  await expect(res).toContainText('Nhớ 6/6 thẻ');
  const S = await store(page);
  expect(S.best['b1:flash']).toEqual({ score: 0, stars: 3 });
  expect(S.w['หนึ่ง']).toMatchObject({ c: 1, st: 1, rc: 1 });
  expect(Object.keys(S.r)).toHaveLength(6);
  await res.getByRole('button', { name: 'Chọn trò khác' }).click();
  await expect(game).toBeHidden();
  await expect(tile(page, 'flash').locator('.stars')).toHaveText('★★★');
});

test('Chưa nhớ hết → 0 sao, danh sách cần ôn, "Chỉ ôn phần sai" chơi lại đúng các thẻ đó', async ({
  page,
}) => {
  await start(page, '#b1');
  await tile(page, 'flash').click();
  for (let k = 0; k < 6; k++) {
    const nx = k < 2 ? 'Nhớ rồi' : 'Chưa nhớ';
    await page.getByRole('button', { name: nx }).click();
  }
  const res = page.locator('#stage .res');
  await expect(res.locator('.stars')).toHaveAttribute('aria-label', '0 sao');
  await expect(res.locator('.wl .bchip')).toHaveCount(4);
  await res.getByRole('button', { name: 'Chỉ ôn phần sai' }).click();
  await expect(page.locator('#hud')).toContainText('1/4');
});

test('Nối từ: nối đúng hết → kết quả; nối sai → rung, từ vào danh sách ôn', async ({ page }) => {
  await start(page, '#b1');
  await tile(page, 'link').click();
  await expect(page.locator('#gTitle')).toHaveText('Nối từ');
  let first = true;
  while (await page.locator('.link').isVisible()) {
    const left = page.locator('.lcol').first().locator('.lbtn:not(.done)');
    if (!(await left.count())) {
      await page.waitForTimeout(800);
      continue;
    }
    const th = (await left.first().textContent())!;
    await left.first().click();
    if (first) {
      // Một lần sai có chủ đích.
      const wrong = page
        .locator('.lcol')
        .nth(1)
        .locator('.lbtn:not(.done)')
        .filter({ hasNotText: B1[th]! })
        .first();
      await wrong.click();
      await expect(wrong).toHaveClass(/shake/);
      first = false;
    }
    await page.locator('.lcol').nth(1).locator('.lbtn', { hasText: B1[th]! }).click();
    await page.waitForTimeout(50);
    if (await page.locator('#stage .res').isVisible()) break;
  }
  const res = page.locator('#stage .res');
  await expect(res).toBeVisible();
  // 6 từ → vòng 1 có 5 từ, vòng 2 chỉ 1 từ nên bị bỏ (gốc: mỗi vòng ≥ 2 từ).
  await expect(res).toContainText('Đúng 4/5');
  await expect(res.locator('.wl .bchip')).toHaveCount(1);
});

test('🔀 đổi trò trong game (cùng bộ từ), ✕ và đổi trang đóng trò', async ({ page }) => {
  await start(page, '#b1');
  await tile(page, 'quiz').click();
  await expect(page.locator('#gTitle')).toHaveText('Đố vui');
  const side = page.locator('#gside');
  // Như gốc: màn ≥ 900px luôn hiện cột đổi trò (ẩn nút 🔀); màn hẹp bấm 🔀 để mở.
  if (await page.locator('#gSw').isVisible()) {
    await page.locator('#gSw').click();
    await expect(side).toHaveClass(/open/);
  }
  await expect(side).toBeVisible();
  await expect(side.locator('.gsi.on')).toContainText('Đố vui');
  await side.locator('.gsi', { hasText: 'Lật thẻ tìm cặp' }).click();
  await expect(page.locator('#gTitle')).toHaveText('Lật thẻ tìm cặp');
  await expect(page.locator('.mcard')).toHaveCount(12);
  await page.locator('#gX').click();
  await expect(page.locator('#game')).toBeHidden();
  await tile(page, 'spell').click();
  await expect(page.locator('#game')).toBeVisible();
  await page.evaluate(() => (location.hash = '#home'));
  await expect(page.locator('#game')).toBeHidden();
  await expect(page.locator('body')).not.toHaveClass(/in-game/);
});

test('trò có hình, Nuôi gà con, Đố vui: mở được và không lỗi axe', async ({ page }) => {
  await start(page, '#b1');
  for (const id of ['piclisten', 'picmatch', 'pet', 'quiz', 'miss', 'sort', 'wquick']) {
    await tile(page, id).click();
    await expect(page.locator('#game')).toBeVisible();
    await expect(page.locator('#stage .gbox').first()).toBeVisible();
    if (id === 'quiz') expect(await axe(page)).toEqual([]);
    await page.locator('#gX').click();
  }
});

test('trò chưa port (luyện loại từ) → báo đợt, không mở khung trò', async ({ page }) => {
  await start(page, '#lt');
  await page.locator('.ltpractice .tile').first().click();
  await expect(page.locator('#toast')).toContainText('đợt M14.4');
  await expect(page.locator('#game')).toBeHidden();
});
