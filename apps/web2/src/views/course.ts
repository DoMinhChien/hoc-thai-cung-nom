/** Danh sách bài của khóa — port 1:1 `vCourse` của bản học viên. */
import { CS1ALL, CS1L, CS2ALL, CS2L, JK, LTL, type Lesson } from '../data/lessons';
import { h } from '../lib/dom';
import { lprog, useLesson } from '../lib/lesson';
import { credit } from '../lib/ui';

const PAL = [
  '#FF6B6B',
  '#FF9F43',
  '#F7B731',
  '#20BF6B',
  '#0FB9B1',
  '#2D98DA',
  '#3867D6',
  '#8854D0',
  '#EB3B5A',
  '#FA8231',
  '#26DE81',
  '#A55EEA',
  '#4B7BEC',
];

/** Thứ tự bài Chuyên sâu 2: theo số bài, Loại từ (3) và ใจ & ขี้ (9) chen vào đúng chỗ. */
export const cs2Order = (): Lesson[] =>
  [...CS2L, LTL, JK]
    .sort((a, b) => (a.num || a.order || 0) - (b.num || b.order || 0))
    .concat([CS2ALL]);

export function vCourse(v: HTMLElement, c: 1 | 2): void {
  v.innerHTML = '';
  useLesson(null);
  const row = (L: Lesson, i: number) => {
    const [k, n] = lprog(L);
    return h(
      'a',
      { class: 'lrow', href: '#' + L.id, style: '--c:' + PAL[i % PAL.length] },
      h('span', { class: 'lnum' }, L.num ? String(L.num) : L.mix ? '∞' : L.badge || 'ใจ'),
      h(
        'span',
        { class: 'lt' },
        h('b', {}, L.n),
        h('span', { class: 'th', lang: 'th' }, L.th),
        L.draft ? h('span', { class: 'tag me' }, 'Tạm soạn') : null,
        h('span', { class: 'bar' }, h('i', { style: 'width:' + (n ? (k / n) * 100 : 0) + '%' })),
      ),
      h('span', { class: 'lk' }, k + '/' + n),
    );
  };
  v.append(h('a', { class: 'back', href: '#home' }, '← Trang chính'));
  if (c === 1)
    v.append(
      h(
        'header',
        { class: 'top' },
        h('div', { class: 'badge', 'aria-hidden': 'true' }, '📗'),
        h(
          'div',
          {},
          h('h1', {}, 'Chuyên sâu 1'),
          h('p', {}, 'Khóa A1: 12 bài, mỗi bài có từ vựng và dịch câu'),
        ),
      ),
      credit(),
      h('div', { class: 'lessons' }, [...CS1L, CS1ALL].map(row)),
    );
  else
    v.append(
      h(
        'header',
        { class: 'top' },
        h('div', { class: 'badge', 'aria-hidden': 'true' }, '📘'),
        h('div', {}, h('h1', {}, 'Chuyên sâu 2'), h('p', {}, 'Khóa A2: các bài ngữ pháp')),
      ),
      credit(),
      h('div', { class: 'lessons' }, cs2Order().map(row)),
      h('p', { class: 'note' }, 'Bài 4 và bài 8 là bài tập, sẽ thêm khi có đáp án của cô.'),
    );
}
