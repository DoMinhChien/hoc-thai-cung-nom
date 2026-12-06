/**
 * Ôn ngắt quãng — port 1:1 `srsUp`, `today0`, `DAY`, `INT` của bản học viên. Mỗi lần trả lời trong
 * trò (`markW`) cập nhật cấp `lv` và hạn ôn `due` của từ (`S.r`), đếm lượt ôn trong ngày (`S.rd`).
 * Màn "Ôn tập" đọc các khoá này có ở M14.3.
 */
import { D } from '../data';
import { S } from './store';

export const DAY = 864e5;
export const INT = (): number[] => D.INT ?? [1, 3, 7, 14, 30, 60];

export const today0 = (now = Date.now()): number => {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

interface SrsRec {
  lv: number;
  due: number;
  t0: number;
}

export function srsUp(w: { th?: string } | null | undefined, ok: boolean, now = Date.now()): void {
  if (!w || !w.th) return;
  const st = S as { r?: Record<string, SrsRec>; rd?: { d: string; n: number } };
  st.r = st.r || {};
  let r = st.r[w.th];
  if (!r) st.r[w.th] = r = { lv: 0, due: 0, t0: now };
  const isDue = r.due <= now;
  const iv = INT();
  if (ok) {
    if (isDue) {
      r.lv = Math.min(r.lv + 1, iv.length);
      r.due = today0(now) + iv[r.lv - 1]! * DAY;
    }
  } else {
    r.lv = 0;
    r.due = today0(now);
  }
  if (isDue || !ok) {
    const k = new Date(now).toDateString();
    if (!st.rd || st.rd.d !== k) st.rd = { d: k, n: 0 };
    st.rd.n++;
  }
}
