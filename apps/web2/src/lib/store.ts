/**
 * Kho tiến độ `S` — y cấu trúc bản học viên (spec V2 §1): một object JSON lưu ở localStorage khoá
 * `thai-a2-jai-khi-v1` (cùng khoá gốc → nhập dữ liệu bản cũ là chép nguyên). Gốc còn đẩy lên
 * `claude.use("db")`; V2 Phase 1 chỉ lưu trên máy + Xuất / Nhập JSON (đồng bộ: M14.8).
 */

export const KEY = 'thai-a2-jai-khi-v1';

/** Bản ghi từ (`S.w[th]`) / câu (`S.s[id]`): c = đúng, x = sai, st = chuỗi đúng liên tiếp. */
export interface Rec {
  c: number;
  x: number;
  st: number;
  /** Các ngày (toDateString) trả lời đúng, giữ 3 ngày gần nhất. */
  dd?: string[];
  /** Số lần đúng trong trò tự nhớ (`RECALLG`). */
  rc?: number;
  [k: string]: unknown;
}

export interface VoicePref {
  engine?: 'browser' | 'claude';
  name?: string;
  cv?: string;
  rate?: number;
  pitch?: number;
}

/** Các khoá gốc dùng; khoá khác (`clr`, `my`, `hunt`, `pet`…) giữ nguyên khi nhập / xuất. */
export interface Store {
  w: Record<string, Rec>;
  s: Record<string, Rec>;
  best: Record<string, unknown>;
  at: number;
  voice?: VoicePref;
  pace?: 'fast' | 'mid' | 'slow';
  ui?: 'light' | 'dark' | 'auto';
  goal?: number;
  onb?: number;
  motd?: string;
  /** ⭐ từ khó / câu khó. */
  h?: Record<string, unknown>;
  hs?: Record<string, unknown>;
  my?: unknown[];
  hunt?: unknown[];
  [k: string]: unknown;
}

const fresh = (): Store => ({ w: {}, s: {}, best: {}, at: 0 });

function load(): Store {
  const S = fresh();
  try {
    const r = localStorage.getItem(KEY);
    if (r) Object.assign(S, JSON.parse(r));
  } catch {
    /* gốc: bỏ qua dữ liệu hỏng */
  }
  return S;
}

export let S: Store = load();

const listeners = new Set<() => void>();
/** Gốc gọi `meters()` sau mỗi lần lưu (cập nhật thước tiến độ). */
export function onSave(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function save(): void {
  S.at = Date.now();
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch {
    /* hết chỗ / chế độ riêng tư: gốc bỏ qua */
  }
  listeners.forEach((f) => f());
}

/** Đọc lại từ localStorage (test, hoặc sau khi nhập). */
export function reload(): void {
  S = load();
}

const st = (map: Record<string, Rec>, k: string): Rec => (map[k] ??= { c: 0, x: 0, st: 0 });

/** Trò "tự nhớ" (không có gợi ý chọn) — đếm vào `rc` của tiêu chí thuộc từ. */
export const RECALLG = new Set(['wquick', 'miss', 'spell', 'flash', 'lspell', 'keys']);

/** Ngữ cảnh trò đang chơi (gốc: biến toàn cục `G`). Máy trò chơi (M14.2) gán vào đây. */
export interface GameCtx {
  id: string;
  seen?: Set<unknown>;
  seenS?: Set<unknown>;
}
let G: GameCtx | null = null;
export const setGameCtx = (g: GameCtx | null): void => {
  G = g;
};

/** Hook SRS (gốc `srsUp`) — gắn ở M14.2/M14.4; M14.0 chưa có. */
let srsHook: ((w: { th: string }, ok: boolean) => void) | null = null;
export const setSrsHook = (f: typeof srsHook): void => {
  srsHook = f;
};

export function markW(w: { th: string }, ok: boolean, now = new Date()): void {
  if (G?.seen && w.th) G.seen.add(w);
  srsHook?.(w, ok);
  const r = st(S.w, w.th);
  if (ok) {
    r.c++;
    r.st++;
    const d = now.toDateString();
    r.dd = r.dd ?? [];
    if (!r.dd.includes(d)) {
      r.dd.push(d);
      if (r.dd.length > 3) r.dd.shift();
    }
    if (G && RECALLG.has(G.id)) r.rc = (r.rc ?? 0) + 1;
  } else {
    r.x++;
    r.st = 0;
  }
  save();
}

export function markS(s: { id: string | number }, ok: boolean): void {
  G?.seenS?.add(s);
  const r = st(S.s, String(s.id));
  if (ok) {
    r.c++;
    r.st++;
  } else {
    r.x++;
    r.st = 0;
  }
  save();
}

/** Thuộc từ: đúng ≥ 3 lần liên tiếp, ở ≥ 2 ngày khác nhau, ≥ 1 lần trong trò tự nhớ. */
export const knownW = (w: { th: string }): boolean => {
  const r = S.w[w.th];
  return !!r && (r.st || 0) >= 3 && (r.dd ?? []).length >= 2 && (r.rc ?? 0) >= 1;
};

/** Thuộc câu: đúng ≥ 2 lần liên tiếp. */
export const knownS = (s: { id: string | number }): boolean => (S.s[String(s.id)]?.st || 0) >= 2;

/** Tốc độ trò chơi: nhân thời gian (Nhanh 1, Vừa 2, Thong thả 3). */
export const TMUL = (): number => {
  const p = S.pace || 'mid';
  return p === 'fast' ? 1 : p === 'slow' ? 3 : 2;
};

// ---------- Xuất / nhập (thay đồng bộ claude.ai, spec V2 §4) ----------

export interface ImportSummary {
  words: number;
  sents: number;
  at: number;
}

/**
 * Đọc dữ liệu bản cũ. Nhận: (1) JSON của `S` (giá trị localStorage `thai-a2-jai-khi-v1`),
 * (2) bản ghi DB của gốc `{json: "<S>", at}`, (3) tệp xuất của V2 `{app, key, data: S}`.
 */
export function parseImport(text: string): Store {
  let x: unknown = JSON.parse(text.trim());
  if (typeof x === 'string') x = JSON.parse(x);
  if (x && typeof x === 'object') {
    const o = x as Record<string, unknown>;
    if (typeof o.json === 'string') x = JSON.parse(o.json);
    else if (o.key === KEY && o.data && typeof o.data === 'object') x = o.data;
  }
  if (!x || typeof x !== 'object' || Array.isArray(x))
    throw new Error('Không phải dữ liệu của app Ôn tiếng Thái');
  const o = x as Record<string, unknown>;
  const isMap = (v: unknown) => v == null || (typeof v === 'object' && !Array.isArray(v));
  if (!('w' in o || 's' in o) || !isMap(o.w) || !isMap(o.s))
    throw new Error('Không phải dữ liệu của app Ôn tiếng Thái');
  return Object.assign(fresh(), o) as Store;
}

export const summarize = (x: Store): ImportSummary => ({
  words: Object.keys(x.w ?? {}).length,
  sents: Object.keys(x.s ?? {}).length,
  at: x.at || 0,
});

/** Thay toàn bộ tiến độ trên máy bằng dữ liệu nhập (người dùng đã xác nhận). */
export function replaceAll(x: Store): void {
  S = Object.assign(fresh(), x);
  save();
}

export function exportJson(): string {
  return JSON.stringify({ app: 'on-tieng-thai-v2', key: KEY, data: S }, null, 1);
}
