/**
 * Khung bài học — port 1:1 `lessonHead` (tab, 2 thước, nhãn bài tạm soạn), `vTuVung` (bộ lọc từ,
 * trò theo kỹ năng `SKC`, danh sách từ, ⭐ từ khó) và `polishList` của bản học viên.
 */
import { D } from '../data';
import { hasVideo, type Lesson } from '../data/lessons';
import { VGAMES, type GameMeta } from '../games/catalog';
import { h, must } from '../lib/dom';
import { L, lprog } from '../lib/lesson';
import { spk } from '../lib/speech';
import { S, knownS, knownW } from '../lib/store';
import { chip, clTipsBox, nav, starBtn, tiles, tipsFor } from '../lib/ui';

export type Tab = '' | '-dich' | '-mix' | '-tom-tat' | '-video' | '-cap' | '-nghe';

/** Các tab của bài, theo thứ tự gốc: [Video] [Tóm tắt/Sơ đồ] Từ vựng · Dịch câu · Tổng hợp. */
export function lessonTabs(x: Lesson): [Tab, string][] {
  const tabs: [Tab, string][] = [
    ['', '🃏 Từ vựng'],
    ['-dich', '🧱 Dịch câu'],
    ['-mix', '🎲 Tổng hợp'],
  ];
  const vid = hasVideo(x);
  if (vid) tabs.unshift(['-video', '🎬 Video']);
  if (x.summary)
    tabs.splice(vid ? 1 : 0, 0, [
      '-tom-tat',
      x.id === 'lt'
        ? '🗺️ Sơ đồ'
        : x.id === 'kho-tu'
          ? '✏️ Thêm từ'
          : x.id === 'san-cau'
            ? '🎣 Săn câu'
            : '📘 Tóm tắt',
    ]);
  return tabs;
}

export function lessonHead(tab: Tab): HTMLElement {
  const x = L.LES!;
  const v = must('#view');
  v.innerHTML = '';
  const [k, n] = lprog(x);
  const ks = x.sents.filter(knownS).length;
  const cs1 = x.sec === 1 || x.id === 'cs1-all';
  const cs2 = x.sec === 2 || x.id === 'cs2-all';
  v.append(
    h(
      'a',
      { class: 'back', href: cs1 ? '#chuyen-sau-1' : cs2 ? '#chuyen-sau-2' : '#home' },
      cs1 ? '← Chuyên sâu 1' : cs2 ? '← Chuyên sâu 2' : '← Trang chính',
    ),
    h(
      'header',
      { class: 'top' },
      h(
        'div',
        { class: 'badge', 'aria-hidden': 'true' },
        x.num ? String(x.num) : x.mix ? '∞' : x.badge || 'ใจ',
      ),
      h(
        'div',
        {},
        h('h1', {}, (x.num ? 'Bài ' + x.num + ': ' : '') + x.n),
        h('p', x.id === 'jk' ? {} : { class: 'th', lang: 'th', style: 'font-size:18px' }, x.th),
      ),
    ),
    h(
      'div',
      { class: 'meters' },
      h(
        'div',
        { class: 'meter', 'data-testid': 'meter-words' },
        h('small', {}, 'Từ đã thuộc'),
        h('b', {}, k + '/' + n),
        h('div', { class: 'bar' }, h('i', { style: 'width:' + (n ? (k / n) * 100 : 0) + '%' })),
      ),
      h(
        'div',
        { class: 'meter', 'data-testid': 'meter-sents' },
        h('small', {}, 'Câu dịch đã thuộc'),
        h('b', {}, ks + '/' + x.sents.length),
        h(
          'div',
          { class: 'bar' },
          h('i', { style: 'width:' + (ks / Math.max(1, x.sents.length)) * 100 + '%' }),
        ),
      ),
    ),
    h(
      'nav',
      { class: 'ltabs', 'aria-label': 'Phần học' },
      lessonTabs(x).map(([suf, lab]) =>
        h('a', { href: '#' + x.id + suf, 'aria-current': suf === tab ? 'page' : 'false' }, lab),
      ),
    ),
  );
  if (x.draft)
    v.append(
      h(
        'p',
        { class: 'draft' },
        'Bài này mình tạm soạn theo chủ đề vì file scan trên Drive chưa đọc được chữ. Gửi ảnh tài liệu để mình cập nhật đúng theo bài của cô.',
      ),
    );
  return v;
}

/** Tab chưa port sang V2: giữ đầu bài (tab, thước) + báo đợt sẽ làm. */
export function vLessonSoon(tab: Tab, wave: string): void {
  const v = lessonHead(tab);
  v.append(
    h(
      'p',
      { class: 'note', 'data-testid': 'soon-wave' },
      `Phần này đang làm lại cho V2 — có ở đợt ${wave} (giống hệt bản của học viên).`,
    ),
  );
}

const okg = (g: GameMeta) => (g.lt ? !!L.LES?.cls : !g.need || g.need());

export function vTuVung(): void {
  const v = lessonHead('');
  const x = L.LES!;
  const { WORDS, GROUPS } = L;
  const set = (val: string) => (L.WF = val);
  const weak = WORDS.filter((w) => !knownW(w)).length;
  const sel = h(
    'select',
    {
      class: 'fchip',
      'aria-label': 'Chọn nhóm',
      onchange: (e: Event) => {
        L.WF = (e.target as HTMLSelectElement).value || 'all';
        nav.route();
      },
    },
    h('option', { value: '' }, x.mix ? 'Theo bài ▾' : 'Theo nhóm ▾'),
    Object.entries(GROUPS).map(([k, g]) =>
      h(
        'option',
        { value: k, selected: L.WF === k },
        (x.id === 'jk' ? (g.fam === 'jai' ? 'ใจ: ' : 'ขี้: ') : '') + g.n,
      ),
    ),
  );
  const chips = [chip(L.WF, 'all', 'Tất cả ' + WORDS.length, set)];
  if (x.id === 'jk')
    chips.push(chip(L.WF, 'jai', 'ใจ', set, true), chip(L.WF, 'khi', 'ขี้', set, true));
  chips.push(
    chip(L.WF, 'weak', 'Chưa thuộc ' + weak, set),
    chip(L.WF, 'hard', '⭐ Từ khó ' + WORDS.filter((w) => S.h?.[w.th]).length, set),
  );
  const lt = x.cls ? VGAMES.filter((g) => g.lt && okg(g)) : [];
  const rest = VGAMES.filter((g) => !g.lt && okg(g));
  v.append(
    h('h2', {}, 'Chọn bộ từ'),
    h('div', { class: 'filters', 'data-testid': 'word-filters' }, chips, sel),
    h('h2', {}, 'Chọn dạng bài tập'),
    lt.length
      ? h(
          'div',
          { class: 'ltpractice' },
          h(
            'h3',
            { class: 'cat', style: 'font-size:17px' },
            '🏷️ Luyện loại từ · ' + lt.length + ' trò',
          ),
          h(
            'p',
            { class: 'count', style: 'text-align:left;margin:0 0 6px' },
            'Chọn đúng loại từ cho danh từ, theo sơ đồ của cô.',
          ),
          clTipsBox(false),
          tiles(lt),
        )
      : h('span'),
    ...(D.SKC ?? []).flatMap(([k, tt]) => {
      const l = rest.filter((g) => (D.VSK?.[g.id] || 'read') === k);
      return l.length ? [h('h3', { class: 'cat' }, tt + ' · ' + l.length + ' trò'), tiles(l)] : [];
    }),
    h(
      'p',
      { class: 'note' },
      'Một từ được tính là đã thuộc khi bạn trả lời đúng 3 lần liên tiếp, đúng ở ít nhất 2 ngày khác nhau, và đã tự nhớ lại được (viết hoặc nói ra) ít nhất 1 lần.',
    ),
  );
  const tips = (S.tips ?? {}) as Record<string, string>;
  v.append(
    h(
      'details',
      { class: 'list' },
      h('summary', {}, 'Xem danh sách từ (' + WORDS.length + ')'),
      WORDS.map((w) =>
        h(
          'div',
          { class: 'wrow' },
          h(
            'div',
            { class: 'wtx' },
            h('div', { class: 'th wth', lang: 'th' }, w.th + (w.alt ? ' = ' + w.alt : '')),
            h('small', {}, w.s),
            ...tipsFor(w)
              .slice(0, 2)
              .map((t) => h('div', { class: 'tipmini' }, t)),
            tips[w.th] ? h('div', { class: 'tipmini' }, '📝 ' + tips[w.th]) : null,
            h('div', { class: 'wbtns' }, spk(w.th), starBtn(w)),
          ),
          w.e ? h('span', { class: 'wpic', 'aria-hidden': 'true' }, w.e) : null,
        ),
      ),
    ),
  );
  polishList(x);
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

/** Chuyên sâu 2: danh sách từ mở sẵn, chia mục La Mã theo nhóm của tài liệu cô. */
export function polishList(x: Lesson): void {
  if (x.sec !== 2) return;
  const v = must('#view');
  const det = v.querySelector<HTMLDetailsElement>('details.list');
  const navEl = v.querySelector('.ltabs');
  if (!det || !navEl) return;
  det.open = x.id !== 'lt';
  det.classList.add('pdfl');
  const sm = det.querySelector('summary');
  if (sm) sm.textContent = '📄 Danh sách từ vựng theo tài liệu của cô (' + L.WORDS.length + ' từ)';
  const rows = [...det.querySelectorAll('.wrow')];
  rows.forEach((r, i) => {
    const w = L.WORDS[i];
    if (!w) return;
    if ((i === 0 || L.WORDS[i - 1]!.g !== w.g) && x.groups[w.g]) {
      const n = Object.keys(x.groups).indexOf(w.g);
      r.before(h('h4', { class: 'wgh' }, ROMAN[n] + '. ' + x.groups[w.g]!.n));
    }
  });
  if (x.id === 'lt') {
    const note = v.querySelector('p.note');
    if (note) note.after(det);
    else v.append(det);
  } else navEl.after(det);
}
