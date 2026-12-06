/**
 * Thành phần giao diện dùng chung — port 1:1 `ico`, `mascot`, `credit`, `starBtn`, `tipsFor`,
 * `chip`, `tiles`, `starsTxt`, `bkey`, `thNumWord`, `clTipsBox` của bản học viên.
 */
import { D } from '../data';
import type { GameMeta } from '../games/catalog';
import { h, toast } from './dom';
import { L } from './lesson';
import { say } from './speech';
import { S, save } from './store';

/** Móc nối tránh vòng import: router gắn `route`, máy trò chơi (M14.2) gắn `intro`. */
export const nav = {
  route: (): void => {},
  intro: null as null | ((g: GameMeta) => void),
};

export function ico(n: string, c: string, cls?: string): HTMLSpanElement {
  const s = h('span', {
    class: 'ico' + (cls ? ' ' + cls : ''),
    style: '--c:' + c,
    'aria-hidden': 'true',
  });
  s.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    (D.ICP?.[n] ?? '') +
    '</svg>';
  return s;
}

/**
 * Rùa linh vật: gốc là ảnh `/_blob/…` (agent không tải được — spec V2 §5). V2 đọc
 * `public/v2/turtle.png` khi owner bổ sung file; chưa có → ảnh trống như gốc mở qua `file://`.
 */
export const TURTLE_SRC = import.meta.env.BASE_URL + 'v2/turtle.png';

export function mascot(n: string, cls?: string): HTMLSpanElement {
  const s = h('span', {
    class: 'masc' + (cls ? ' ' + cls : '') + (n === 'logo' ? ' turtle' : ''),
    'aria-hidden': 'true',
  });
  if (n === 'logo') {
    s.append(h('img', { src: TURTLE_SRC, alt: '', draggable: 'false' }));
    return s;
  }
  s.innerHTML = '<svg viewBox="0 0 64 64">' + (D.MASC?.[n] ?? '') + '</svg>';
  return s;
}

export function credit(): HTMLElement {
  return h(
    'div',
    { class: 'credit' },
    h('span', { class: 'cic', 'aria-hidden': 'true' }, '📚'),
    h(
      'span',
      {},
      'Tài liệu của ',
      h('b', {}, 'Tiếng Thái Thạc sĩ Plern – Pin'),
      h('span', { class: 'th', lang: 'th' }, ' (ครูเพลิน – ครูพิณ)'),
    ),
  );
}

/** Nút ⭐ đánh dấu từ khó (`S.h`) / câu khó (`S.hs`). */
export function starBtn(o: { th?: string; id?: string | number }, kind?: 's'): HTMLButtonElement {
  const key = kind === 's' ? 'hs' : 'h';
  const map = ((S as Record<string, unknown>)[key] ??= {}) as Record<string, number>;
  const id = String(kind === 's' ? o.id : o.th);
  const b = h('button', { type: 'button', class: 'star' });
  const upd = () => {
    const on = !!map[id];
    b.textContent = on ? (kind === 's' ? '⭐ Câu khó' : '⭐ Từ khó') : '☆ Đánh dấu khó';
    b.setAttribute('aria-pressed', String(on));
  };
  b.onclick = (e) => {
    e.stopPropagation();
    if (map[id]) delete map[id];
    else map[id] = 1;
    save();
    upd();
  };
  upd();
  return b;
}

/** Mẹo nhớ của từ — gốc trả về sớm chỉ `TIPS[w.th]` (phần tự sinh mẹo phía sau không chạy). */
export const tipsFor = (w: { th: string }): string[] => {
  const t = D.TIPS?.[w.th];
  return t ? [t] : [];
};

export const starsTxt = (n: number): string => '★'.repeat(n) + '☆'.repeat(3 - n);

/** Khoá điểm cao nhất `S.best`: `<bài>:<trò>`. */
export const bkey = (id: string): string => (L.LES ? L.LES.id : 'x') + ':' + id;

const skc = (g: GameMeta): string => {
  const k = D.SSK?.[g.id] || D.VSK?.[g.id] || 'read';
  return D.PAL?.[k] ?? '';
};

export function tiles(list: GameMeta[]): HTMLElement {
  return h(
    'div',
    { class: 'tiles' },
    list.map((g) => {
      const b = S.best[bkey(g.id)] as { stars: number } | undefined;
      return h(
        'button',
        {
          type: 'button',
          class: 'tile',
          style: '--tc:' + skc(g),
          'data-game': g.id,
          onclick: () =>
            nav.intro ? nav.intro(g) : toast('Trò chơi đang làm lại cho V2 (đợt M14.2)'),
        },
        h('span', { class: 'ic', 'aria-hidden': 'true' }, g.i),
        h('b', {}, g.n),
        h('small', {}, g.d),
        b ? h('span', { class: 'stars', 'aria-label': b.stars + ' sao' }, starsTxt(b.stars)) : null,
      );
    }),
  );
}

export function chip(
  cur: string,
  val: string,
  label: string,
  set: (v: string) => void,
  th?: boolean,
): HTMLButtonElement {
  return h(
    'button',
    {
      type: 'button',
      class: 'fchip',
      'aria-pressed': String(cur === val),
      onclick: () => {
        set(val);
        nav.route();
      },
    },
    th ? h('span', { class: 'th', lang: 'th' }, label) : label,
  );
}

/** Số → chữ Thái (đọc ngày, năm Phật lịch). */
export function thNumWord(n: number): string {
  const TDIG = D.TDIG ?? [];
  if (!n) return TDIG[0] ?? '';
  let s = '';
  const th = Math.floor(n / 1000),
    hu = Math.floor((n % 1000) / 100),
    te = Math.floor((n % 100) / 10),
    u = n % 10;
  if (th) s += TDIG[th] + 'พัน';
  if (hu) s += TDIG[hu] + 'ร้อย';
  if (te) s += te === 1 ? 'สิบ' : te === 2 ? 'ยี่สิบ' : TDIG[te] + 'สิบ';
  if (u) s += u === 1 && n > 10 ? 'เอ็ด' : TDIG[u];
  return s;
}

/** Hộp "💡 Mẹo nhớ nhanh" của bài Loại từ. */
export function clTipsBox(open: boolean): HTMLElement {
  const tips = ((D.CLTIPS ?? []) as string[][]).concat(D.CLREP ? [D.CLREP] : []);
  return h(
    'details',
    { class: 'cltips', open: !!open },
    h('summary', {}, '💡 Mẹo nhớ nhanh: vật nào dùng loại từ nào (' + tips.length + ' mẹo)'),
    h(
      'div',
      { class: 'cltgrid' },
      tips.map(([ic, q, c, why, ex, note]) =>
        h(
          'div',
          { class: 'cltip' },
          h(
            'div',
            { class: 'clth' },
            h('span', { class: 'clti' }, ic),
            h('div', {}, h('small', {}, q), h('b', { class: 'th', lang: 'th' }, c)),
          ),
          h('p', {}, why),
          h(
            'button',
            {
              type: 'button',
              class: 'cltex th',
              lang: 'th',
              onclick: () => say(ex!.split(' · ')[0]),
            },
            '🔊 ' + ex,
          ),
          note ? h('small', { class: 'cltn' }, '⚠️ ' + note) : null,
        ),
      ),
    ),
  );
}
