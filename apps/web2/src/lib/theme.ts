/**
 * Giao diện sáng / tối / theo máy (`S.ui`) + trang trí theo mùa — port `applySeason`, `sframe`,
 * `autoSeason` của bản học viên. Gốc đang **tắt** mùa lễ (`curSeason()` luôn "none"); giữ nguyên.
 */
import { D } from '../data';
import { h } from './dom';
import { S } from './store';

export type Season = 'xmas' | 'tet' | 'songkran' | 'none';

/** Mùa theo ngày (gốc giữ hàm nhưng không gọi — để sẵn khi owner muốn bật lại). */
export function autoSeason(d = new Date()): Season {
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const y = d.getFullYear();
  const TETD = D.TETD ?? {};
  for (const yy of [y, y + 1]) {
    const t = TETD[String(yy)];
    if (t) {
      const diff = (d.getTime() - new Date(t + 'T00:00:00').getTime()) / 864e5;
      if (diff >= -21 && diff <= 10) return 'tet';
    }
  }
  if ((m === 11 && day >= 20) || m === 12 || (m === 1 && day <= 3)) return 'xmas';
  if (m === 4 && day >= 5 && day <= 20) return 'songkran';
  return 'none';
}

export const curSeason = (): Season => 'none';

const uri = (x: string) => 'url("data:image/svg+xml,' + encodeURIComponent(x) + '")';

function sframe(s: Season): void {
  document.getElementById('sframe')?.remove();
  const d = D.SFR?.[s];
  if (!d) return;
  const f = h('div', { id: 'sframe', 'aria-hidden': 'true' });
  const top = h('div', { class: 'sf-top' });
  top.style.backgroundImage = uri(d.top);
  f.append(top);
  const l = h('div', { class: 'sf-l' });
  const r = h('div', { class: 'sf-r' });
  l.innerHTML = d.corner;
  r.innerHTML = d.corner;
  f.append(l, r);
  const side = D.SFSIDE?.[s];
  if (side)
    for (const c of ['sf-side sf-sl', 'sf-side sf-sr']) {
      const e = h('div', { class: c });
      e.style.backgroundImage = uri(side);
      f.append(e);
    }
  if (d.bot) {
    const b = h('div', { class: 'sf-bot' });
    b.style.backgroundImage = uri(d.bot);
    f.append(b);
  }
  if (d.deco) {
    const k = h('div', { class: 'sf-deco' });
    k.innerHTML = d.deco;
    f.append(k);
  }
  document.body.append(f);
}

/** Áp theme + mùa (gốc gọi đầu mỗi lần `route()`). */
export function applySeason(): void {
  const ui = S.ui || 'light';
  const root = document.documentElement;
  if (ui === 'auto') delete root.dataset.theme;
  else root.dataset.theme = ui;
  const s = curSeason();
  if (root.dataset.season === s) return;
  root.dataset.season = s;
  document.getElementById('snowfx')?.remove();
  sframe(s);
  const def = D.SEASONS?.[s];
  if (!def) return;
  const box = h('div', { id: 'snowfx', 'aria-hidden': 'true' });
  const ch = def.fx;
  for (let i = 0; i < 14; i++)
    box.append(
      h(
        'span',
        {
          style:
            'left:' +
            Math.random() * 100 +
            '%;animation-duration:' +
            (9 + Math.random() * 9) +
            's;animation-delay:' +
            -Math.random() * 18 +
            's;font-size:' +
            (11 + Math.random() * 12) +
            'px',
        },
        ch[i % ch.length],
      ),
    );
  document.body.append(box);
}
