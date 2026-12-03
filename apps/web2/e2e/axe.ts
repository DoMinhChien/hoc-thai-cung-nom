import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

/**
 * Lỗi axe mức serious / critical. **Tắt `color-contrast`**: V2 chép nguyên màu của bản học viên
 * (vd. số bài `#F7B731` trên nền trắng 1,8:1, chữ phụ thẻ trò 4,3:1). Owner chọn giữ y hệt
 * (2026-12-04, ROADMAP "Việc chờ owner"); mọi luật axe khác vẫn kiểm.
 */
export async function axeSerious(page: Page): Promise<string[]> {
  const r = await new AxeBuilder({ page }).disableRules(['color-contrast']).analyze();
  return r.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => v.id);
}
