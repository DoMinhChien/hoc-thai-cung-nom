/**
 * Trò từ vựng (đợt M14.2) — port 1:1 các trò `VGAMES` mà bản học viên còn hiện (sau `DROPV`):
 * `gFlash`, `gQuiz` (Đố vui / Nghe và chọn / Nghe chọn chữ), `gMatch`, `gLink`, `gSort`, `gSpell`,
 * `gMiss`, `gPicListen`, `gPicMatch`, `gPet`.
 */
import { D } from '../data';
import type { Word } from '../data/lessons';
import { clamp, graphemes, h, pick, shuffle, toast } from '../lib/dom';
import { confetti } from '../lib/fx';
import { L, wpool } from '../lib/lesson';
import { sfx } from '../lib/sound';
import { say, spk } from '../lib/speech';
import { S, TMUL, markW, save } from '../lib/store';
import { starBtn } from '../lib/ui';
import { every, finish, game, hud, later, openGame, stage, wrongW, type Item } from './engine';
import {
  crop,
  hasSilent,
  mcq,
  mut,
  near,
  pickEmo,
  qtypes,
  silentVariants,
  tipBox,
  ygBtn,
  type QType,
} from './q';

const ws = (x?: Item[]): Word[] => (x as Word[] | undefined) || wpool();

export function gFlash(words: Word[]): void {
  openGame('flash', 'Thẻ ghi nhớ', (w) => gFlash(ws(w)));
  const G = game();
  const LES = L.LES!;
  const list = shuffle(words);
  const hasPic = LES.img || L.WORDS.some((w) => w.e);
  let i = 0,
    mode = 'th';
  G.total = list.length;
  const seg = h(
    'div',
    { class: 'seg', role: 'group', 'aria-label': 'Mặt trước của thẻ' },
    [
      ['th', 'Tiếng Thái'],
      ['pic', LES.img ? 'Tranh' : 'Hình'],
      ['vi', 'Nghĩa'],
    ]
      .filter((x) => hasPic || x[0] !== 'pic')
      .map(([k, l]) =>
        h(
          'button',
          {
            type: 'button',
            'aria-pressed': String(k === mode),
            onclick: (e: Event) => {
              mode = k!;
              seg
                .querySelectorAll('button')
                .forEach((b) => b.setAttribute('aria-pressed', 'false'));
              (e.target as HTMLElement).setAttribute('aria-pressed', 'true');
              show();
            },
          },
          l,
        ),
      ),
  );
  const wrap = h('div', { class: 'gbox', style: 'text-align:center' });
  stage().append(wrap);
  function show() {
    const w = list[i]!;
    hud(i + 1 + '/' + list.length, '✓ ' + G.right);
    wrap.innerHTML = '';
    const front = h('div', { class: 'face' });
    if (mode === 'pic')
      front.append(
        LES.img && w.b
          ? crop(w, 1.7)
          : w.e
            ? h('div', { class: 'emo big2' }, w.e)
            : h('div', { class: 'mean' }, w.s),
        h('small', {}, 'Chạm để lật thẻ'),
      );
    else if (mode === 'th')
      front.append(h('div', { class: 'big' }, w.th), h('small', {}, 'Nghĩa là gì? Chạm để lật'));
    else
      front.append(
        ...(w.e ? [h('div', { class: 'emo' }, w.e)] : []),
        h('div', { class: 'mean' }, w.s),
        h('small', {}, 'Tiếng Thái là gì? Chạm để lật'),
      );
    const back = h(
      'div',
      { class: 'face back' },
      LES.img && w.b
        ? (() => {
            const c = crop(w, 1.7);
            c.querySelectorAll('.mask').forEach((m) => m.remove());
            return c;
          })()
        : w.e
          ? h('div', { class: 'emo big2' }, w.e)
          : null,
      h('div', { class: 'mean' }, w.m),
      h(
        'div',
        { class: 'th', style: 'font-size:24px;font-weight:600' },
        w.th +
          (w.alt ? ' = ' + w.alt : '') +
          (w.cls ? ' (' + w.cls.join(', ') + ')' : '') +
          (w.ph ? ' /' + w.ph + '/' : ''),
      ),
      h(
        'div',
        { class: 'row', style: 'margin:0', onclick: (e: Event) => e.stopPropagation() },
        spk(w.th),
        starBtn(w),
        ygBtn(w.th),
      ),
      tipBox(w),
    );
    const fc = h(
      'div',
      { class: 'fc', role: 'button', tabindex: '0', 'aria-label': 'Lật thẻ' },
      h('div', { class: 'fc-in' }, front, back),
    );
    const flip = () => {
      fc.classList.toggle('flip');
      if (fc.classList.contains('flip')) say(w.th);
    };
    fc.onclick = flip;
    fc.onkeydown = (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        flip();
      }
    };
    const next = (ok: boolean) => {
      if (ok) {
        G.right++;
        markW(w, true);
      } else wrongW(w);
      i++;
      if (i >= list.length) finish('Nhớ ' + G.right + '/' + list.length + ' thẻ');
      else show();
    };
    wrap.append(
      seg,
      fc,
      h(
        'div',
        { class: 'row' },
        h('button', { class: 'btn red', type: 'button', onclick: () => next(false) }, 'Chưa nhớ'),
        h('button', { class: 'btn green', type: 'button', onclick: () => next(true) }, 'Nhớ rồi'),
      ),
    );
    requestAnimationFrame(() => {
      const fh = Math.max(front.scrollHeight, back.scrollHeight, 300);
      (fc.firstChild as HTMLElement).style.minHeight = fh + 'px';
    });
  }
  show();
}

export function gQuiz(
  words: Word[],
  n = 10,
  types: QType[] = qtypes(),
  title = 'Đố vui',
  gid = 'quiz',
): void {
  openGame(gid, title, (w) => gQuiz((w as Word[] | undefined) || words, n, types, title, gid));
  const G = game();
  const list = shuffle(words).slice(0, n);
  let i = 0,
    used50 = false,
    usedT = false;
  G.total = list.length;
  function q() {
    const w = list[i]!;
    const type = pick(types);
    let left = 15,
      max = 15;
    const bar = h('i');
    const box = mcq(w, type, (ok) => {
      clearInterval(tm);
      if (ok) {
        G.right++;
        G.score += 100 + left * 10;
      }
      hud(i + 1 + '/' + list.length, '⭐ ' + G.score);
      later(
        () => {
          i++;
          if (i >= list.length) finish();
          else q();
        },
        ok ? 1100 : 2000,
      );
    });
    const f50 = h(
      'button',
      {
        type: 'button',
        disabled: used50,
        onclick: () => {
          used50 = true;
          f50.disabled = true;
          let k = 0;
          box.choices.forEach((c, j) => {
            if (c !== w && k < 2) {
              box.btns[j]!.classList.add('dim');
              box.btns[j]!.disabled = true;
              k++;
            }
          });
        },
      },
      '50:50',
    );
    const fT = h(
      'button',
      {
        type: 'button',
        disabled: usedT,
        onclick: () => {
          usedT = true;
          fT.disabled = true;
          left += 10;
          max += 10;
        },
      },
      '+10 giây',
    );
    stage().innerHTML = '';
    stage().append(h('div', { class: 'gbox' }, h('div', { class: 'timer' }, bar)), box);
    if (n > 3) box.append(h('div', { class: 'life' }, f50, fT));
    hud(i + 1 + '/' + list.length, '⭐ ' + G.score);
    const tm = every(() => {
      left -= 0.1 / TMUL();
      bar.style.width = clamp((left / max) * 100, 0, 100) + '%';
      if (left <= 0) {
        clearInterval(tm);
        box.answer(null);
      }
    }, 100);
  }
  q();
}

export function gMatch(words: Word[]): void {
  openGame('match', 'Lật thẻ tìm cặp', (w) => gMatch(ws(w)));
  const G = game();
  const pool: Word[] = [];
  for (const w of shuffle(words)) {
    if (pool.length >= 6) break;
    if (!pool.some((p) => near(p).includes(w.th))) pool.push(w);
  }
  type Card = { w: Word; t: 'th' | 'vi'; el?: HTMLElement };
  const cards: Card[] = shuffle(
    pool.flatMap((w): Card[] => [
      { w, t: 'th' },
      { w, t: 'vi' },
    ]),
  );
  let open: Card[] = [],
    moves = 0,
    found = 0,
    lock = false;
  const grid = h('div', { class: 'mgrid' });
  const seen = new Set<Word>();
  for (const c of cards) {
    const el = h(
      'button',
      { type: 'button', class: 'mcard', 'aria-label': 'Thẻ úp' },
      h(
        'div',
        { class: 'in' },
        h('div', { class: 'f' }, '?'),
        h(
          'div',
          { class: 'b' + (c.t === 'th' ? ' th' : '') },
          c.t === 'th' ? c.w.th : (c.w.e ? c.w.e + ' ' : '') + c.w.s,
        ),
      ),
    );
    c.el = el;
    el.onclick = () => {
      if (lock || el.classList.contains('open')) return;
      el.classList.add('open');
      if (c.t === 'th') say(c.w.th);
      open.push(c);
      if (open.length === 2) {
        moves++;
        const [a, b] = open as [Card, Card];
        open = [];
        if (a.w === b.w) {
          found++;
          sfx.ok();
          a.el!.classList.add('done');
          b.el!.classList.add('done');
          if (!seen.has(a.w)) markW(a.w, true);
          if (found === pool.length) {
            G.right = pool.length;
            G.total = Math.max(moves, pool.length);
            G.score = Math.max(0, 1000 - moves * 40);
            later(() => finish('Tìm đủ ' + pool.length + ' cặp sau ' + moves + ' lượt lật'), 700);
          }
        } else {
          lock = true;
          sfx.no();
          [a, b].forEach((x) => seen.add(x.w));
          later(() => {
            a.el!.classList.remove('open');
            b.el!.classList.remove('open');
            lock = false;
          }, 900);
        }
        hud('Lượt ' + moves, 'Cặp ' + found + '/' + pool.length);
      }
    };
    grid.append(el);
  }
  stage().append(
    h(
      'div',
      { class: 'gbox' },
      h('p', { class: 'count' }, 'Lật hai thẻ: một thẻ tiếng Thái và một thẻ nghĩa cùng cặp'),
      grid,
    ),
  );
  hud('Lượt 0', 'Cặp 0/' + pool.length);
}

export function gLink(words: Word[]): void {
  openGame('link', 'Nối từ', (w) => gLink(ws(w)));
  const G = game();
  const all = shuffle(words);
  const rounds: Word[][] = [];
  for (let r = 0; r < 3 && all.length; r++) {
    const set: Word[] = [];
    let guard = 0;
    while (all.length && set.length < 5 && guard++ < 200) {
      const w = all.shift()!;
      if (!set.some((x) => near(x).includes(w.th) || x.s === w.s)) set.push(w);
    }
    if (set.length >= 2) rounds.push(set);
  }
  G.total = rounds.reduce((a, r) => a + r.length, 0);
  let ri = 0;
  function round() {
    const set = rounds[ri]!;
    let sel: Word | null = null,
      left = set.length;
    const miss = new Set<Word>();
    const Lc = h('div', { class: 'lcol' }),
      R = h('div', { class: 'lcol' });
    const lb = new Map<Word, HTMLButtonElement>();
    for (const w of shuffle(set)) {
      const b = h(
        'button',
        {
          type: 'button',
          class: 'lbtn th',
          onclick: () => {
            if (b.disabled) return;
            sel = w;
            lb.forEach((x) => x.classList.remove('on'));
            b.classList.add('on');
            say(w.th);
          },
        },
        w.th,
      );
      lb.set(w, b);
      Lc.append(b);
    }
    for (const w of shuffle(set)) {
      const b = h(
        'button',
        {
          type: 'button',
          class: 'lbtn',
          onclick: () => {
            if (b.disabled) return;
            if (!sel) {
              toast('Chọn một từ tiếng Thái bên trái trước');
              return;
            }
            if (sel === w) {
              sfx.ok();
              const a = lb.get(w)!;
              b.disabled = a.disabled = true;
              b.classList.add('done');
              a.classList.add('done');
              a.classList.remove('on');
              if (!miss.has(w)) {
                G.right++;
                markW(w, true);
              }
              sel = null;
              left--;
              hud('Lượt ' + (ri + 1) + '/' + rounds.length, '✓ ' + G.right);
              if (!left)
                later(() => {
                  ri++;
                  if (ri >= rounds.length) finish();
                  else round();
                }, 700);
            } else {
              sfx.no();
              b.classList.add('shake');
              later(() => b.classList.remove('shake'), 400);
              if (!miss.has(sel)) {
                miss.add(sel);
                wrongW(sel);
              }
            }
          },
        },
        (w.e ? w.e + ' ' : '') + w.s,
      );
      R.append(b);
    }
    stage().innerHTML = '';
    stage().append(
      h(
        'div',
        { class: 'gbox' },
        h('p', { class: 'count' }, 'Chạm một từ bên trái, rồi chạm nghĩa của nó bên phải'),
        h('div', { class: 'link' }, Lc, R),
      ),
    );
    hud('Lượt ' + (ri + 1) + '/' + rounds.length, '✓ ' + G.right);
  }
  round();
}

export function gSort(words: Word[]): void {
  openGame('sort', 'Phân nhóm', (w) => gSort(ws(w)));
  const G = game();
  const GROUPS = L.GROUPS;
  const byG: Record<string, Word[]> = {};
  words.forEach((w) => (byG[w.g] = byG[w.g] || []).push(w));
  let gs = Object.keys(byG).filter((g) => byG[g]!.length >= 3);
  if (gs.length < 2) {
    gs = shuffle(Object.keys(GROUPS)).slice(0, 3);
    gs.forEach((g) => (byG[g] = L.WORDS.filter((w) => w.g === g)));
  }
  gs = shuffle(gs).slice(0, 3);
  const items = shuffle(gs.flatMap((g) => shuffle(byG[g]!).slice(0, 4)));
  G.total = items.length;
  let sel: Word | null = null,
    left = items.length;
  const missed = new Set<Word>();
  const bank = h('div', { class: 'bank' });
  const chips = new Map<Word, HTMLButtonElement>();
  items.forEach((w) => {
    const c = h(
      'button',
      {
        type: 'button',
        class: 'bchip',
        'aria-pressed': 'false',
        onclick: () => {
          sel = w;
          chips.forEach((x) => x.setAttribute('aria-pressed', 'false'));
          c.setAttribute('aria-pressed', 'true');
          say(w.th);
          document.querySelectorAll('.bucket').forEach((b) => b.classList.add('armed'));
        },
      },
      w.th,
    );
    chips.set(w, c);
    bank.append(c);
  });
  const buckets = h(
    'div',
    { class: 'buckets' },
    gs.map((g) => {
      const inn = h('div', { class: 'in' });
      const b = h(
        'button',
        { type: 'button', class: 'bucket' },
        h('h4', {}, GROUPS[g]?.n ?? ''),
        h('div', { class: 'count', style: 'text-align:left;margin:0 0 6px' }, GROUPS[g]?.f ?? ''),
        inn,
      );
      b.onclick = () => {
        if (!sel) {
          toast('Chọn một từ trước');
          return;
        }
        if (sel.g === g) {
          sfx.ok();
          inn.append(h('span', {}, sel.th));
          chips.get(sel)!.classList.add('gone');
          if (!missed.has(sel)) {
            G.right++;
            markW(sel, true);
          }
          sel = null;
          left--;
          document.querySelectorAll('.bucket').forEach((x) => x.classList.remove('armed'));
          hud('Còn ' + left, '✓ ' + G.right);
          if (!left) later(finish, 700);
        } else {
          sfx.no();
          b.classList.add('shake');
          later(() => b.classList.remove('shake'), 400);
          if (!missed.has(sel)) {
            missed.add(sel);
            wrongW(sel);
          }
        }
      };
      return b;
    }),
  );
  stage().append(
    h(
      'div',
      { class: 'gbox' },
      h('p', { class: 'count' }, 'Chọn một từ, rồi chạm vào nhóm đúng của nó'),
      bank,
      buckets,
    ),
  );
  hud('Còn ' + left, '✓ 0');
}

export function gSpell(words: Word[]): void {
  openGame('spell', 'Xếp chữ', (w) => gSpell(ws(w)));
  const G = game();
  const list = shuffle(words).slice(0, 8);
  G.total = list.length;
  let i = 0;
  type Tile = { g: string; k: number; el?: HTMLButtonElement };
  function q() {
    const w = list[i]!;
    const gr = graphemes(w.th);
    const dec = new Set<string>();
    gr.forEach((g) => {
      if (g.includes('์') && dec.size < 2) {
        const b = g.replace('์', '');
        if (b && !gr.includes(b)) dec.add(b);
      }
    });
    if (/ห[งญนมยรลว]/.test(w.th) && !gr.includes('อ')) dec.add('อ');
    for (let z = 0; z < 40 && dec.size < 2; z++) {
      const m = mut(pick(gr));
      if (m && !gr.includes(m) && /^[ก-ฮเแโใไ]/.test(m) && Array.from(m).length <= 3) dec.add(m);
    }
    let tiles: Tile[] = shuffle([
      ...gr.map((g, k) => ({ g, k })),
      ...[...dec].map((g) => ({ g, k: -1 })),
    ]);
    if (
      tiles
        .filter((t) => t.k >= 0)
        .map((t) => t.g)
        .join('') === w.th &&
      gr.length > 1
    )
      tiles = tiles.reverse();
    let built: Tile[] = [],
      tries = 0,
      locked = false;
    const slots = h('div', { class: 'slots', 'aria-live': 'polite' });
    const pool = h('div', { class: 'bank' });
    const panel = h('div');
    const showAns = (ok: boolean, rev?: boolean) => {
      locked = true;
      reveal.style.display = 'none';
      const mine = built.map((t) => t.g);
      panel.innerHTML = '';
      panel.append(
        h(
          'div',
          { class: 'rule ' + (ok ? 'okb' : 'badb'), style: 'margin-top:10px;text-align:center' },
          h(
            'p',
            { style: 'margin:0 0 6px;font-weight:800' },
            rev ? '👀 Đáp án' : ok ? '✅ Đúng rồi!' : '❌ Chưa đúng',
          ),
          ok || rev
            ? null
            : h(
                'div',
                { class: 'spcmp' },
                h('small', {}, 'Bạn xếp: '),
                h(
                  'span',
                  { class: 'th' },
                  ...mine.map((g, j) => h('span', { class: g === gr[j] ? 'sok' : 'sbad' }, g)),
                ),
              ),
          h(
            'div',
            { class: 'spcmp' },
            h('small', {}, 'Đáp án đúng: '),
            h('b', { class: 'th', style: 'font-size:28px;color:var(--ok)' }, w.th),
          ),
          h('div', {}, w.s),
          h(
            'div',
            { class: 'row', style: 'margin:8px 0 0' },
            spk(w.th),
            ok || rev
              ? null
              : h(
                  'button',
                  {
                    class: 'btn grey',
                    type: 'button',
                    onclick: () => {
                      locked = false;
                      reveal.style.display = '';
                      built = [];
                      pool.querySelectorAll('.tilebtn').forEach((b) => b.classList.remove('gone'));
                      panel.innerHTML = '';
                      render();
                    },
                  },
                  '🔁 Xếp lại',
                ),
            h('button', { class: 'btn', type: 'button', onclick: next }, 'Tiếp ➤'),
          ),
        ),
      );
      say(w.th);
    };
    function render() {
      slots.innerHTML = '';
      slots.className = 'slots';
      built.forEach((t, j) =>
        slots.append(
          h(
            'button',
            {
              type: 'button',
              class: 'tilebtn',
              onclick: () => {
                if (locked) return;
                built.splice(j, 1);
                t.el!.classList.remove('gone');
                render();
              },
            },
            t.g,
          ),
        ),
      );
      if (built.length === gr.length && !locked) {
        const s = built.map((t) => t.g).join('');
        if (s === w.th) {
          slots.classList.add('good');
          sfx.ok();
          if (!tries) {
            G.right++;
            markW(w, true);
          }
          showAns(true);
        } else {
          slots.classList.add('bad', 'shake');
          sfx.no();
          if (!tries++) wrongW(w);
          showAns(false);
        }
      }
    }
    tiles.forEach((t) => {
      t.el = h(
        'button',
        {
          type: 'button',
          class: 'tilebtn',
          onclick: () => {
            if (locked || t.el!.classList.contains('gone')) return;
            t.el!.classList.add('gone');
            built.push(t);
            render();
          },
        },
        t.g,
      );
      pool.append(t.el);
    });
    const reveal = h(
      'button',
      {
        class: 'btn grey',
        type: 'button',
        onclick: () => {
          if (locked) return;
          if (!tries) wrongW(w);
          tries++;
          locked = true;
          built = gr.map((_g, k) => tiles.find((t) => t.k === k)!);
          pool.querySelectorAll('.tilebtn').forEach((b) => b.classList.add('gone'));
          render();
          showAns(false, true);
        },
      },
      'Xem đáp án',
    );
    stage().innerHTML = '';
    stage().append(
      h(
        'div',
        { class: 'gbox' },
        h(
          'div',
          { class: 'prompt' },
          h(
            'small',
            {},
            'Xếp các chữ thành từ có nghĩa' +
              (dec.size ? ' (có ' + dec.size + ' chữ thừa gây nhiễu)' : ''),
          ),
          h('div', { class: 'mean' }, w.s),
          spk(w.th),
        ),
        slots,
        pool,
        h('div', { class: 'row' }, reveal),
        panel,
      ),
    );
    hud(i + 1 + '/' + list.length, '✓ ' + G.right);
    render();
  }
  function next() {
    i++;
    if (i >= list.length) finish();
    else q();
  }
  q();
}

export function gMiss(words: Word[]): void {
  openGame('miss', 'Điền chữ còn thiếu', (w) => gMiss(ws(w)));
  const G = game();
  const ok3 = (w: Word) => graphemes(w.th).length >= 3 && !/\s/.test(w.th);
  let src = words.filter(ok3);
  if (src.length < 4) src = L.WORDS.filter(ok3);
  const list = shuffle(src).slice(0, 10);
  G.total = list.length;
  let i = 0;
  function q() {
    const w = list[i]!;
    const gr = graphemes(w.th);
    const n = gr.length;
    let k = Math.max(1, Math.min(n - 1, 2 + Math.floor(Math.random() * 3)));
    let st = Math.random() < 0.55 ? n - k : Math.floor(Math.random() * (n - k + 1));
    const si = gr.findIndex((g) => g.includes('์'));
    if (si >= 0) {
      k = Math.min(n - 1, Math.max(2, k));
      st = Math.max(
        0,
        Math.min(si - k + 1 + Math.floor(Math.random() * Math.min(k, si + 1)), n - k),
      );
      if (si < st || si >= st + k) st = Math.max(0, Math.min(si - 1, n - k));
    }
    const right = gr.slice(st, st + k).join('');
    const set = new Set([right]);
    if (hasSilent(right))
      silentVariants(right)
        .slice(0, 3)
        .forEach((v) => set.add(v));
    for (let t = 0; t < 80 && set.size < 4; t++) {
      let m = right;
      const times = 1 + Math.floor(Math.random() * 2);
      for (let z = 0; z < times; z++) m = mut(m);
      if (m && m !== right && /^[ก-ฮเแโใไ]/.test(m)) set.add(m);
    }
    const pool = [
      ...new Set(
        L.WORDS.flatMap((x) => {
          const g = graphemes(x.th);
          return g.length >= k ? [g.slice(-k).join('')] : [];
        }),
      ),
    ].filter((x) => x !== right);
    while (set.size < 4 && pool.length)
      set.add(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]!);
    const opts = shuffle([...set]);
    let done = false;
    const show = h(
      'div',
      { class: 'big' },
      ...gr.flatMap((g, j): (Node | string)[] =>
        j === st
          ? [h('span', { class: 'blank' }, '＿'.repeat(k))]
          : j > st && j < st + k
            ? []
            : [g],
      ),
    );
    const btns = opts.map((o) =>
      h(
        'button',
        {
          type: 'button',
          class: 'opt th',
          style: 'font-size:24px',
          onclick: () => {
            if (done) return;
            done = true;
            const ok = o === right;
            btns.forEach((b, j) =>
              b.classList.add(opts[j] === right ? 'right' : opts[j] === o ? 'wrong' : 'dim'),
            );
            if (ok) {
              sfx.ok();
              G.right++;
              markW(w, true);
            } else {
              sfx.no();
              wrongW(w);
            }
            show.innerHTML = '';
            show.append(
              ...gr.map((g, j) => (j >= st && j < st + k ? h('span', { class: 'fillin' }, g) : g)),
            );
            say(w.th);
            hud(i + 1 + '/' + list.length, '✓ ' + G.right);
            later(
              () => {
                i++;
                if (i >= list.length) finish();
                else q();
              },
              ok ? 1400 : 2700,
            );
          },
        },
        o,
      ),
    );
    stage().innerHTML = '';
    stage().append(
      h(
        'div',
        { class: 'gbox' },
        h(
          'div',
          { class: 'prompt' },
          h('small', {}, k > 1 ? 'Điền phần còn thiếu (' + k + ' chữ)' : 'Chữ nào còn thiếu?'),
          w.e ? h('div', { class: 'emo' }, w.e) : null,
          show,
          h('div', { class: 'mean' }, w.s),
        ),
        h('div', { class: 'opts' }, btns),
      ),
    );
    hud(i + 1 + '/' + list.length, '✓ ' + G.right);
  }
  q();
}

export function gPicListen(words: Word[]): void {
  openGame('piclisten', 'Nghe chọn hình', (x) => gPicListen(ws(x)));
  const G = game();
  const N = 10;
  G.total = N;
  let r = 0;
  function q() {
    const set = pickEmo(words, 6);
    if (set.length < 4) {
      finish('Bài này chưa đủ từ có hình để chơi');
      return;
    }
    const w = pick(set);
    let done = false;
    const btns: HTMLButtonElement[] = [];
    const grid = h(
      'div',
      { class: 'picg' },
      set.map((o) => {
        const b = h(
          'button',
          {
            type: 'button',
            class: 'picb',
            onclick: () => {
              if (done) return;
              done = true;
              const ok = o === w;
              if (ok) {
                sfx.ok();
                G.right++;
                markW(w, true);
              } else {
                sfx.no();
                wrongW(w);
                b.classList.add('bad');
              }
              btns[set.indexOf(w)]!.classList.add('good');
              btns.forEach((x, k) => x.append(h('small', { class: 'om th' }, set[k]!.th)));
              say(w.th);
              hud(r + 1 + '/' + N, '✓ ' + G.right);
              later(
                () => {
                  r++;
                  if (r >= N) finish();
                  else q();
                },
                ok ? 1300 : 2400,
              );
            },
          },
          h('span', { class: 'pe' }, o.e),
        );
        btns.push(b);
        return b;
      }),
    );
    stage().innerHTML = '';
    stage().append(
      h(
        'div',
        { class: 'gbox' },
        h(
          'div',
          { class: 'prompt' },
          h('small', {}, 'Nghe rồi chạm vào hình đúng'),
          h(
            'button',
            { type: 'button', class: 'bigspk', 'aria-label': 'Nghe lại', onclick: () => say(w.th) },
            '🔊',
          ),
        ),
        grid,
      ),
    );
    say(w.th);
    hud(r + 1 + '/' + N, '✓ ' + G.right);
  }
  q();
}

export function gPicMatch(words: Word[]): void {
  openGame('picmatch', 'Ghép chữ với hình', (x) => gPicMatch(ws(x)));
  const G = game();
  const R = 3;
  let r = 0;
  function round() {
    const set = pickEmo(words, 6);
    if (set.length < 3) {
      finish('Bài này chưa đủ từ có hình để chơi');
      return;
    }
    G.total += set.length;
    let sel: Word | null = null,
      left = set.length;
    const miss = new Set<Word>(),
      chips = new Map<Word, HTMLButtonElement>();
    const bank = h(
      'div',
      { class: 'bank' },
      shuffle(set).map((w) => {
        const c = h(
          'button',
          {
            type: 'button',
            class: 'bchip',
            'aria-pressed': 'false',
            onclick: () => {
              sel = w;
              chips.forEach((x) => x.setAttribute('aria-pressed', 'false'));
              c.setAttribute('aria-pressed', 'true');
              say(w.th);
            },
          },
          w.th,
        );
        chips.set(w, c);
        return c;
      }),
    );
    const grid = h(
      'div',
      { class: 'picg' },
      shuffle(set).map((w) => {
        const b = h(
          'button',
          {
            type: 'button',
            class: 'picb',
            onclick: () => {
              if (b.disabled) return;
              if (!sel) {
                toast('Chọn một từ bên dưới trước');
                return;
              }
              if (sel === w) {
                sfx.ok();
                b.disabled = true;
                b.classList.add('good');
                b.append(h('small', { class: 'om th' }, w.th));
                chips.get(w)!.classList.add('gone');
                if (!miss.has(w)) {
                  G.right++;
                  markW(w, true);
                }
                sel = null;
                left--;
                hud('Lượt ' + (r + 1) + '/' + R, '✓ ' + G.right);
                if (!left)
                  later(() => {
                    r++;
                    if (r >= R) finish();
                    else round();
                  }, 700);
              } else {
                sfx.no();
                b.classList.add('shake');
                later(() => b.classList.remove('shake'), 400);
                if (!miss.has(sel)) {
                  miss.add(sel);
                  wrongW(sel);
                }
              }
            },
          },
          h('span', { class: 'pe' }, w.e),
        );
        return b;
      }),
    );
    stage().innerHTML = '';
    stage().append(
      h(
        'div',
        { class: 'gbox' },
        h('p', { class: 'count' }, 'Chọn một từ bên dưới, rồi chạm vào hình đúng'),
        grid,
        bank,
      ),
    );
    hud('Lượt ' + (r + 1) + '/' + R, '✓ ' + G.right);
  }
  round();
}

type PetLv = [number, string, string];
export const petLv = (x: number): PetLv => {
  const P = (D.PETL ?? []) as PetLv[];
  let l = P[0] ?? [0, '🥚', 'Quả trứng'];
  P.forEach((p) => {
    if (x >= p[0]) l = p;
  });
  return l;
};

export function gPet(words: Word[]): void {
  openGame('pet', 'Nuôi gà con', (w) => gPet(ws(w)));
  const G = game();
  const P = (D.PETL ?? []) as PetLv[];
  const st = S as { pet?: { xp: number } };
  const pt = (st.pet = st.pet || { xp: 0 });
  const list = shuffle(words).slice(0, 10);
  G.total = list.length;
  let i = 0;
  const pet = h('div', { class: 'pet' });
  const lab = h('div', { class: 'petl' });
  const bar = h('i');
  const panel = h('div', { class: 'petbox' }, pet, lab, h('div', { class: 'bar' }, bar));
  const draw = (fed: boolean) => {
    const l = petLv(pt.xp),
      ix = P.indexOf(l),
      nx = P[ix + 1];
    pet.textContent = l[1];
    lab.textContent =
      l[2] + ' · ' + pt.xp + ' XP' + (nx ? ' (lớn lên ở ' + nx[0] + ' XP)' : ' · cấp cao nhất 👑');
    bar.style.width = nx ? ((pt.xp - l[0]) / (nx[0] - l[0])) * 100 + '%' : '100%';
    if (fed) {
      pet.classList.remove('eat');
      void pet.offsetWidth;
      pet.classList.add('eat');
    }
  };
  function q() {
    const w = list[i]!;
    const box = mcq(w, pick(qtypes()), (ok) => {
      if (ok) {
        G.right++;
        const before = petLv(pt.xp);
        pt.xp += 5;
        save();
        const f = h('span', { class: 'feed' }, '🌾');
        panel.append(f);
        setTimeout(() => f.remove(), 900);
        draw(true);
        const after = petLv(pt.xp);
        if (after !== before) {
          confetti();
          sfx.win();
          toast('🎉 Gà đã lớn thành ' + after[2] + '!');
        }
      }
      hud(i + 1 + '/' + list.length, '✓ ' + G.right);
      later(
        () => {
          i++;
          if (i < list.length) q();
          else
            finish(
              'Gà của bạn: ' + petLv(pt.xp)[1] + ' ' + petLv(pt.xp)[2] + ' (' + pt.xp + ' XP)',
            );
        },
        ok ? 1100 : 2200,
      );
    });
    stage().innerHTML = '';
    stage().append(panel, box);
    draw(false);
    hud(i + 1 + '/' + list.length, '✓ ' + G.right);
  }
  q();
}
