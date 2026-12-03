import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

/**
 * Lỗi axe mức serious / critical. **Tạm tắt `color-contrast`**: V2 chép nguyên màu của bản học viên
 * (vd. số bài `#F7B731` trên nền trắng 1,8:1, chữ phụ thẻ trò 4,3:1) — sửa màu là khác "y hệt"
 * (spec V2 §0). Chờ owner quyết (ROADMAP "Việc chờ owner"); mọi luật axe khác vẫn kiểm.
 */
export async function axeSerious(page: Page): Promise<string[]> {
  const r = await new AxeBuilder({ page }).disableRules(['color-contrast']).analyze();
  return r.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => v.id);
}
