/**
 * Bộ dựng câu hỏi cho trò từ vựng — port 1:1 `near`, `distract`, `qtypes`, `hasSilent`,
 * `silentVariants`, `mut`, `lcs`, `similar`, `spellTraps`, `pickEmo`, `setBox`, `crop`, `ygBtn`,
 * `tipBox`, `qNode`, `mcq` của bản học viên.
 */
import { D } from '../data';
import { allW, type Word } from '../data/lessons';
import { clamp, graphemes, h, pick, shuffle } from '../lib/dom';
import { L } from '../lib/lesson';
import { sfx } from '../lib/sound';
import { say, spk } from '../lib/speech';
import { S, markW, save } from '../lib/store';
import { starBtn, tipsFor } from '../lib/ui';
import { wrongW } from './engine';

/** Lựa chọn trong câu hỏi: từ thật, hoặc chữ viết sai chính tả (`fake`). */
export type Choice = Word | { th: string; s: string; fake: 1 };

/** Nhóm từ dễ lẫn (gần nghĩa) — không đưa vào cùng một câu hỏi. */
export const near = (w: { th: string }): string[] => {
  for (const g of D.NEAR ?? []) if (g.includes(w.th)) return g;
  return [w.th];
};

/** `n` phương án nhiễu; 60% lấy cùng họ từ (`fam`) nếu đủ. */
export function distract(
  w: Word,
  n: number,
  from: Word[] = L.WORDS,
  same = Math.random() < 0.6,
): Word[] {
  const nr = near(w);
  let c = from.filter((x) => x !== w && !nr.includes(x.th) && x.s !== w.s);
  if (same) {
    const f = c.filter((x) => x.fam === w.fam);
    if (f.length >= n) c = f;
  }
  if (c.length < n)
    c = (L.WORDS.length >= 8 ? L.WORDS : [...allW().values()]).filter(
      (x) => x !== w && x.th !== w.th && !nr.includes(x.th),
    );
  return shuffle(c).slice(0, n);
}

export type QType = 'm2t' | 't2m' | 'p2t' | 'a2m' | 'e2t' | 'a2t' | 'fr';

export const qtypes = (): QType[] =>
  L.LES && L.LES.img ? ['m2t', 't2m', 'p2t', 'a2m'] : ['m2t', 't2m', 'a2m', 'e2t'];

// ---------- chữ viết sai chính tả (Nghe chọn chữ, Điền chữ còn thiếu, Xếp chữ) ----------

export const hasSilent = (s: string): boolean =>
  // Regex y gốc: lớp ký tự có nguyên âm kết hợp tiếng Thái (cố ý, khớp từng ký tự).
  // eslint-disable-next-line no-misleading-character-class
  /์|ห[งญนมยรลว]|อย่า|อยู่|อย่าง|อยาก|ทร[าุัวงี]|จร|สร้|ศร|เสร็|ไซร้/.test(s);

export function silentVariants(s: string): string[] {
  const a = Array.from(s),
    out = new Set<string>(),
    add = (x: string) => {
      if (x && x !== s && /^[ก-ฮเแโใไ]/.test(x)) out.add(x);
    };
  const SWAP1 = D.SWAP1 ?? {};
  const k = a.indexOf('์');
  if (k > 0) {
    const Lc = a[k - 1]!;
    add(
      a
        .slice(0, k)
        .concat(a.slice(k + 1))
        .join(''),
    );
    if (SWAP1[Lc])
      add(
        a
          .slice(0, k - 1)
          .concat([SWAP1[Lc]!, '์'], a.slice(k + 1))
          .join(''),
      );
    add(
      a
        .slice(0, k - 1)
        .concat(a.slice(k + 1))
        .join(''),
    );
    if (k >= 2 && /[ก-ฮ]/.test(a[k - 2]!)) {
      add(
        a
          .slice(0, k - 2)
          .concat([a[k - 2]!, '์', a[k - 1]!], a.slice(k + 1))
          .join(''),
      );
      add(
        a
          .slice(0, k - 2)
          .concat([a[k - 1]!, '์'], a.slice(k + 1))
          .join(''),
      );
    }
    add(
      a
        .slice(0, k)
        .concat(['ิ', '์'], a.slice(k + 1))
        .join(''),
    );
  }
  s.replace(/ห(?=[งญนมยรลว])/g, (m, i: number) => {
    add(s.slice(0, i) + s.slice(i + 1));
    add(s.slice(0, i) + 'อ' + s.slice(i + 1));
    add(s.slice(0, i) + s[i + 1] + 'ห' + s.slice(i + 2));
    return m;
  });
  if (/^อย/.test(s)) {
    add(s.slice(1));
    add('ห' + s.slice(1));
    add('อญ' + s.slice(2));
  }
  s.replace(/ทร/g, (m, i: number) => {
    add(s.slice(0, i) + 'ซ' + s.slice(i + 2));
    add(s.slice(0, i) + 'ส' + s.slice(i + 2));
    add(s.slice(0, i) + 'ท' + s.slice(i + 2));
    return m;
  });
  s.replace(/([จสศซ])ร/g, (m, _c: string, i: number) => {
    add(s.slice(0, i + 1) + s.slice(i + 2));
    add(s.slice(0, i + 1) + 'ล' + s.slice(i + 2));
    return m;
  });
  return shuffle([...out]);
}

/** Đổi ngẫu nhiên 1 chỗ: phụ âm dễ lẫn, dấu thanh, nguyên âm cặp, hoặc thêm / bớt chữ. */
export function mut(s: string): string {
  const CONF = D.CONF ?? [];
  const VOWP = D.VOWP ?? [];
  const a = Array.from(s);
  const r = Math.random();
  if (r < 0.35) {
    const idx = a.map((c, i) => (CONF.some((g) => g.includes(c)) ? i : -1)).filter((i) => i >= 0);
    if (idx.length) {
      const i = pick(idx);
      const g = CONF.find((g) => g.includes(a[i]!))!;
      a[i] = pick(g.filter((c) => c !== a[i]));
      return a.join('');
    }
  }
  if (r < 0.6) {
    const ti = a.findIndex((c) => '่้๊๋'.includes(c));
    if (ti >= 0) {
      const n = pick(['', '่', '้', '๊'].filter((x) => x !== a[ti]));
      a.splice(ti, 1, ...(n ? [n] : []));
      return a.join('');
    }
    const ci = a.findIndex((c) => /[ก-ฮ]/.test(c));
    if (ci >= 0) {
      let j = ci + 1;
      if ('ิีึืุูั็'.includes(a[j] || '')) j++;
      a.splice(j, 0, pick(['่', '้']));
      return a.join('');
    }
  }
  if (r < 0.85) {
    const vi = a.findIndex((c) => VOWP.some((p) => p.includes(c)));
    if (vi >= 0) {
      const p = VOWP.find((p) => p.includes(a[vi]!))!;
      a[vi] = p.find((x) => x !== a[vi])!;
      return a.join('');
    }
  }
  if (a[a.length - 1] === 'ะ') a.pop();
  else if (a.length > 2 && Math.random() < 0.5)
    a.splice(1 + Math.floor(Math.random() * (a.length - 1)), 1);
  else a.push('ะ');
  return a.join('');
}

export function lcs(a: string[], b: string[]): { len: number; ka: Set<number>; kb: Set<number> } {
  const n = a.length,
    m = b.length,
    d = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      d[i]![j] = a[i] === b[j] ? d[i + 1]![j + 1]! + 1 : Math.max(d[i + 1]![j]!, d[i]![j + 1]!);
  const ka = new Set<number>(),
    kb = new Set<number>();
  let i = 0,
    j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      ka.add(i);
      kb.add(j);
      i++;
      j++;
    } else if (d[i + 1]![j]! >= d[i]![j + 1]!) i++;
    else j++;
  }
  return { len: d[0]![0]!, ka, kb };
}

/** Từ trong bài có mặt chữ giống nhất (LCS theo cụm chữ). */
export function similar(w: Word, n: number): Word[] {
  const a = graphemes(w.th);
  return L.WORDS.filter((x) => x !== w && x.th !== w.th)
    .map((x): [Word, number] => {
      const b = graphemes(x.th);
      return [x, lcs(a, b).len / Math.max(a.length, b.length) + Math.random() * 0.15];
    })
    .sort((p, q) => q[1] - p[1])
    .slice(0, n)
    .map((p) => p[0]);
}

/** `n` cách viết sai (không trùng từ thật nào); thiếu thì lấy từ có mặt chữ giống. */
export function spellTraps(w: Word, n: number): Choice[] {
  const real = new Set(allW().keys());
  const out = new Set<string>();
  if (hasSilent(w.th))
    for (const v of silentVariants(w.th)) {
      if (out.size >= n) break;
      if (!real.has(v)) out.add(v);
    }
  for (let t = 0; t < 120 && out.size < n; t++) {
    let m = w.th;
    const k = 1 + Math.floor(Math.random() * 2);
    for (let z = 0; z < k; z++) m = mut(m);
    if (m && m !== w.th && !real.has(m) && /^[ก-ฮเแโใไ]/.test(m)) out.add(m);
  }
  const fakes: Choice[] = [...out].map((x) => ({ th: x, s: '✗ viết sai chính tả', fake: 1 }));
  if (fakes.length < n) fakes.push(...similar(w, n - fakes.length));
  return fakes.slice(0, n);
}

/** `n` từ có hình emoji khác nhau (không trùng nghĩa / chữ). */
export function pickEmo(words: Word[], n: number): Word[] {
  let src = words.filter((w) => w.e);
  if (src.length < n) src = L.WORDS.filter((w) => w.e);
  const seen = new Set<string>(),
    out: Word[] = [];
  for (const w of shuffle(src)) {
    if (seen.has(w.e!) || out.some((x) => x.s === w.s || x.th === w.th)) continue;
    seen.add(w.e!);
    out.push(w);
    if (out.length >= n) break;
  }
  return out;
}

// ---------- tranh ใจ & ขี้ (ảnh 1456×819, mặt nạ theo toạ độ) ----------

export function setBox(m: HTMLElement, b: number[]): void {
  m.style.left = (b[0]! / 1456) * 100 + '%';
  m.style.width = ((b[1]! - b[0]!) / 1456) * 100 + '%';
  m.style.top = (b[2]! / 819) * 100 + '%';
  m.style.height = ((b[3]! - b[2]!) / 819) * 100 + '%';
}

/** Phóng to tranh quanh từ `w`, che các từ khác, ô "?" ở từ cần hỏi. */
export function crop(w: Word, zoom = 1.9): HTMLElement {
  const box = h('div', { class: 'crop' }),
    inner = h('div', { class: 'crop-in' });
  const f = w.f ?? [728, 410];
  const fx = f[0]! / 1456,
    fy = f[1]! / 819;
  const Lp = clamp(0.5 - fx * zoom, 1 - zoom, 0),
    T = clamp(0.5 - fy * zoom, 1 - zoom, 0);
  inner.style.cssText = `width:${zoom * 100}%;height:${zoom * 100}%;left:${Lp * 100}%;top:${T * 100}%`;
  inner.append(h('img', { src: D.IMG?.[String(w.p)] ?? '', alt: 'Tranh minh hoạ' }));
  for (const o of L.WORDS.filter((x) => x.p === w.p)) {
    const m = h('div', { class: 'mask' + (o === w ? ' tgt' : '') }, o === w ? '?' : '');
    if (o.b) setBox(m, o.b);
    inner.append(m);
  }
  box.append(inner);
  return box;
}

export function ygBtn(th: string): HTMLAnchorElement {
  return h(
    'a',
    {
      class: 'star yg',
      href: 'https://youglish.com/pronounce/' + encodeURIComponent(th) + '/thai',
      target: '_blank',
      rel: 'noopener',
      onclick: (e: Event) => e.stopPropagation(),
      title: 'Xem video người Thái thật nói từ này',
    },
    '🎬 Người thật nói',
  );
}

/** Hộp 💡 mẹo nhớ (mẹo của cô + mẹo tự ghi `S.tips`). */
export function tipBox(w: Word): HTMLElement {
  const tips = ((S as Record<string, unknown>).tips ??= {}) as Record<string, string>;
  const box = h('div', { class: 'tipbox', onclick: (e: Event) => e.stopPropagation() });
  const draw = () => {
    box.innerHTML = '';
    const tt = tipsFor(w),
      m = tips[w.th];
    box.classList.toggle('empty', !m && !tt.length);
    if (m || tt.length) box.append(h('b', {}, '💡 Mẹo nhớ'));
    if (m) box.append(h('div', { class: 'mine' }, '📝 ' + m));
    tt.forEach((t) => box.append(h('div', {}, t)));
    box.append(
      h(
        'button',
        { type: 'button', class: 'star', style: 'align-self:flex-start', onclick: edit },
        m ? '✏️ Sửa mẹo của bạn' : '✏️ Ghi mẹo của bạn',
      ),
    );
  };
  const edit = () => {
    const ta = h('textarea', {
      class: 'tipin',
      placeholder: "Ví dụ: ส้อม đọc gần như 'sóm' → buổi sớm cầm nĩa ăn sáng",
    });
    ta.value = tips[w.th] || '';
    box.innerHTML = '';
    box.append(
      h('b', {}, '📝 Mẹo của bạn'),
      ta,
      h(
        'div',
        { class: 'row', style: 'margin:6px 0 0' },
        h('button', { type: 'button', class: 'btn grey', onclick: draw }, 'Hủy'),
        h(
          'button',
          {
            type: 'button',
            class: 'btn',
            onclick: () => {
              const v = ta.value.trim();
              if (v) tips[w.th] = v;
              else delete tips[w.th];
              save();
              draw();
            },
          },
          'Lưu mẹo',
        ),
      ),
    );
    ta.focus();
  };
  draw();
  return box;
}

// ---------- câu hỏi 4 lựa chọn ----------

export function qNode(w: Word, type: QType): HTMLElement {
  if (type === 'p2t')
    return h('div', { class: 'prompt' }, h('small', {}, 'Ô “?” trong tranh là từ nào?'), crop(w));
  if (type === 'fr') {
    const big = h('div', { class: 'big' }, w.th);
    setTimeout(() => {
      big.textContent = '👀 ···';
    }, 1200);
    return h(
      'div',
      { class: 'prompt' },
      h('small', {}, 'Đọc nhanh! Từ sẽ biến mất sau 1 giây'),
      big,
    );
  }
  if (type === 'e2t')
    return h(
      'div',
      { class: 'prompt' },
      h('small', {}, 'Hình này là từ nào?'),
      h('div', { class: 'emo big2' }, w.e),
      h('div', { class: 'mean' }, w.s),
    );
  if (type === 'a2t')
    return h(
      'div',
      { class: 'prompt' },
      h('small', {}, 'Nghe và chọn đúng cách viết'),
      h(
        'button',
        { type: 'button', class: 'bigspk', 'aria-label': 'Nghe lại', onclick: () => say(w.th) },
        '🔊',
      ),
    );
  if (type === 'a2m')
    return h(
      'div',
      { class: 'prompt' },
      h('small', {}, 'Nghe và chọn nghĩa đúng'),
      h(
        'button',
        { type: 'button', class: 'bigspk', 'aria-label': 'Nghe lại', onclick: () => say(w.th) },
        '🔊',
      ),
    );
  if (type === 't2m')
    return h(
      'div',
      { class: 'prompt' },
      h('small', {}, 'Nghĩa của từ này là gì?'),
      h('div', { class: 'big' }, w.th),
      spk(w.th),
    );
  return h(
    'div',
    { class: 'prompt' },
    h('small', {}, 'Từ tiếng Thái nào có nghĩa là'),
    w.e ? h('div', { class: 'emo' }, w.e) : null,
    h('div', { class: 'mean' }, w.s),
  );
}

export type McqBox = HTMLDivElement & {
  answer: (c: Choice | null) => void;
  btns: HTMLButtonElement[];
  choices: Choice[];
};

/** Câu hỏi 4 lựa chọn; `onDone(đúng?, lựa chọn)`. `null` = hết giờ. */
export function mcq(w: Word, type: QType, onDone: (ok: boolean, c: Choice | null) => void): McqBox {
  if (type === 'e2t' && !w.e) type = 'm2t';
  const box = h('div', { class: 'gbox' }) as McqBox;
  box.append(qNode(w, type));
  const isM = type === 't2m' || type === 'a2m' || type === 'fr';
  if ((isM && type !== 'fr') || type === 'a2t') say(w.th);
  const choices: Choice[] = shuffle([w, ...(type === 'a2t' ? spellTraps(w, 3) : distract(w, 3))]);
  let done = false;
  const btns = choices.map((c) =>
    h(
      'button',
      { type: 'button', class: 'opt' + (isM ? '' : ' th'), onclick: () => answer(c) },
      isM ? c.s : c.th,
    ),
  );
  function answer(c: Choice | null) {
    if (done) return;
    done = true;
    const ok = c === w;
    btns.forEach((b, i) => {
      if (choices[i] === w) b.classList.add('right');
      else if (choices[i] === c) b.classList.add('wrong');
      else b.classList.add('dim');
    });
    btns.forEach((b, j) =>
      b.append(h('small', { class: 'om' }, isM ? choices[j]!.th : choices[j]!.s)),
    );
    if (ok) {
      sfx.ok();
      markW(w, true);
    } else {
      sfx.no();
      wrongW(w);
    }
    say(w.th);
    if (type === 'a2m') box.firstChild!.appendChild(h('div', { class: 'big' }, w.th));
    if (type === 'fr') {
      const big = (box.firstChild as HTMLElement).querySelector('.big');
      if (big) big.textContent = w.th;
    }
    box.append(h('div', { class: 'row', style: 'margin-top:8px' }, starBtn(w), ygBtn(w.th)));
    onDone(ok, c);
  }
  box.append(h('div', { class: 'opts' }, btns));
  box.answer = answer;
  box.btns = btns;
  box.choices = choices;
  return box;
}
