/**
 * Bài học V2 — port 1:1 `conv`, `mixLesson`, `JK`, `LTL`, `PHR`, `CS1ALL`, `CS2ALL`, `ALL`, `allW`
 * của bản học viên (dựng từ dữ liệu `content-v2/`). Thiếu dữ liệu → các danh sách rỗng.
 */
import { D } from './index';
import type { LessonSrcT } from './schema';

export interface Word {
  th: string;
  s: string;
  m: string;
  g: string;
  fam: string;
  e?: string;
  ph?: string;
  alt?: string;
  /** Loại từ (bài Loại từ). */
  cls?: string[];
  /** Tranh ใจ/ขี้: số trang, khung mặt nạ, tâm phóng to. */
  p?: number;
  b?: number[];
  f?: number[];
}

export interface Sent {
  id: string | number;
  vi: string;
  t: string[];
  k: string;
  c: number;
  th: string;
  fam: string;
  src?: string;
}

export interface Group {
  n: string;
  f: string;
  fam: string;
}

export interface Lesson {
  id: string;
  /** 1 = Chuyên sâu 1, 2 = Chuyên sâu 2, 3 = Luyện thêm, 0 = ôn trộn. */
  sec: number;
  n: string;
  th: string;
  num?: number;
  dlg?: boolean;
  draft?: unknown;
  numgame?: unknown;
  timegame?: unknown;
  mix?: number;
  img?: number;
  summary?: number;
  badge?: string;
  cls?: number;
  order?: number;
  words: Word[];
  groups: Record<string, Group>;
  sents: Sent[];
  CLS?: string[];
  CD?: Record<string, string>;
}

const conv =
  (SEC: number) =>
  (L: LessonSrcT): Lesson => {
    const words: Word[] = L.W.map((w) => ({
      th: w[0]!,
      s: w[1]!,
      m: w[1]!,
      g: w[2]!,
      fam: w[2]!,
      e: w[3] || '',
    }));
    const groups: Record<string, Group> = {};
    for (const [k, v] of Object.entries(L.groups)) groups[k] = { n: v, f: '', fam: k };
    const by = (t: string) => words.find((w) => w.th === t);
    const sents: Sent[] = L.S.map((s, i) => {
      const t = String(s[1]).split('|');
      return {
        id: L.id + '-' + i,
        vi: String(s[0]),
        t,
        k: String(s[2]),
        c: Number(s[3] ?? 0),
        th: t.join(''),
        fam: (by(String(s[2])) ?? { g: 'x' }).g,
      };
    });
    return {
      id: L.id,
      sec: SEC,
      dlg: ['b2', 'b11', 'b12'].includes(L.id),
      num: +L.id.slice(1),
      n: L.n,
      th: L.th,
      draft: L.draft,
      numgame: L.numgame,
      timegame: L.timegame,
      words,
      groups,
      sents,
    };
  };

export const CS1L: Lesson[] = (D.CS1 ?? []).map(conv(1));
export const CS2L: Lesson[] = (D.CS2 ?? []).map(conv(2));

const JK_SENTS: Sent[] = (D.JK_SENTS ?? []).map((s, i) => ({
  id: i,
  vi: s.vi,
  t: s.t,
  k: s.k,
  c: Number(s.c ?? 0),
  th: s.t.join(''),
  fam: s.k.startsWith('ขี้') ? 'khi' : 'jai',
}));

export const JK: Lesson = {
  id: 'jk',
  sec: 2,
  n: 'ใจ & ขี้',
  th: 'Ngữ pháp bài 9 và 10',
  img: 1,
  summary: 1,
  words: (D.JK_WORDS ?? []).map((w) => ({ ...w })),
  groups: D.JK_GROUPS ?? {},
  sents: JK_SENTS,
  order: 9,
};

function mixLesson(id: string, list: Lesson[], n: string): Lesson {
  const seen = new Set<string>();
  const words: Word[] = [];
  for (const L of list)
    for (const w of L.words)
      if (!seen.has(w.th)) {
        seen.add(w.th);
        words.push({ ...w, g: L.id, fam: L.id });
      }
  const groups: Record<string, Group> = {};
  list.forEach(
    (L) => (groups[L.id] = { n: (L.num ? 'Bài ' + L.num + ': ' : '') + L.n, f: '', fam: L.id }),
  );
  return {
    id,
    sec: 0,
    n,
    th: list === CS1L ? 'Từ vựng và câu của cả 12 bài' : 'Từ vựng và câu của cả khóa',
    mix: 1,
    words,
    groups,
    sents: list.flatMap((L) => L.sents),
  };
}

export const CS1ALL = mixLesson('cs1-all', CS1L, 'Ôn trộn cả Chuyên sâu 1');

export const LTL: Lesson = (() => {
  const nouns = new Map<string, Word & { cls: string[] }>();
  const CD: Record<string, string> = {};
  const add = (n: string, m: string, e: string | undefined, c: string) => {
    let w = nouns.get(n);
    if (!w) {
      w = { th: n, s: m, m, e: e || '', cls: [], g: c, fam: c };
      nouns.set(n, w);
    }
    if (!w.cls.includes(c)) w.cls.push(c);
    if (!w.e && e) w.e = e;
  };
  const LT = D.LT ?? { maps: [], tables: [], sents: [] };
  LT.maps.forEach((x) => {
    if (x.d) CD[x.c] = x.d;
    x.n.forEach(([n, m, e]) => add(n!, m!, e, x.c));
  });
  LT.tables.forEach((row) => {
    const [n, cs, m, e] = row as [string, string[], string, string | undefined];
    cs.forEach((c) => add(n, m, e, c));
  });
  const words = [...nouns.values()];
  const CLS = [...new Set(words.flatMap((w) => w.cls))];
  const groups: Record<string, Group> = {};
  CLS.forEach((c) => (groups[c] = { n: c + (CD[c] ? ' – ' + CD[c] : ''), f: '', fam: c }));
  const sents: Sent[] = LT.sents.map((s, i) => {
    const t = String(s[1]).split('|');
    return {
      id: 'lt-' + i,
      vi: String(s[0]),
      t,
      k: String(s[2]),
      c: 0,
      src: s[4] == null ? undefined : String(s[4]),
      th: t.join(''),
      fam: 'x',
    };
  });
  return {
    id: 'lt',
    sec: 2,
    n: 'Loại từ',
    th: 'ลักษณนาม',
    badge: 'ตัว',
    cls: 1,
    summary: 1,
    words,
    groups,
    sents,
    CLS,
    CD,
    order: 3,
  };
})();

export const PHR: Lesson = (() => {
  const P = D.PHRD ?? { groups: {}, W: [], S: [] };
  const words: Word[] = P.W.map((w) => ({
    th: w[0]!,
    s: w[1]!,
    m: w[1]!,
    ph: w[2]!,
    g: w[3]!,
    fam: w[3]!,
    e: w[4] || '',
  }));
  const groups: Record<string, Group> = {};
  for (const [k, v] of Object.entries(P.groups)) groups[k] = { n: v, f: '', fam: k };
  const sents: Sent[] = P.S.map((x, i) => {
    const t = x[1]!.split('|');
    return { id: 'ph-' + i, vi: x[0]!, t, k: x[2]!, c: 0, th: t.join(''), fam: 'x' };
  });
  return {
    id: 'cum-tu',
    sec: 3,
    n: 'Cụm từ giao tiếp',
    th: 'สำนวนที่ใช้บ่อย',
    badge: '💬',
    words,
    groups,
    sents,
  };
})();

export const CS2ALL = mixLesson('cs2-all', [...CS2L, LTL, JK], 'Ôn trộn cả Chuyên sâu 2');

export const ALL: Lesson[] = [...CS1L, ...CS2L, LTL, JK, PHR, CS1ALL, CS2ALL];

// Gốc: `ALL.forEach(L=>{if(SUMS[L.id])L.summary=1;})`
ALL.forEach((L) => {
  if (D.SUMS?.[L.id]) L.summary = 1;
});

export const lessonById = (id: string): Lesson | undefined => ALL.find((L) => L.id === id);

/** Bài có video truyện (`VIDS`). */
export const hasVideo = (L: Lesson): boolean =>
  (D.VIDS ?? []).some((x) => x.lessons.includes(L.id));

let ALLW: Map<string, Word> | null = null;
/** Mọi từ của mọi bài (từ đầu tiên thắng). Gốc gộp thêm bài Thế giới / Kho từ (M14.6–M14.7). */
export function allW(): Map<string, Word> {
  if (ALLW) return ALLW;
  ALLW = new Map();
  ALL.forEach((L) =>
    L.words.forEach((w) => {
      if (!ALLW!.has(w.th)) ALLW!.set(w.th, w);
    }),
  );
  return ALLW;
}
