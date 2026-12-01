import { beforeEach, describe, expect, it } from 'vitest';
import {
  KEY,
  S,
  TMUL,
  exportJson,
  knownS,
  knownW,
  markS,
  markW,
  parseImport,
  replaceAll,
  setGameCtx,
  summarize,
} from './store';

const w = { th: 'ใจดี' };
const day = (n: number) => new Date(2026, 10, n, 9);

beforeEach(() => {
  localStorage.clear();
  replaceAll({ w: {}, s: {}, best: {}, at: 0 });
  setGameCtx(null);
});

describe('kho tiến độ S (y gốc)', () => {
  it('lưu vào localStorage khoá gốc', () => {
    markW(w, true, day(1));
    const saved = JSON.parse(localStorage.getItem(KEY)!);
    expect(saved.w['ใจดี']).toMatchObject({ c: 1, x: 0, st: 1 });
    expect(saved.at).toBeGreaterThan(0);
  });

  it('knownW: 3 đúng liên tiếp + 2 ngày + ≥1 lần trò tự nhớ', () => {
    setGameCtx({ id: 'match' });
    markW(w, true, day(1));
    markW(w, true, day(1));
    markW(w, true, day(2));
    expect(knownW(w)).toBe(false); // chưa có lần trò tự nhớ
    setGameCtx({ id: 'spell' });
    markW(w, true, day(2));
    expect(knownW(w)).toBe(true);
    markW(w, false, day(3)); // sai → chuỗi về 0
    expect(knownW(w)).toBe(false);
    expect(S.w['ใจดี']).toMatchObject({ c: 4, x: 1, st: 0, rc: 1 });
  });

  it('knownW: đúng nhiều trong cùng 1 ngày chưa đủ', () => {
    setGameCtx({ id: 'flash' });
    for (let i = 0; i < 5; i++) markW(w, true, day(1));
    expect(knownW(w)).toBe(false);
  });

  it('dd chỉ giữ 3 ngày gần nhất', () => {
    for (const d of [1, 2, 3, 4]) markW(w, true, day(d));
    expect(S.w['ใจดี']!.dd).toEqual([day(2), day(3), day(4)].map((d) => d.toDateString()));
  });

  it('knownS: 2 đúng liên tiếp', () => {
    const s = { id: 'b1-0' };
    markS(s, true);
    expect(knownS(s)).toBe(false);
    markS(s, true);
    expect(knownS(s)).toBe(true);
  });

  it('TMUL theo tốc độ (Nhanh 1 · Vừa 2 · Thong thả 3)', () => {
    expect(TMUL()).toBe(2);
    S.pace = 'fast';
    expect(TMUL()).toBe(1);
    S.pace = 'slow';
    expect(TMUL()).toBe(3);
  });
});

describe('nhập dữ liệu bản cũ', () => {
  const old = {
    w: { ใจดี: { c: 3, x: 0, st: 3 } },
    s: { 'jk-1': { c: 2, x: 1, st: 2 } },
    best: {},
    at: 5,
    clr: { x: 1 },
  };

  it('nhận JSON của S (giá trị localStorage)', () => {
    const x = parseImport(JSON.stringify(old));
    expect(summarize(x)).toEqual({ words: 1, sents: 1, at: 5 });
    expect(x.clr).toEqual({ x: 1 }); // giữ khoá khác của gốc
  });

  it('nhận bản ghi DB gốc {json, at} và chuỗi JSON lồng', () => {
    expect(summarize(parseImport(JSON.stringify({ json: JSON.stringify(old), at: 5 }))).words).toBe(
      1,
    );
    expect(summarize(parseImport(JSON.stringify(JSON.stringify(old)))).sents).toBe(1);
  });

  it('nhận tệp xuất của V2 (khứ hồi)', () => {
    replaceAll(parseImport(JSON.stringify(old)));
    const back = parseImport(exportJson());
    expect(back.w).toEqual(old.w);
    expect(back.clr).toEqual(old.clr);
  });

  it('từ chối dữ liệu lạ', () => {
    expect(() => parseImport('[1,2]')).toThrow();
    expect(() => parseImport('{"a":1}')).toThrow();
    expect(() => parseImport('không phải json')).toThrow();
  });
});
