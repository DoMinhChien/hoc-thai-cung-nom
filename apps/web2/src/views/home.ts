/**
 * Trang chính — port 1:1 `vHome`, `dateBanner`, `motdToday`, `motdCard`, `motdPopup`,
 * `seasonGreet` của bản học viên.
 *
 * Khác gốc (spec V2 §4): không có ô "Quản lý học viên" / khóa theo người (`markLocks`, `adminTile`
 * — mọi khóa mở); "Kiểm tra bất chợt" (`qzMaybe`) có ở M14.3.
 */
import { D, HAS_DATA } from '../data';
import { CS1L, CS2L, JK, LTL, type Lesson } from '../data/lessons';
import { h } from '../lib/dom';
import { lprog } from '../lib/lesson';
import { say } from '../lib/speech';
import { S, save } from '../lib/store';
import { curSeason } from '../lib/theme';
import { ico, mascot, thNumWord } from '../lib/ui';
import { onboard } from './onboard';
import { settingsPanel } from './settings';

/** Câu động viên theo ngày (cùng câu cả ngày, đổi mỗi ngày). */
export function motdToday(d = new Date()): [string, string] {
  const M = D.MOTD ?? [];
  if (!M.length) return ['', ''];
  const s = new Date(d.getFullYear(), 0, 0);
  const n = Math.floor((d.getTime() - s.getTime()) / 864e5) + d.getFullYear() * 7;
  const x = M[n % M.length]!;
  return [x[0]!, x[1]!];
}

export function motdCard(): HTMLElement {
  const [q, vi] = motdToday();
  return h(
    'button',
    { type: 'button', class: 'motd', onclick: () => say(q) },
    mascot('logo', 'mt'),
    h(
      'span',
      { class: 'mtx' },
      h('small', {}, '💬 Câu động viên hôm nay'),
      h('b', { class: 'th', lang: 'th' }, q),
      h('span', {}, vi),
    ),
    h('span', { class: 'mspk', 'aria-hidden': 'true' }, '🔊'),
  );
}

/** Popup câu động viên — mỗi ngày 1 lần (`S.motd`). */
export function motdPopup(): void {
  const k = new Date().toDateString();
  if (S.motd === k) return;
  S.motd = k;
  save();
  const [q, vi] = motdToday();
  const md = h('div', {
    class: 'modal',
    onclick: (e: Event) => {
      if (e.target === md) md.remove();
    },
  });
  md.append(
    h(
      'div',
      { class: 'gbox motdpop', 'data-testid': 'motd-popup' },
      mascot('logo', 'mbig'),
      h(
        'div',
        { class: 'mbub' },
        h('small', {}, 'Chào bạn! Câu động viên hôm nay:'),
        h('div', { class: 'th mq', lang: 'th' }, q),
        h('div', { class: 'mvi' }, vi),
      ),
      h(
        'div',
        { class: 'row' },
        h('button', { class: 'btn grey', type: 'button', onclick: () => say(q) }, '🔊 Nghe'),
        h(
          'button',
          { class: 'btn', type: 'button', onclick: () => md.remove() },
          'Vào học thôi! 💪',
        ),
      ),
    ),
  );
  document.body.append(md);
  setTimeout(() => say(q), 400);
}

/** Câu đọc ngày tiếng Thái, vd. "วันพุธที่สาม ธันวาคม พุทธศักราชสองพัน…". */
export function dateRead(d = new Date()): string {
  const wd = D.TDAY?.[d.getDay()] ?? [''];
  const be = d.getFullYear() + 543;
  return (
    'วัน' +
    wd[0] +
    'ที่' +
    thNumWord(d.getDate()) +
    ' ' +
    (D.TMON?.[d.getMonth()] ?? '') +
    ' พุทธศักราช' +
    thNumWord(be)
  );
}

export function dateBanner(d = new Date()): HTMLElement {
  const wd = D.TDAY?.[d.getDay()] ?? ['', '', '', '', ''];
  const dd = d.getDate(),
    mm = d.getMonth(),
    y = d.getFullYear(),
    be = y + 543;
  const read = dateRead(d);
  const mon = D.TMON?.[mm] ?? '';
  return h(
    'button',
    {
      type: 'button',
      class: 'dhead',
      style: '--dc:' + wd[2] + ';color:' + wd[3],
      // Gốc dùng aria-label (tên khác chữ hiển thị — axe label-content-name-mismatch) → V2 dùng title.
      title: 'Hôm nay ' + wd[1] + ' ' + dd + '/' + (mm + 1) + '/' + y + '. Bấm để nghe',
      onclick: () => say(read),
    },
    h('span', { class: 'th dh1', lang: 'th' }, 'วัน' + wd[0] + 'ที่ ' + dd + ' ' + mon),
    h(
      'span',
      { class: 'dh2' },
      h('b', { class: 'th', lang: 'th' }, 'พ.ศ. ' + be),
      '  ·  ' + dd + '/' + (mm + 1) + '/' + y + ' 🔊',
    ),
  );
}

function seasonGreet(): HTMLElement | null {
  const k = curSeason();
  const s = D.SEASONS?.[k];
  if (!s) return null;
  if (k === 'xmas')
    return h(
      'button',
      { type: 'button', class: 'sgreet', onclick: () => say(s.th) },
      mascot('xtree', 'xt'),
      h('span', { class: 'sgt' }, h('b', { class: 'th' }, s.th), h('small', {}, s.vi + ' 🔊')),
      mascot('xtree', 'xt'),
    );
  return h(
    'button',
    { type: 'button', class: 'sgreet', onclick: () => say(s.th) },
    h('span', { class: 'se' }, s.e),
    h('span', {}, h('b', { class: 'th' }, s.th), h('small', {}, ' · ' + s.vi)),
    h('span', { class: 'se' }, s.e),
  );
}

const prog = (list: Lesson[]): [number, number] => {
  let k = 0,
    n = 0;
  list.forEach((L) => {
    const [a, b] = lprog(L);
    k += a;
    n += b;
  });
  return [k, n];
};

export function vHome(v: HTMLElement): void {
  v.innerHTML = '';
  S.goal = S.goal || 50;
  v.append(
    h(
      'header',
      { class: 'top' },
      mascot('logo', 'logo'),
      h('div', { style: 'flex:none;min-width:0' }, h('h1', {}, 'Ôn tiếng Thái')),
      dateBanner(),
    ),
    h(
      'div',
      { class: 'hcredit' },
      '📚 Tài liệu của ',
      h('b', {}, 'Tiếng Thái Thạc sĩ Plern – Pin'),
      h('span', { class: 'th', lang: 'th' }, ' (ครูเพลิน – ครูพิณ)'),
    ),
  );
  if (!HAS_DATA)
    v.append(
      h(
        'p',
        { class: 'draft', 'data-testid': 'no-data' },
        '⚠️ Bản xem thử này chưa có dữ liệu bài học (content-v2/ chưa được commit — chờ owner quyết).',
      ),
    );
  setTimeout(() => {
    if (
      !document.body.contains(v) ||
      (location.hash.replace(/^#/, '') && location.hash !== '#home')
    )
      return;
    if (!S.onb) onboard();
    else motdPopup();
  }, 600);

  const course = (
    href: string,
    ic: string,
    c: string,
    c2: string,
    t: string,
    sub: string,
    desc: string,
    pn: [number, number] | null,
  ) => {
    const p = pn ? (pn[1] ? (pn[0] / pn[1]) * 100 : 0) : null;
    return h(
      'a',
      { class: 'course', href, style: '--c:' + c + ';--c2:' + c2 },
      mascot(ic, 'cm'),
      h(
        'span',
        { class: 'cbody' },
        h('b', {}, t),
        h('small', {}, sub),
        h('span', { class: 'cdesc' }, desc),
        pn
          ? h(
              'span',
              { class: 'cprog' },
              h('span', { class: 'bar' }, h('i', { style: 'width:' + p + '%' })),
              h('em', {}, pn[0] + '/' + pn[1] + ' từ'),
            )
          : null,
      ),
      h('span', { class: 'go', 'aria-hidden': 'true' }, '→'),
    );
  };
  const pr = (href: string, ic: string, c: string, t: string, sub: string) => {
    const m = D.MMAP?.[ic];
    return h(
      'a',
      { class: 'ptile', href, style: '--c:' + c },
      m ? mascot(m, 'tm') : ico(ic, c),
      h('span', { style: 'min-width:0' }, h('b', {}, t), h('small', {}, sub)),
    );
  };
  const sec = (t: string, c: string) =>
    h('h2', { class: 'hsec' }, h('i', { style: 'background:' + c }), t);
  const G = '#1E6B52';

  v.append(
    sec('Khóa học', G),
    h(
      'div',
      { class: 'courses' },
      course(
        '#chuyen-sau-1',
        'book',
        G,
        '#2E9E5B',
        'Chuyên sâu 1',
        'Khóa A1 · 12 bài',
        'Đại từ, chào hỏi, số đếm, thời gian, gọi món, mua bán…',
        prog(CS1L),
      ),
      course(
        '#chuyen-sau-2',
        'owl',
        G,
        '#2E9E5B',
        'Chuyên sâu 2',
        'Khóa A2 · ' + (CS2L.length + 2) + ' bài ngữ pháp',
        'Loại từ, ใจ & ขี้, การ & ความ, ที่, ว่า & ถูก, ไป & มา…',
        prog([...CS2L, LTL, JK]),
      ),
      course(
        '#luyen-nghe',
        'cat',
        '#1C7ED6',
        '#4DABF7',
        'Luyện nghe',
        (D.LISTEN ?? []).length + ' bài nghe của cô',
        'Lời thoại, từ mới và bài luyện theo từng audio',
        null,
      ),
    ),
    seasonGreet() || h('span'),
    motdCard(),
    sec('Luyện thêm', G),
    h(
      'div',
      { class: 'ptiles' },
      pr('#hoi-thoai-ai', 'chat', G, 'Hội thoại AI', 'Nhập vai, sửa lỗi'),
      pr('#cum-tu', 'quote', G, 'Cụm từ giao tiếp', 'Câu nói hằng ngày'),
      pr('#thong-dung', 'star', G, '300 từ thông dụng', 'Nên học trước'),
      pr('#trai-nghia', 'swap', G, 'Trái nghĩa', 'Và đồng nghĩa'),
      pr('#gia-dinh-tu', 'tree', G, 'Cây từ vựng', 'Học theo gốc từ'),
      pr('#tra-tu', 'search', G, 'Tra từ', 'Thái, Việt, phiên âm'),
      pr('#dia-diem', 'pin', G, 'Địa điểm, địa danh', 'Cung điện, chùa, bản đồ'),
      pr('#do-meo', 'quote', G, 'Đố mẹo từ vựng', 'Đọc định nghĩa, đoán từ'),
    ),
    h(
      'a',
      { class: 'wband', href: '#the-gioi' },
      mascot('earth', 'wm'),
      h(
        'span',
        { style: 'min-width:0' },
        h('b', {}, 'Thế giới tiếng Thái'),
        h('small', {}, 'Học qua sở thích · sự thật thú vị, du lịch, phá án, Phật pháp, phiên dịch'),
      ),
      h('span', { class: 'go', 'aria-hidden': 'true' }, '→'),
    ),
    sec('Của tôi', G),
    h(
      'div',
      { class: 'ptiles' },
      pr('#kho-tu', 'inbox', G, 'Kho từ của tôi', (S.my ?? []).length + ' từ'),
      pr('#san-cau', 'fish', G, 'Săn câu', (S.hunt ?? []).length + ' câu'),
      h(
        'button',
        {
          type: 'button',
          class: 'ptile',
          style: '--c:' + G + ';font:inherit;text-align:left;width:100%',
          onclick: settingsPanel,
          'data-testid': 'open-settings',
        },
        mascot('gearface', 'tm'),
        h(
          'span',
          { style: 'min-width:0' },
          h('b', {}, 'Cài đặt'),
          h('small', {}, 'Giọng đọc, mục tiêu tuần'),
        ),
      ),
    ),
  );
}
