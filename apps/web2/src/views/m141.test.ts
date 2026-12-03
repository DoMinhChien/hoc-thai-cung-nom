/**
 * Unit test M14.1 — dựng bài học (`conv`, `mixLesson`, `LTL`), bộ lọc từ / câu (`wpool`, `spool`),
 * số → chữ Thái, câu đọc ngày, câu động viên, nhận dạng máy, tab bài học. Dữ liệu giả (vi.mock).
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../data', () => {
  const W = [
    ['หนึ่ง', 'Một', 'a', '1️⃣'],
    ['สอง', 'Hai', 'a', '2️⃣'],
    ['สาม', 'Ba', 'b', ''],
    ['สี่', 'Bốn', 'b'],
    ['ห้า', 'Năm', 'b', '5️⃣'],
  ];
  const S = [
    ['Một hai.', 'หนึ่ง|สอง', 'หนึ่ง', 1],
    ['Ba bốn.', 'สาม|สี่', 'สาม'],
    ['Năm.', 'ห้า', 'ห้า'],
  ];
  const D = {
    CS1: [
      { id: 'b1', n: 'Một', th: 'หนึ่ง', groups: { a: 'A', b: 'B' }, W, S },
      { id: 'b2', n: 'Hai', th: 'สอง', groups: { a: 'A' }, W: W.slice(0, 2), S: [] },
    ],
    CS2: [
      { id: 'c1', n: 'C1', th: 'ค', groups: { a: 'A' }, W, S },
      { id: 'c12', n: 'C12', th: 'ที่', groups: { a: 'A' }, W, S },
    ],
    JK_WORDS: [],
    JK_GROUPS: {},
    JK_SENTS: [{ vi: 'x', t: ['ขี้', 'อาย'], k: 'ขี้อาย', c: 1 }],
    LT: {
      maps: [
        { p: 1, c: 'ตัว', d: 'Con vật', n: [['หมา', 'Chó', '🐕']] },
        { p: 1, c: 'คัน', d: 'Xe', n: [['รถ', 'Xe']] },
      ],
      tables: [['หมา', ['ตัว', 'คน'], 'Chó', '']],
      sents: [['Hai con chó.', 'หมา|สอง|ตัว', 'ตัว', 1, 'Truyện']],
    },
    PHRD: { groups: {}, W: [], S: [] },
    SUMS: { c12: { kw: 'ที่', ph: '', c: '', intro: '' } },
    VIDS: [{ id: 'v', title: '', th: '', d: '', src: '', lessons: ['c12'], lines: [] }],
    TDIG: ['ศูนย์', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'],
    TDAY: [['อาทิตย์'], ['จันทร์'], ['อังคาร'], ['พุธ'], ['พฤหัสบดี'], ['ศุกร์'], ['เสาร์']],
    TMON: [
      'มกราคม',
      'กุมภาพันธ์',
      'มีนาคม',
      'เมษายน',
      'พฤษภาคม',
      'มิถุนายน',
      'กรกฎาคม',
      'สิงหาคม',
      'กันยายน',
      'ตุลาคม',
      'พฤศจิกายน',
      'ธันวาคม',
    ],
    MOTD: [
      ['ก', 'a'],
      ['ข', 'b'],
      ['ค', 'c'],
    ],
    DROPV: ['odd'],
  };
  return { D, HAS_DATA: true, MANIFEST: null, need: () => undefined };
});

const { CS1L, CS2L, CS1ALL, CS2ALL, LTL, JK, allW, lessonById } = await import('../data/lessons');
const { L, useLesson, wpool, spool, lprog, hasPics } = await import('../lib/lesson');
const { replaceAll } = await import('../lib/store');
const { thNumWord } = await import('../lib/ui');
const { dateRead, motdToday } = await import('./home');
const { deviceOf } = await import('./onboard');
const { cs2Order } = await import('./course');
const { lessonTabs } = await import('./lesson');
const { VGAMES } = await import('../games/catalog');

const known = { c: 3, x: 0, st: 3, dd: ['a', 'b'], rc: 1 };

beforeEach(() => {
  localStorage.clear();
  replaceAll({ w: {}, s: {}, best: {}, at: 0 });
  useLesson(null);
});

describe('dựng bài học như gốc', () => {
  it('conv: từ, nhóm, câu (id, mảnh, câu của cô, fam theo từ khoá)', () => {
    const b1 = CS1L[0]!;
    expect(b1).toMatchObject({ id: 'b1', sec: 1, num: 1, dlg: false });
    expect(b1.words[0]).toEqual({ th: 'หนึ่ง', s: 'Một', m: 'Một', g: 'a', fam: 'a', e: '1️⃣' });
    expect(b1.words[3]!.e).toBe('');
    expect(b1.groups.b).toEqual({ n: 'B', f: '', fam: 'b' });
    expect(b1.sents[0]).toMatchObject({
      id: 'b1-0',
      t: ['หนึ่ง', 'สอง'],
      th: 'หนึ่งสอง',
      c: 1,
      fam: 'a',
    });
    expect(b1.sents[1]!.c).toBe(0);
    expect(CS2L[1]!.num).toBe(12);
  });

  it('ôn trộn: bỏ từ trùng, nhóm theo bài', () => {
    expect(CS1ALL.words).toHaveLength(5);
    expect(CS1ALL.words[0]!.g).toBe('b1');
    expect(CS1ALL.groups.b1!.n).toBe('Bài 1: Một');
    expect(CS1ALL.sents).toHaveLength(3);
    expect(CS1ALL.th).toBe('Từ vựng và câu của cả 12 bài');
    expect(CS2ALL.th).toBe('Từ vựng và câu của cả khóa');
  });

  it('Loại từ: gộp danh từ từ sơ đồ + bảng, nhiều loại từ', () => {
    const dog = LTL.words.find((w) => w.th === 'หมา')!;
    expect(dog.cls).toEqual(['ตัว', 'คน']);
    expect(dog.e).toBe('🐕');
    expect(LTL.CLS).toEqual(['ตัว', 'คน', 'คัน']);
    expect(LTL.groups['ตัว']!.n).toBe('ตัว – Con vật');
    expect(LTL.sents[0]).toMatchObject({ id: 'lt-0', src: 'Truyện', c: 0 });
  });

  it('ใจ & ขี้: câu có fam theo từ khoá', () => {
    expect(JK.sents[0]).toMatchObject({ id: 0, th: 'ขี้อาย', fam: 'khi' });
  });

  it('Chuyên sâu 2: Loại từ ở vị trí 3, ใจ & ขี้ ở 9, ôn trộn cuối', () => {
    expect(cs2Order().map((x) => x.id)).toEqual(['c1', 'lt', 'jk', 'c12', 'cs2-all']);
  });

  it('SUMS → bài có Tóm tắt; tab theo thứ tự gốc', () => {
    expect(lessonById('c12')!.summary).toBe(1);
    expect(lessonTabs(lessonById('c12')!).map((t) => t[0])).toEqual([
      '-video',
      '-tom-tat',
      '',
      '-dich',
      '-mix',
    ]);
    expect(lessonTabs(LTL)[0]).toEqual(['-tom-tat', '🗺️ Sơ đồ']);
    expect(lessonTabs(CS1L[0]!).map((t) => t[0])).toEqual(['', '-dich', '-mix']);
  });

  it('allW: từ đầu tiên thắng', () => {
    expect(allW().get('หนึ่ง')!.g).toBe('a');
  });

  it('VGAMES: thêm ltree, lodd lên đầu, bỏ DROPV', () => {
    expect(VGAMES.slice(0, 2).map((g) => g.id)).toEqual(['ltree', 'lodd']);
    expect(VGAMES.some((g) => g.id === 'odd')).toBe(false);
  });
});

describe('bộ lọc từ / câu', () => {
  it('lprog + Chưa thuộc', () => {
    replaceAll({ w: { หนึ่ง: known }, s: {}, best: {}, at: 0 });
    useLesson(CS1L[0]!);
    expect(lprog(CS1L[0]!)).toEqual([1, 5]);
    L.WF = 'weak';
    expect(wpool().map((w) => w.th)).toEqual(['สอง', 'สาม', 'สี่', 'ห้า']);
  });

  it('⭐ từ khó lặp thêm 1 lần; bộ ⭐ ít hơn 4 → dùng cả bài', () => {
    replaceAll({ w: {}, s: {}, best: {}, at: 0, h: { สาม: 1 } });
    useLesson(CS1L[0]!);
    expect(wpool()).toHaveLength(6);
    L.WF = 'hard';
    expect(wpool()).toHaveLength(5);
  });

  it('theo nhóm (cả loại từ `cls`)', () => {
    useLesson(CS1L[0]!);
    L.WF = 'b'; // 3 từ < 4 → cả bài
    expect(wpool().map((w) => w.th)).toEqual(['หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า']);
    useLesson(LTL);
    L.WF = 'ตัว'; // หมา (cls ตัว, คน) — 1 từ < 4 → cả bài Loại từ
    expect(wpool()).toHaveLength(LTL.words.length);
  });

  it('spool: câu của cô, < 3 câu → cả bài', () => {
    useLesson(CS1L[0]!);
    L.SF = 'co';
    expect(spool()).toHaveLength(3);
    replaceAll({ w: {}, s: {}, best: {}, at: 0, hs: { 'b1-2': 1 } });
    L.SF = 'all';
    expect(spool().map((s) => s.id)).toEqual(['b1-0', 'b1-1', 'b1-2', 'b1-2']);
  });

  it('đổi bài → đặt lại bộ lọc', () => {
    useLesson(CS1L[0]!);
    L.WF = 'weak';
    useLesson(CS1L[1]!);
    expect(L.WF).toBe('all');
    expect(hasPics()).toBe(false);
  });
});

describe('ngày tiếng Thái, câu động viên, máy', () => {
  it('thNumWord', () => {
    expect(thNumWord(0)).toBe('ศูนย์');
    expect(thNumWord(11)).toBe('สิบเอ็ด');
    expect(thNumWord(21)).toBe('ยี่สิบเอ็ด');
    expect(thNumWord(3)).toBe('สาม');
    expect(thNumWord(2569)).toBe('สองพันห้าร้อยหกสิบเก้า');
  });

  it('dateRead: thứ + ngày + tháng + năm Phật lịch', () => {
    expect(dateRead(new Date(2026, 11, 3))).toBe('วันพฤหัสบดีที่สาม ธันวาคม พุทธศักราชสองพันห้าร้อยหกสิบเก้า');
  });

  it('motdToday: cùng ngày cùng câu, đổi theo ngày', () => {
    const a = motdToday(new Date(2026, 0, 1, 8));
    expect(motdToday(new Date(2026, 0, 1, 22))).toEqual(a);
    expect(motdToday(new Date(2026, 0, 2))).not.toEqual(a);
  });

  it('deviceOf', () => {
    expect(deviceOf('Mozilla (iPhone; CPU iPhone OS 17_0)')).toBe('ios');
    expect(deviceOf('Mozilla (Macintosh; Intel Mac OS X)', 5)).toBe('ios');
    expect(deviceOf('Mozilla (Macintosh; Intel Mac OS X)', 0)).toBe('mac');
    expect(deviceOf('Mozilla (Linux; Android 14)')).toBe('android');
    expect(deviceOf('Mozilla (Windows NT 10.0)')).toBe('win');
    expect(deviceOf('curl')).toBe('other');
  });
});
