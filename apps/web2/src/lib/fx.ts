/** Hiệu ứng — port `confetti`, `burst` của bản học viên. */
import { $, h, pick } from './dom';

export function confetti(): void {
  const c = $<HTMLCanvasElement>('#fx');
  const x = c?.getContext?.('2d');
  if (!c || !x) return;
  c.width = innerWidth;
  c.height = innerHeight;
  const cols = ['#E8505B', '#F4B63F', '#2E9E5B', '#2F80ED', '#9B51E0'];
  const P = Array.from({ length: 140 }, () => ({
    x: Math.random() * c.width,
    y: -20 - Math.random() * c.height * 0.5,
    vx: (Math.random() - 0.5) * 3,
    vy: 2 + Math.random() * 4,
    r: Math.random() * 6,
    c: pick(cols),
    a: Math.random() * 6,
  }));
  let n = 0;
  (function f() {
    x.clearRect(0, 0, c.width, c.height);
    for (const p of P) {
      p.x += p.vx;
      p.y += p.vy;
      p.a += 0.1;
      x.save();
      x.translate(p.x, p.y);
      x.rotate(p.a);
      x.fillStyle = p.c;
      x.fillRect(-4, -3, 8 + p.r, 6);
      x.restore();
    }
    if (++n < 160) requestAnimationFrame(f);
    else x.clearRect(0, 0, c.width, c.height);
  })();
}

let lastB = 0;
/** Chữ "+1" bay lên khi đúng / sai trong trò (gốc: chặn lặp 500 ms). */
export function burst(ok: boolean): void {
  const n = Date.now();
  if (n - lastB < 500) return;
  lastB = n;
  const d = h(
    'div',
    { class: 'burst ' + (ok ? 'ok' : 'no') },
    ok
      ? pick(['เก่งมาก! 🎉', 'ถูกต้อง! ⭐', 'เยี่ยม! 👏', 'สุดยอด! 🌟', 'ใช่เลย! ✅'])
      : pick(['ไม่เป็นไร 💪', 'ลองใหม่นะ 🙂', 'เกือบแล้ว! 😅']),
  );
  document.body.append(d);
  setTimeout(() => d.remove(), 1100);
}
