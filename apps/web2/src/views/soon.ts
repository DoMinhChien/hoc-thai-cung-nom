/** Màn chưa port sang V2 — giữ URL hash của gốc, báo đợt sẽ làm (ROADMAP M14). */
import { h } from '../lib/dom';

export function vSoon(v: HTMLElement, title: string, wave: string): void {
  v.innerHTML = '';
  v.append(
    h('a', { class: 'back', href: '#home' }, '← Trang chính'),
    h(
      'header',
      { class: 'top' },
      h('div', { class: 'badge', 'aria-hidden': 'true' }, '🚧'),
      h(
        'div',
        {},
        h('h1', { 'data-testid': 'soon-title' }, title),
        h('p', {}, 'Đang làm lại cho V2'),
      ),
    ),
    h(
      'p',
      { class: 'note', 'data-testid': 'soon-wave' },
      `Màn này sẽ có ở đợt ${wave} (giống hệt bản của học viên).`,
    ),
  );
}
