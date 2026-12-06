/**
 * Máy trò chơi — port 1:1 phần "game shell" của bản học viên: `openGame`, `hud` (+ pager),
 * `later` / `every`, `closeGame`, `finish` (sao, kỷ lục, confetti, từ cần ôn, ⭐ đánh dấu),
 * `wrongW`, `intro`, `gameList` / `renderSide` (🔀 đổi trò ngay trong game).
 *
 * Gốc dùng biến toàn cục `G`, `CURG`, `CHAIN` → ở đây là `G` (export, đọc qua `game()`),
 * `CURG`, `CHAIN`. `intro` của gốc trả về sớm (chạy thẳng trò) — giữ đúng như vậy.
 */
import { D } from '../data';
import type { Sent, Word } from '../data/lessons';
import { $, h, must, toast } from '../lib/dom';
import { confetti, burst } from '../lib/fx';
import { L } from '../lib/lesson';
import { setBurstHook, sfx } from '../lib/sound';
import { say } from '../lib/speech';
import { S, markW, save, setGameCtx } from '../lib/store';
import { bkey, mascot, nav, skc, starBtn } from '../lib/ui';
import { VGAMES, type GameMeta } from './catalog';

/** Mục trong danh sách "cần ôn lại": từ, câu, hoặc mục tự tạo (số, giờ). */
export type Item = { th: string; s?: string; vi?: string; id?: string | number };

export interface Game {
  id: string;
  title: string;
  again: (x?: Item[]) => void;
  right: number;
  total: number;
  score: number;
  wrong: Set<Item>;
  seen: Set<Word>;
  seenS: Set<Sent>;
  timers: ReturnType<typeof setTimeout>[];
  kind: 'w' | 's';
  cleanup?: (() => void) | null;
}

/** Trò có hàm chơi (gốc: `g.f` trong `VGAMES` / `SGAMES`). */
export type Playable = GameMeta & { f: () => void };

let G: Game | null = null;
/** Trò đang chơi — gọi trong thân trò (luôn có sau `openGame`). */
export const game = (): Game => G!;
export const inGame = (): Game | null => G;

export let CURG: GameMeta | null = null;
export const setCurg = (g: GameMeta | null): void => {
  CURG = g;
};
/** Chuỗi "Học liền 5 bước" của cô (`teacherPick`) — có ở đợt sau; `finish` đã hỗ trợ sẵn. */
export let CHAIN: { list: Playable[]; i: number } | null = null;
export const setChain = (c: typeof CHAIN): void => {
  CHAIN = c;
};

/** Hàm chơi theo id — các nhóm trò tự đăng ký (registry). */
const PLAY = new Map<string, () => void>();
export const register = (id: string, f: () => void): void => {
  PLAY.set(id, f);
};
export const playable = (g: GameMeta): Playable | null => {
  const f = PLAY.get(g.id);
  return f ? { ...g, f } : null;
};

export const stage = (): HTMLElement => must('#stage');

export function hud(...items: (string | number | null | undefined)[]): void {
  const pgEl = document.getElementById('gpager');
  if (pgEl) {
    const m = items.map((x) => String(x || '').match(/(\d+)\s*\/\s*(\d+)/)).find(Boolean);
    pgEl.textContent = m ? '◁  ' + m[1] + ' / ' + m[2] + '  ▷' : '';
  }
  const e = must('#hud');
  e.innerHTML = '';
  items.forEach((i) => i != null && e.append(h('span', { class: 'pill' }, i)));
}

export function openGame(id: string, title: string, again: Game['again']): Game {
  closeGame();
  G = {
    id,
    title,
    again,
    right: 0,
    total: 0,
    score: 0,
    wrong: new Set(),
    seen: new Set(),
    seenS: new Set(),
    timers: [],
    kind: 'w',
  };
  setGameCtx(G);
  must('#gTitle').textContent = title;
  must('#game').hidden = false;
  document.body.classList.add('in-game');
  stage().innerHTML = '';
  stage().style.background =
    CURG && CURG.id === id && id !== 'million'
      ? 'color-mix(in srgb, ' + CURG.c + ' 10%, var(--paper))'
      : '';
  hud();
  try {
    renderSide();
  } catch {
    /* gốc: bỏ qua */
  }
  return G;
}

export function later(fn: () => void, ms: number): ReturnType<typeof setTimeout> {
  const g = G!;
  const t = setTimeout(() => {
    if (G === g) fn();
  }, ms);
  g.timers.push(t);
  return t;
}

export function every(fn: () => void, ms: number): ReturnType<typeof setInterval> {
  const g = G!;
  const t = setInterval(() => {
    if (G === g) fn();
  }, ms);
  g.timers.push(t);
  return t;
}

export function closeGame(): void {
  if (G) {
    G.timers.forEach((t) => {
      clearTimeout(t);
      clearInterval(t);
    });
    G.cleanup?.();
  }
  G = null;
  setGameCtx(null);
  const gm = $('#game');
  if (gm) gm.hidden = true;
  document.body.classList.remove('in-game');
  $('.modal')?.remove();
  try {
    speechSynthesis.cancel();
  } catch {
    /* không có TTS */
  }
}

export function wrongW(w: Word): void {
  G?.wrong.add(w);
  markW(w, false);
}

export function finish(extra?: string): void {
  {
    const p = document.getElementById('gpager');
    if (p) setTimeout(() => (p.textContent = ''), 0);
  }
  const g = G;
  if (!g) return;
  g.timers.forEach((t) => {
    clearTimeout(t);
    clearInterval(t);
  });
  g.timers = [];
  g.cleanup?.();
  g.cleanup = null;
  const pct = g.total ? g.right / g.total : 0;
  const stars = pct >= 0.9 ? 3 : pct >= 0.7 ? 2 : pct >= 0.4 ? 1 : 0;
  const bk = bkey(g.id);
  const b = S.best[bk] as { score: number; stars: number } | undefined;
  if (!b || g.score > b.score || stars > b.stars) {
    S.best[bk] = { score: Math.max(g.score, b?.score || 0), stars: Math.max(stars, b?.stars || 0) };
    save();
  }
  if (stars >= 2) {
    confetti();
    sfx.win();
  }
  const wl = [...g.wrong];
  let chainEl: HTMLElement | null = null;
  if (CHAIN && CHAIN.i + 1 < CHAIN.list.length) {
    const ch = CHAIN;
    chainEl = h(
      'button',
      {
        class: 'btn',
        type: 'button',
        style: 'background:#E8590C',
        onclick: () => {
          ch.i++;
          const g2 = ch.list[ch.i]!;
          CURG = g2;
          g2.f();
        },
      },
      '➡ Bước ' + (ch.i + 2) + ': ' + ch.list[ch.i + 1]!.n,
    );
  } else if (CHAIN && CHAIN.i + 1 >= CHAIN.list.length) {
    CHAIN = null;
    chainEl = h('span', { class: 'chdone' }, '🎉 Xong 5 bước cô khuyên!');
  }
  const res = h(
    'div',
    { class: 'res' },
    h(
      'div',
      { class: 'stars', 'aria-label': stars + ' sao' },
      [0, 1, 2].map((k) =>
        h(
          'span',
          { class: 'st' + (k < stars ? ' on' : ''), style: 'animation-delay:' + k * 0.25 + 's' },
          k < stars ? '★' : '☆',
        ),
      ),
    ),
    h(
      'div',
      { class: 'mascot' },
      mascot('logo', 'rm'),
      stars >= 3 ? '🎉' : '',
      h(
        'span',
        { class: 'bubble' },
        stars === 3
          ? 'เก่งมาก! Xuất sắc luôn!'
          : stars === 2
            ? 'ดีมาก! Làm tốt lắm!'
            : stars === 1
              ? 'สู้ๆ! Cố thêm chút nữa!'
              : 'ไม่เป็นไร! Thử lại nhé!',
      ),
    ),
    h(
      'h3',
      {},
      stars === 3
        ? 'Xuất sắc!'
        : stars === 2
          ? 'Tốt lắm!'
          : stars === 1
            ? 'Cố thêm chút nữa!'
            : 'Thử lại nhé!',
    ),
    h(
      'p',
      {},
      extra || 'Đúng ' + g.right + '/' + g.total + (g.score ? ' · ' + g.score + ' điểm' : ''),
    ),
    wl.length
      ? h(
          'div',
          {},
          h('p', { class: 'count' }, g.kind === 's' ? 'Câu cần ôn lại' : 'Từ cần ôn lại'),
          h(
            'div',
            { class: 'wl' },
            wl.map((x) =>
              x.vi
                ? h('button', { type: 'button', class: 'bchip vi', onclick: () => say(x.th) }, x.vi)
                : h(
                    'button',
                    { type: 'button', class: 'bchip', onclick: () => say(x.th) },
                    x.th,
                    h(
                      'small',
                      { class: 'count', style: 'display:block;margin:0;font-family:var(--ui)' },
                      x.s,
                    ),
                  ),
            ),
          ),
        )
      : null,
    g.seen.size || g.seenS.size
      ? h(
          'details',
          { style: 'margin:6px 0 10px' },
          h(
            'summary',
            { style: 'cursor:pointer;font-weight:700' },
            '☆ Đánh dấu từ, câu cần học nhiều',
          ),
          h(
            'div',
            { class: 'seenl' },
            [...g.seen]
              .slice(0, 40)
              .map((w) =>
                h(
                  'div',
                  {},
                  h(
                    'span',
                    {},
                    h('b', { class: 'th', style: 'font-size:18px' }, w.th),
                    ' ',
                    h('small', { class: 'count' }, w.s),
                  ),
                  starBtn(w),
                ),
              ),
            [...g.seenS]
              .slice(0, 20)
              .map((x) =>
                h(
                  'div',
                  {},
                  h(
                    'span',
                    {},
                    h('span', { class: 'th' }, x.th),
                    h('br'),
                    h('small', { class: 'count' }, x.vi),
                  ),
                  starBtn(x, 's'),
                ),
              ),
          ),
        )
      : null,
    h(
      'div',
      { class: 'row' },
      chainEl,
      h('button', { class: 'btn', type: 'button', onclick: () => g.again() }, '🔁 Chơi lại'),
      wl.length >= (g.kind === 's' ? 1 : 2)
        ? h(
            'button',
            { class: 'btn red', type: 'button', onclick: () => g.again(wl) },
            'Chỉ ôn phần sai',
          )
        : null,
      h(
        'button',
        {
          class: 'btn grey',
          type: 'button',
          onclick: () => {
            closeGame();
            nav.route();
          },
        },
        'Chọn trò khác',
      ),
    ),
  );
  stage().innerHTML = '';
  stage().append(res);
  hud();
}

/** Gốc: `intro` trả về sớm — đóng trò cũ, ghi trò đang chọn, chạy luôn (không màn giới thiệu). */
export function intro(g: GameMeta): void {
  const p = playable(g);
  if (!p) {
    // V2: trò chưa port — báo đợt sẽ có (gốc không có nhánh này).
    toast('Trò chơi đang làm lại cho V2 (đợt ' + (g.lt ? 'M14.4' : 'M14.3') + ')');
    return;
  }
  closeGame();
  CURG = g;
  p.f();
}

const okg = (g: GameMeta) => (g.lt ? !!L.LES?.cls : !g.need || g.need());

/** Danh sách trò để đổi ngay trong game (kiểu Wordwall) — cùng loại (từ / câu) với trò đang chơi. */
export function gameList(): { top: GameMeta[]; rest: GameMeta[] } | null {
  if (!L.LES || !CURG) return null;
  // Trò câu (`SGAMES`) có ở M14.3 → hiện chỉ có nhóm từ vựng.
  const pool = VGAMES.filter(okg).filter((g) => PLAY.has(g.id));
  const cur = CURG;
  if (!pool.some((g) => g.id === cur.id)) return null;
  const pick1 = (ids: string[]) =>
    ids.map((id) => pool.find((g) => g.id === id)).filter((g): g is GameMeta => !!g);
  const top = [...pick1(D.TPICK ?? []), ...pick1(D.TWRITE ?? [])];
  const rest = pool.filter((g) => !top.includes(g));
  return { top, rest };
}

export function renderSide(): void {
  const box = $('#gside');
  if (!box) return;
  const gl = gameList();
  must('#game').classList.toggle('has-side', !!gl);
  must('#gSw').hidden = !gl;
  box.innerHTML = '';
  if (!gl) return;
  const item = (g: GameMeta) =>
    h(
      'button',
      {
        type: 'button',
        class: 'gsi' + (CURG && g.id === CURG.id ? ' on' : ''),
        style: '--tc:' + skc(g),
        onclick: () => {
          box.classList.remove('open');
          CHAIN = null;
          CURG = g;
          playable(g)?.f();
        },
      },
      h('span', { class: 'gsic' }, g.i),
      h('span', { class: 'gsn' }, g.n),
    );
  box.append(
    h(
      'div',
      { class: 'gsh' },
      h('b', {}, '🔀 Đổi trò chơi'),
      h('small', {}, 'Cùng bộ từ, không cần thoát ra'),
      h(
        'button',
        {
          type: 'button',
          class: 'gsx',
          'aria-label': 'Đóng',
          onclick: () => box.classList.remove('open'),
        },
        '✕',
      ),
    ),
  );
  const allg = [...new Map([...gl.top, ...gl.rest].map((g) => [g.id, g])).values()];
  (D.SKC ?? []).forEach(([k, tt]) => {
    const l = allg.filter((g) => (D.SSK?.[g.id] || D.VSK?.[g.id] || 'read') === k);
    if (l.length) box.append(h('div', { class: 'gsg' }, tt), ...l.map(item));
  });
  const on = box.querySelector('.gsi.on');
  if (on) setTimeout(() => on.scrollIntoView({ block: 'nearest' }), 50);
}

/** Gắn nút ✕ / 🔀 của khung trò và hiệu ứng `burst` khi đúng / sai trong trò. */
export function initGameShell(): void {
  must('#gX').onclick = () => {
    closeGame();
    nav.route();
  };
  must('#gSw').onclick = () => must('#gside').classList.toggle('open');
  setBurstHook((ok) => {
    if (G) burst(ok);
  });
  nav.intro = intro;
}
