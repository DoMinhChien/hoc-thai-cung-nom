/**
 * Schema Zod cho dữ liệu V2 rút từ bản của học viên (`pnpm v2:extract`, spec V2 §3).
 *
 * Tên hằng giữ y như mã gốc (`CS1`, `JK_WORDS`, `LISTEN`…) để port mã 1:1. Hằng chính có schema
 * chi tiết; hằng phụ (bảng nhỏ, cấu hình trò) chỉ kiểm tra dạng mảng / object — đúng dạng là đủ vì
 * dữ liệu chép nguyên văn từ gốc.
 */
import { z } from 'zod';

const str = z.string();
const num = z.number();
/** Gốc dùng 0/1 cho cờ (`c:1`, `draft:1`). */
const flag = z.union([z.number(), z.boolean()]);
const tuple = z.array(z.union([str, num, z.array(z.union([str, num]))]));

export const LessonSrc = z.object({
  id: str,
  n: str,
  th: str,
  draft: flag.optional(),
  numgame: flag.optional(),
  timegame: flag.optional(),
  groups: z.record(str, str),
  /** [th, nghĩa, nhóm, emoji?] */
  W: z.array(z.array(str).min(3)),
  /** [vi, "mảnh|mảnh", từ khoá, câu của cô?] */
  S: z.array(z.array(z.union([str, num])).min(3)),
});

export const JkWord = z.object({
  th: str,
  m: str,
  s: str,
  g: str,
  p: num,
  b: z.array(num).length(4),
  f: z.array(num).length(2),
  fam: str,
  alt: str.optional(),
});

export const JkSent = z.object({
  vi: str,
  t: z.array(str),
  k: str,
  c: flag.optional(),
});

const ListenLine = z.object({
  p: str,
  th: str,
  vi: str,
  t: z.union([num, z.array(str)]).optional(),
  e: num.optional(),
  sg: z.array(z.array(num)).optional(),
});

export const ListenItem = z.object({
  title: str,
  file: str,
  drive: str.optional(),
  size: num.optional(),
  grp: str,
  n: num.optional(),
  src: str.optional(),
  words: z.array(z.object({ th: str, s: str }).loose()).optional(),
  ex: z.array(z.object({ th: str, vi: str, k: str.optional() }).loose()).optional(),
  lines: z.array(ListenLine.loose()).optional(),
});

export const VidItem = z.object({
  id: str,
  title: str,
  th: str,
  d: str,
  src: str,
  lessons: z.array(str),
  lines: z.array(z.object({ p: str, th: str, vi: str }).loose()),
});

/** Hằng có schema chi tiết. */
const DETAILED = {
  IMG: z.record(str, str),
  JK_WORDS: z.array(JkWord),
  JK_GROUPS: z.record(str, z.object({ n: str, f: str, fam: str })),
  JK_SENTS: z.array(JkSent),
  NEAR: z.array(z.array(str)),
  ANT: z.record(str, str),
  CS1: z.array(LessonSrc).min(1),
  CS2: z.array(LessonSrc).min(1),
  PHRD: z.object({
    groups: z.record(str, str),
    W: z.array(z.array(str).min(4)),
    S: z.array(z.array(str).min(3)),
  }),
  LISTEN: z.array(ListenItem),
  VIDS: z.array(VidItem),
  LT: z.object({
    maps: z.array(z.object({ p: num, c: str, d: str, n: z.array(z.array(str)) })),
    tables: z.array(tuple),
    sents: z.array(z.array(z.union([str, num]))),
  }),
  LTSP: z.array(str),
  RR: z.record(str, str),
  FREQ: z.record(str, num),
  CLIP: z.object({ ok: str.startsWith('data:audio/'), no: str.startsWith('data:audio/') }),
  ICP: z.record(str, str),
  MASC: z.record(str, str),
  MMAP: z.record(str, str),
  TURTLE: str,
  TETD: z.record(str, str),
  SEASONS: z.record(str, z.object({ n: str, e: str, th: str, vi: str, fx: z.array(str) })),
  SFR: z.record(str, z.object({ top: str, corner: str, bot: str, deco: str })),
  SFSIDE: z.record(str, str),
  /** [câu Thái, nghĩa Việt] */
  MOTD: z.array(z.array(str).length(2)),
  /** [thứ, tên Việt, màu nền, màu chữ, tên màu] */
  TDAY: z.array(z.array(str).length(5)).length(7),
  TMON: z.array(str).length(12),
  TDIG: z.array(str).length(10),
  TMAB: z.array(str).length(12),
  PAL: z.record(str, str),
  SKC: z.array(z.array(str).length(2)),
  VSK: z.record(str, str),
  SSK: z.record(str, str),
  KB: z.object({ n: z.array(str), s: z.array(str) }),
  KCODES: z.array(z.array(str)),
  SUMS: z.record(str, z.object({ kw: str, ph: str, c: str, intro: str }).loose()),
  TRIPD: z.object({ st: z.array(z.object({ id: str, th: str, vi: str }).loose()) }).loose(),
  COOKD: z.object({
    R: z.array(z.object({ id: str, name: str, vi: str }).loose()),
    KW: z.array(z.array(str)),
  }),
} as const;

/** Mảng / object chung cho hằng phụ. */
const anyArray = z.array(z.unknown());
const anyRecord = z.record(str, z.unknown());

/** Hằng phụ (Thế giới, bảng nhỏ, cấu hình trò) — tên phải có trong file gốc. */
const LOOSE = {
  CLIV: z.array(num),
  CLEMO: z.record(str, str),
  SCATS: anyArray,
  TD: str,
  HN: z.array(str),
  SWAP1: z.record(str, str),
  LCOM: z.array(str),
  NUMS: anyArray,
  CLTIPS: anyArray,
  CLREP: z.array(str),
  CLICB: anyRecord,
  BIGCAT: anyArray,
  CONF: z.array(z.array(str)),
  VOWP: z.array(z.array(str)),
  MORPH: z.record(str, str),
  TIPS: z.record(str, str),
  YAI: z.array(str),
  SILR: z.array(str),
  THR: z.array(str),
  MONTH31: z.array(str),
  MONTH30: z.array(str),
  INT: z.array(num),
  TPICK: z.array(str),
  TRECALL: z.array(str),
  TWRITE: z.array(str),
  FEAT: z.array(str),
  DLGP: anyArray,
  PLACES: anyArray,
  PLMAP: anyRecord,
  RIDDLES: z.array(z.array(str)),
  FAMROOTS: z.array(str),
  ANTS: z.array(z.array(str)),
  SYNS: z.array(z.array(str)),
  SCEN: z.array(z.array(str)),
  RANKS: anyArray,
  YW: z.array(z.array(str)),
  YF: anyArray,
  YCMD: z.array(z.array(str)),
  YGRP: anyArray,
  YPAT: anyArray,
  YYT: z.array(z.array(str)),
  DW: z.array(z.array(str)),
  PRE: z.array(z.array(str)),
  SAY: z.array(z.array(str)),
  ETQ: anyArray,
  HOL: z.array(z.array(str)),
  MEDF: anyRecord,
  CPW: z.array(z.array(str)),
  CPS: z.array(z.array(str)),
  CPW2: z.array(z.array(str)),
  DOCS: anyArray,
  CPR: anyArray,
  FACTS: anyArray,
  ERRS: anyArray,
  PETL: anyArray,
  DROPV: z.array(str),
  DROPS: z.array(str),
  SUMPAL: z.array(str),
  GLS: z.record(str, str),
} as const;

export const V2_SCHEMAS = { ...DETAILED, ...LOOSE };
export type V2Name = keyof typeof V2_SCHEMAS;
export const V2_NAMES = Object.keys(V2_SCHEMAS) as V2Name[];

/**
 * Hằng literal trong gốc nhưng là **trạng thái / cấu hình mã** (mảng rỗng, khoá lưu trữ, bài ảo),
 * không phải dữ liệu → giữ trong mã `apps/web2`, không rút.
 */
export const V2_CODE_CONSTANTS = [
  'KEY',
  'CLIPBUF',
  'MYREF',
  'KPOS',
  'DAY',
  'REV',
  'MYL',
  'HUNT',
  'ACL_DEF',
] as const;

export type V2Data = { [K in V2Name]: z.infer<(typeof V2_SCHEMAS)[K]> };
export type LessonSrcT = z.infer<typeof LessonSrc>;
export type JkWordT = z.infer<typeof JkWord>;
export type JkSentT = z.infer<typeof JkSent>;
