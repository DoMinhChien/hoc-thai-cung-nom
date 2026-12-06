/**
 * Trò đặc thù (đợt M14.2) — port 1:1 `gNum` (Đọc số), `gClock` (Đọc giờ), `gScene` (Tranh bí ẩn),
 * `gSay` (Nói theo / Hỏi nhanh đáp nhanh) và các hàm phụ `thaiNum`, `toTD`, `fmt`, `thaiTime`,
 * `clockSvg`, `sayCheck` của bản học viên.
 */
import { D } from '../data';
import type { Sent, Word } from '../data/lessons';
import { clamp, h, pick, shuffle, toast } from '../lib/dom';
import { L, spool, wpool } from '../lib/lesson';
import { sfx } from '../lib/sound';
import { say, spk } from '../lib/speech';
import { TMUL, markS, markW } from '../lib/store';
import { starBtn } from '../lib/ui';
import { every, finish, game, hud, later, openGame, stage, wrongW, type Item } from './engine';
import { setBox } from './q';

export function thaiNum(n: number): string {
  if (n === 0) return 'ศูนย์';
  const Dg = ['', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'],
    P = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน'];
  if (n >= 1e6) {
    const t = n % 1e6;
    return thaiNum(Math.floor(n / 1e6)) + 'ล้าน' + (t === 1 ? 'เอ็ด' : t ? thaiNum(t) : '');
  }
  const s = String(n),
    Ln = s.length;
  let out = '';
  for (let i = 0; i < Ln; i++) {
    const d = +s[i]!,
      p = Ln - 1 - i;
    if (!d) continue;
    if (p === 1 && d === 1) out += 'สิบ';
    else if (p === 1 && d === 2) out += 'ยี่สิบ';
    else if (p === 0 && d === 1 && Ln > 1) out += 'เอ็ด';
    else out += Dg[d]! + P[p]!;
  }
  return out;
}

const TD = (): string => D.TD ?? '๐๑๒๓๔๕๖๗๘๙';
export const toTD = (s: string | number): string => String(s).replace(/\d/g, (d) => TD()[+d] ?? d);
export const fmt = (n: number): string => n.toLocaleString('en-US');

export function thaiTime(H: number, M: number): string {
  const HN = D.HN ?? [];
  let s: string;
  if (H === 0) s = 'เที่ยงคืน';
  else if (H <= 5) s = 'ตี' + HN[H];
  else if (H <= 11) s = HN[H] + 'โมง' + (M ? '' : 'เช้า');
  else if (H === 12) s = 'เที่ยง' + (M ? '' : 'วัน');
  else if (H === 13) s = 'บ่ายโมง';
  else if (H <= 15) s = 'บ่าย' + HN[H - 12] + 'โมง';
  else if (H <= 18) s = HN[H - 12] + 'โมง' + (M ? '' : 'เย็น');
  else s = HN[H - 18] + 'ทุ่ม';
  if (M === 30) s += 'ครึ่ง';
  else if (M) s += thaiNum(M) + 'นาที';
  return s;
}

export function clockSvg(H: number, M: number): HTMLElement {
  const a = ((H % 12) + M / 60) * 30,
    b = M * 6,
    R = Math.PI / 180;
  const hand = (ang: number, len: number, w: number, col: string) =>
    `<line x1="60" y1="60" x2="${(60 + len * Math.sin(ang * R)).toFixed(1)}" y2="${(60 - len * Math.cos(ang * R)).toFixed(1)}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
  let t = '';
  for (let k = 0; k < 12; k++) {
    const x = k * 30 * R;
    t += `<line x1="${(60 + 46 * Math.sin(x)).toFixed(1)}" y1="${(60 - 46 * Math.cos(x)).toFixed(1)}" x2="${(60 + 52 * Math.sin(x)).toFixed(1)}" y2="${(60 - 52 * Math.cos(x)).toFixed(1)}" stroke="currentColor" stroke-width="${k % 3 ? 2 : 4}"/>`;
  }
  const d = h('div', { class: 'clock' });
  d.innerHTML = `<svg viewBox="0 0 120 120" width="150" height="150" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="var(--card)" stroke="currentColor" stroke-width="4"/>${t}${hand(a, 30, 6, 'currentColor')}${hand(b, 44, 3, '#E8505B')}<circle cx="60" cy="60" r="4" fill="currentColor"/></svg>`;
  return d;
}

export function gNum(): void {
  openGame('num', 'Đọc số', () => gNum());
  const G = game();
  const N = 10;
  G.total = N;
  let i = 0;
  const rnd = () => {
    const lv = i < 3 ? 99 : i < 6 ? 9999 : i < 8 ? 999999 : 99999999;
    return 1 + Math.floor(Math.random() * lv);
  };
  const variants = (n: number) => {
    const s = new Set([n]);
    for (const x of shuffle([
      n + 1,
      n - 1,
      n + 10,
      n - 10,
      n * 10,
      Math.floor(n / 10),
      +String(n).split('').reverse().join(''),
      n + 100,
      n + 1000,
      n + 2,
    ]))
      if (x > 0 && s.size < 4) s.add(x);
    return shuffle([...s]);
  };
  function q() {
    const n = rnd();
    const mode = pick(['n2t', 't2n', 'td']);
    const opts = variants(n);
    let done = false;
    const pr = h('div', { class: 'prompt' });
    if (mode === 't2n')
      pr.append(
        h('small', {}, 'Đây là số nào?'),
        h('div', { class: 'big', style: 'font-size:28px;word-break:break-all' }, thaiNum(n)),
        spk(thaiNum(n)),
      );
    else if (mode === 'td')
      pr.append(
        h('small', {}, 'Số Thái này đọc thế nào?'),
        h('div', { class: 'big' }, toTD(fmt(n))),
      );
    else
      pr.append(
        h('small', {}, 'Số này đọc bằng tiếng Thái thế nào?'),
        h('div', { class: 'digital' }, fmt(n)),
      );
    const btns = opts.map((o) =>
      h(
        'button',
        {
          type: 'button',
          class: 'opt' + (mode === 't2n' ? '' : ' th'),
          style: mode === 't2n' ? '' : 'font-size:17px;word-break:break-all',
          onclick: () => {
            if (done) return;
            done = true;
            const ok = o === n;
            btns.forEach((b, j) =>
              b.classList.add(opts[j] === n ? 'right' : opts[j] === o ? 'wrong' : 'dim'),
            );
            if (ok) {
              sfx.ok();
              G.right++;
            } else {
              sfx.no();
              G.wrong.add({ th: thaiNum(n), s: fmt(n) });
            }
            say(thaiNum(n));
            hud(i + 1 + '/' + N, '✓ ' + G.right);
            later(
              () => {
                i++;
                if (i >= N) finish();
                else q();
              },
              ok ? 1400 : 2600,
            );
          },
        },
        mode === 't2n' ? fmt(o) : thaiNum(o),
      ),
    );
    stage().innerHTML = '';
    stage().append(h('div', { class: 'gbox' }, pr, h('div', { class: 'opts' }, btns)));
    hud(i + 1 + '/' + N, '✓ ' + G.right);
  }
  q();
}

export function gClock(): void {
  openGame('clock', 'Đọc giờ', () => gClock());
  const G = game();
  const N = 10;
  G.total = N;
  let i = 0;
  const pad = (n: number) => String(n).padStart(2, '0');
  const icon = (H: number) => (H < 6 ? '🌙' : H < 12 ? '🌅' : H < 16 ? '☀️' : H < 19 ? '🌇' : '🌃');
  function q() {
    const H = (Math.random() * 24) | 0,
      M = pick([0, 0, 0, 30, 30, 15, 45, 10, 20]);
    const key = thaiTime(H, M);
    const set = new Map<string, [number, number]>([[key, [H, M]]]);
    for (const [h2, m2] of shuffle<[number, number]>([
      [(H + 12) % 24, M],
      [(H + 1) % 24, M],
      [(H + 23) % 24, M],
      [H, M === 30 ? 0 : 30],
      [(H + 6) % 24, M],
    ])) {
      const k = thaiTime(h2, m2);
      if (!set.has(k) && set.size < 4) set.set(k, [h2, m2]);
    }
    const opts = shuffle([...set.keys()]);
    const mode = pick(['c2t', 't2c']);
    let done = false;
    const pr = h('div', { class: 'prompt' });
    if (mode === 'c2t')
      pr.append(
        h('small', {}, 'Giờ này nói bằng tiếng Thái thế nào?'),
        clockSvg(H, M),
        h('div', { class: 'digital' }, icon(H) + ' ' + pad(H) + ':' + pad(M)),
      );
    else
      pr.append(
        h('small', {}, 'Đây là mấy giờ?'),
        h('div', { class: 'big', style: 'font-size:30px' }, key),
        spk(key),
      );
    const btns: HTMLButtonElement[] = opts.map((o) => {
      const [h2, m2] = set.get(o)!;
      return h(
        'button',
        {
          type: 'button',
          class: 'opt' + (mode === 'c2t' ? ' th' : ''),
          style: mode === 'c2t' ? 'font-size:19px' : '',
          onclick: () => {
            if (done) return;
            done = true;
            const ok = o === key;
            btns.forEach((b, j) =>
              b.classList.add(opts[j] === key ? 'right' : opts[j] === o ? 'wrong' : 'dim'),
            );
            if (ok) {
              sfx.ok();
              G.right++;
            } else {
              sfx.no();
              G.wrong.add({ th: key, s: pad(H) + ':' + pad(M) });
            }
            say(key);
            hud(i + 1 + '/' + N, '✓ ' + G.right);
            later(
              () => {
                i++;
                if (i >= N) finish();
                else q();
              },
              ok ? 1400 : 2600,
            );
          },
        },
        mode === 'c2t' ? o : icon(h2) + ' ' + pad(h2) + ':' + pad(m2),
      );
    });
    stage().innerHTML = '';
    stage().append(h('div', { class: 'gbox' }, pr, h('div', { class: 'opts' }, btns)));
    hud(i + 1 + '/' + N, '✓ ' + G.right);
  }
  q();
}

export function gScene(words: Word[]): void {
  openGame('scene', 'Tranh bí ẩn', (w) => gScene((w as Word[] | undefined) || wpool()));
  const G = game();
  const set = new Set(words);
  const pages = [...new Set(shuffle(words).map((w) => w.p))];
  let pi = 0,
    sel: Word | null = null;
  G.total = words.length;
  const wrap = h('div', { class: 'gbox' });
  stage().append(wrap);
  function page() {
    const p = pages[pi];
    const pw = L.WORDS.filter((w) => w.p === p && set.has(w));
    const gname = L.GROUPS[pw[0]?.g ?? '']?.n ?? '';
    const missed = new Set<Word>();
    let left = pw.length;
    sel = null;
    hud('Tranh ' + (pi + 1) + '/' + pages.length, '✓ ' + G.right);
    wrap.innerHTML = '';
    const inner = h(
      'div',
      { class: 'crop-in', style: 'width:100%;height:100%;left:0;top:0' },
      h('img', { src: D.IMG?.[String(p)] ?? '', alt: 'Tranh ' + gname }),
    );
    for (const o of L.WORDS.filter((x) => x.p === p)) {
      if (!set.has(o)) continue;
      const m = h(
        'div',
        { class: 'mask tap', role: 'button', tabindex: '0', 'aria-label': 'Ô trống' },
        '?',
      );
      if (o.b) setBox(m, o.b);
      m.onclick = () => drop(o, m);
      inner.append(m);
    }
    const bank = h('div', { class: 'bank' });
    const chips = new Map<Word, HTMLButtonElement>();
    for (const o of shuffle(pw)) {
      const c = h(
        'button',
        {
          type: 'button',
          class: 'bchip',
          'aria-pressed': 'false',
          onclick: () => {
            sel = o;
            chips.forEach((x) => x.setAttribute('aria-pressed', 'false'));
            c.setAttribute('aria-pressed', 'true');
            say(o.th);
          },
        },
        o.th,
      );
      chips.set(o, c);
      bank.append(c);
    }
    function drop(o: Word, m: HTMLElement) {
      if (!sel) {
        toast('Chọn một từ bên dưới trước');
        m.classList.add('shake');
        later(() => m.classList.remove('shake'), 400);
        return;
      }
      if (sel === o) {
        sfx.ok();
        m.classList.add('hit');
        chips.get(o)!.classList.add('gone');
        if (!missed.has(o)) {
          G.right++;
          markW(o, true);
        }
        sel = null;
        left--;
        hud('Tranh ' + (pi + 1) + '/' + pages.length, '✓ ' + G.right);
        if (!left) {
          later(() => {
            pi++;
            if (pi >= pages.length) finish();
            else page();
          }, 900);
        }
      } else {
        sfx.no();
        m.classList.add('shake');
        later(() => m.classList.remove('shake'), 400);
        if (!missed.has(sel)) {
          missed.add(sel);
          wrongW(sel);
        }
      }
    }
    wrap.append(
      h('p', { class: 'count' }, gname + ': chọn một từ, rồi chạm vào ô “?” đúng chỗ'),
      h('div', { class: 'full' }, h('div', { class: 'crop' }, inner)),
      bank,
    );
  }
  page();
}

/**
 * Nút 🎤 chấm phát âm — gốc chỉ có khi chạy trong claude.ai (`claude.use("dictation")`), ngoài
 * claude.ai trả về `null` (không hiện nút). V2 chưa có nhận dạng giọng nói (spec V2 §4) → `null`.
 */
const sayCheck = (_target: string, _onResult: (pct: number, heard: string) => void): null => null;

type SayItem = (Word | Sent) & { e?: string };

export function gSay(items: SayItem[], kind: 'w' | 's', mode: 'shadow' | 'quick'): void {
  const isS = kind === 's';
  const id = (isS ? 's' : 'w') + mode;
  const T = {
    shadow: isS ? 'Nhại câu' : 'Nói theo',
    quick: isS ? 'Dịch miệng' : 'Hỏi nhanh đáp nhanh',
  }[mode];
  openGame(id, T, (x) =>
    gSay((x as SayItem[] | undefined) || (isS ? spool() : wpool()), kind, mode),
  );
  const G = game();
  G.kind = isS ? 's' : 'w';
  const list = shuffle(items).slice(0, 8);
  G.total = list.length;
  let i = 0;
  const vi = (it: SayItem) => ('vi' in it ? it.vi : (it as Word).s);
  function q() {
    const it = list[i]!,
      th = it.th;
    let done = false,
      tm: ReturnType<typeof setInterval> | undefined;
    const fb = h('div');
    const mark = (ok: boolean) => {
      if (done) return;
      done = true;
      clearInterval(tm);
      if (ok) {
        sfx.ok();
        G.right++;
        if (isS) markS(it as Sent, true);
        else markW(it as Word, true);
      } else {
        sfx.no();
        if (isS) {
          G.wrong.add(it as Item);
          markS(it as Sent, false);
        } else wrongW(it as Word);
      }
      hud(i + 1 + '/' + list.length, '✓ ' + G.right);
      later(() => {
        i++;
        if (i >= list.length) finish();
        else q();
      }, 800);
    };
    const reveal = () => {
      if (done) return;
      fb.innerHTML = '';
      fb.append(
        h(
          'div',
          { class: 'ans' },
          h('div', { class: 'th', style: 'font-size:' + (isS ? 24 : 34) + 'px' }, th),
          h('small', {}, vi(it)),
          h('div', { class: 'row' }, spk(th), isS ? starBtn(it as Sent, 's') : starBtn(it as Word)),
          h('p', { class: 'count' }, 'Bạn nói có đúng không?'),
          h(
            'div',
            { class: 'row' },
            h(
              'button',
              { class: 'btn red', type: 'button', onclick: () => mark(false) },
              'Chưa đúng',
            ),
            h(
              'button',
              { class: 'btn green', type: 'button', onclick: () => mark(true) },
              'Mình nói đúng',
            ),
          ),
        ),
      );
      say(th);
    };
    const mic = sayCheck(th, (pct, heard) => {
      clearInterval(tm);
      fb.innerHTML = '';
      fb.append(
        h(
          'div',
          { class: 'ans' },
          h(
            'div',
            { style: 'font-weight:800;color:' + (pct >= 80 ? 'var(--ok)' : 'var(--bad)') },
            'Máy nghe được ' + pct + '%',
          ),
          h('small', {}, 'Máy nghe: ' + (heard || '(không nghe rõ)')),
          h('div', { class: 'th', style: 'font-size:24px;margin-top:6px' }, th),
          h(
            'div',
            { class: 'row' },
            spk(th),
            h('button', { class: 'btn', type: 'button', onclick: () => mark(pct >= 80) }, 'Tiếp →'),
          ),
        ),
      );
    });
    let pr: HTMLElement;
    if (mode === 'shadow') {
      pr = h(
        'div',
        { class: 'prompt' },
        h('small', {}, 'Nghe rồi nói to theo'),
        h(
          'button',
          { type: 'button', class: 'bigspk', 'aria-label': 'Nghe lại', onclick: () => say(th) },
          '🔊',
        ),
        h('div', { class: 'big', style: 'font-size:' + (isS ? 24 : 36) + 'px' }, th),
        h('small', {}, vi(it)),
      );
      say(th);
    } else {
      const bar = h('i');
      pr = h(
        'div',
        { class: 'prompt' },
        h(
          'small',
          {},
          isS
            ? 'Dịch miệng sang tiếng Thái, nói to trước khi hết giờ'
            : 'Nói to từ tiếng Thái có nghĩa là',
        ),
        it.e ? h('div', { class: 'emo' }, it.e) : null,
        h('div', { class: 'mean' }, vi(it)),
        h('div', { class: 'timer', style: 'margin-top:10px' }, bar),
      );
      let left = isS ? 9 : 5;
      const max = left;
      tm = every(() => {
        left -= 0.1 / TMUL();
        bar.style.width = clamp((left / max) * 100, 0, 100) + '%';
        if (left <= 0) {
          clearInterval(tm);
          if (!fb.childNodes.length) reveal();
        }
      }, 100);
    }
    stage().innerHTML = '';
    stage().append(
      h(
        'div',
        { class: 'gbox' },
        pr,
        h(
          'div',
          { class: 'row' },
          mic,
          h(
            'button',
            { class: 'btn grey', type: 'button', onclick: reveal },
            mode === 'shadow' ? 'Tự chấm' : 'Xem đáp án',
          ),
        ),
        fb,
      ),
    );
    hud(i + 1 + '/' + list.length, '✓ ' + G.right);
  }
  q();
}
