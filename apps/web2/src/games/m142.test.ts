/**
 * Unit test M14.2 — hàm phụ của trò (số / giờ tiếng Thái, chữ viết sai, LCS, cấp gà, ôn ngắt quãng)
 * và máy trò chơi (`openGame` → `finish`: sao, kỷ lục, danh sách ôn; `later` hủy khi đổi trò).
 * Dữ liệu giả (vi.mock).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../data', () => {
  const W = [
    ['หนึ่ง', 'Một', 'a', '1️⃣'],
    ['สอง', 'Hai', 'a', '2️⃣'],
    ['สาม', 'Ba', 'b', '3️⃣'],
    ['สี่', 'Bốn', 'b', '4️⃣'],
    ['ห้า', 'Năm', 'b', '5️⃣'],
    ['หก', 'Sáu', 'b', '6️⃣'],
  ];
  const D = {
    CS1: [{ id: 'b1', n: 'Một', th: 'หนึ่ง', groups: { a: 'A', b: 'B' }, W, S: [] }],
    CS2: [],
    JK_WORDS: [],
    JK_GROUPS: {},
    JK_SENTS: [],
    LT: { maps: [], tables: [], sents: [] },
    PHRD: { groups: {}, W: [], S: [] },
    HN: ['', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า', 'สิบ', 'สิบเอ็ด'],
    TD: '๐๑๒๓๔๕๖๗๘๙',
    INT: [1, 3, 7, 14, 30, 60],
    PETL: [
      [0, '🥚', 'Quả trứng'],
      [20, '🐣', 'Gà con mới nở'],
      [60, '🐥', 'Gà con'],
    ],
    CONF: [['ร', 'ล']],
    VOWP: [['ิ', 'ี']],
    SWAP1: { ร: 'ล' },
    NEAR: [['หนึ่ง', 'สอง']],
    SKC: [['read', '📖 Đọc']],
    VSK: {},
    SSK: {},
    PAL: { read: '#000' },
    TPICK: [],
    TWRITE: [],
    DROPV: [],
  };
  return { D, HAS_DATA: true, MANIFEST: null, need: () => undefined };
});

const { thaiNum, thaiTime, toTD, fmt } = await import('./special');
const { hasSilent, silentVariants, lcs, near, spellTraps, mut } = await import('./q');
const { petLv } = await import('./vocab');
const { srsUp, today0, DAY } = await import('../lib/srs');
const { openGame, finish, later, game, inGame, closeGame, hud, register, intro } =
  await import('./engine');
const { CS1L } = await import('../data/lessons');
const { useLesson } = await import('../lib/lesson');
// Namespace (không destructure): `S` được gán lại khi `replaceAll` → cần live binding.
const store = await import('../lib/store');
const { replaceAll } = store;

const shell = () => {
  document.body.innerHTML = `<div id="view"></div><div id="game" hidden><div class="gbar">
    <button id="gX"></button><h2 id="gTitle"></h2><div id="hud"></div><button id="gSw" hidden></button></div>
    <div id="stage"></div><aside id="gside"></aside><div id="gpager"></div></div><canvas id="fx"></canvas>
    <div id="toast"></div>`;
};

beforeEach(() => {
  localStorage.clear();
  replaceAll({ w: {}, s: {}, best: {}, at: 0 });
  shell();
  useLesson(CS1L[0]!);
});
afterEach(() => {
  closeGame();
  vi.useRealTimers();
});

describe('số, giờ tiếng Thái', () => {
  it('thaiNum: เอ็ด, ยี่สิบ, hàng triệu', () => {
    expect(thaiNum(0)).toBe('ศูนย์');
    expect(thaiNum(11)).toBe('สิบเอ็ด');
    expect(thaiNum(21)).toBe('ยี่สิบเอ็ด');
    expect(thaiNum(101)).toBe('หนึ่งร้อยเอ็ด');
    expect(thaiNum(1_000_001)).toBe('หนึ่งล้านเอ็ด');
    expect(thaiNum(2_500_000)).toBe('สองล้านห้าแสน');
  });
  it('toTD + fmt: chữ số Thái, dấu phẩy nghìn', () => {
    expect(fmt(12345)).toBe('12,345');
    expect(toTD(fmt(2026))).toBe('๒,๐๒๖');
  });
  it('thaiTime: 6 khung giờ Thái + ครึ่ง / นาที', () => {
    expect(thaiTime(0, 0)).toBe('เที่ยงคืน');
    expect(thaiTime(2, 0)).toBe('ตีสอง');
    expect(thaiTime(7, 0)).toBe('เจ็ดโมงเช้า');
    expect(thaiTime(7, 30)).toBe('เจ็ดโมงครึ่ง');
    expect(thaiTime(12, 0)).toBe('เที่ยงวัน');
    expect(thaiTime(13, 15)).toBe('บ่ายโมงสิบห้านาที');
    expect(thaiTime(17, 0)).toBe('ห้าโมงเย็น');
    expect(thaiTime(20, 0)).toBe('สองทุ่ม');
  });
});

describe('chữ viết sai chính tả', () => {
  it('hasSilent + silentVariants (bỏ / dời ์, ห นำ, ทร)', () => {
    expect(hasSilent('จันทร์')).toBe(true);
    expect(hasSilent('หมา')).toBe(true);
    expect(hasSilent('กิน')).toBe(false);
    const v = silentVariants('หมา');
    expect(v).toEqual(expect.arrayContaining(['มา', 'อมา', 'มหา']));
    expect(v).not.toContain('หมา');
    expect(silentVariants('ทราย')).toEqual(expect.arrayContaining(['ซาย', 'สาย', 'ทาย']));
  });
  it('mut: đổi đúng 1 kiểu, ra chữ khác', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.1); // < .35 → phụ âm dễ lẫn ร ↔ ล
    expect(mut('รัก')).toBe('ลัก');
    vi.restoreAllMocks();
  });
  it('spellTraps: không trùng từ thật, đánh dấu fake', () => {
    const w = CS1L[0]!.words[0]!;
    const t = spellTraps(w, 3);
    expect(t).toHaveLength(3);
    for (const x of t) expect(x.th).not.toBe(w.th);
  });
  it('lcs + near', () => {
    expect(lcs(['a', 'b', 'c'], ['a', 'c']).len).toBe(2);
    expect(near({ th: 'สอง' })).toEqual(['หนึ่ง', 'สอง']);
    expect(near({ th: 'xx' })).toEqual(['xx']);
  });
});

describe('cấp gà, ôn ngắt quãng', () => {
  it('petLv theo XP', () => {
    expect(petLv(0)[1]).toBe('🥚');
    expect(petLv(25)[1]).toBe('🐣');
    expect(petLv(999)[1]).toBe('🐥');
  });
  it('srsUp: đúng khi đến hạn → lên cấp, hạn mới; sai → về 0, hạn hôm nay; đếm lượt', () => {
    const now = new Date(2026, 11, 6, 10).getTime();
    srsUp({ th: 'ก' }, true, now);
    const r = (store.S as unknown as { r: Record<string, { lv: number; due: number }> }).r['ก']!;
    expect(r.lv).toBe(1);
    expect(r.due).toBe(today0(now) + 1 * DAY);
    srsUp({ th: 'ก' }, true, now); // chưa đến hạn → giữ cấp
    expect(r.lv).toBe(1);
    srsUp({ th: 'ก' }, false, now);
    expect(r).toMatchObject({ lv: 0, due: today0(now) });
    expect((store.S as unknown as { rd: { n: number } }).rd.n).toBe(2);
  });
});

describe('máy trò chơi', () => {
  it('openGame → hud/pager; finish: sao, kỷ lục, danh sách ôn, chơi lại', () => {
    const again = vi.fn();
    openGame('quiz', 'Đố vui', again);
    expect(document.querySelector<HTMLElement>('#game')!.hidden).toBe(false);
    expect(document.body.classList.contains('in-game')).toBe(true);
    hud('3/10', '⭐ 0');
    expect(document.querySelector('#gpager')!.textContent).toBe('◁  3 / 10  ▷');
    const G = game();
    G.total = 10;
    G.right = 7;
    G.score = 500;
    G.wrong.add({ th: 'สอง', s: 'Hai' });
    G.wrong.add({ th: 'สาม', s: 'Ba' });
    finish();
    const res = document.querySelector('#stage .res')!;
    expect(res.querySelector('.stars')!.getAttribute('aria-label')).toBe('2 sao');
    expect(res.textContent).toContain('Đúng 7/10 · 500 điểm');
    expect(store.S.best['b1:quiz']).toEqual({ score: 500, stars: 2 });
    expect(res.querySelectorAll('.wl .bchip')).toHaveLength(2);
    [...res.querySelectorAll('button')].find((b) => b.textContent === 'Chỉ ôn phần sai')!.click();
    expect(again).toHaveBeenCalledWith([expect.objectContaining({ th: 'สอง' }), expect.anything()]);
  });

  it('kỷ lục chỉ tăng; ngưỡng sao 90 / 70 / 40%', () => {
    store.S.best['b1:tf'] = { score: 900, stars: 3 };
    openGame('tf', 'x', () => {});
    Object.assign(game(), { total: 10, right: 4, score: 100 });
    finish();
    expect(store.S.best['b1:tf']).toEqual({ score: 900, stars: 3 });
    expect(document.querySelector('.stars')!.getAttribute('aria-label')).toBe('1 sao');
  });

  it('later: hủy khi đóng / mở trò khác', () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    openGame('a', 'A', () => {});
    later(fn, 500);
    openGame('b', 'B', () => {});
    vi.advanceTimersByTime(600);
    expect(fn).not.toHaveBeenCalled();
    closeGame();
    expect(inGame()).toBeNull();
    expect(document.body.classList.contains('in-game')).toBe(false);
  });

  it('intro: trò đã đăng ký chạy luôn; chưa đăng ký → báo đợt', () => {
    const f = vi.fn();
    register('x1', f);
    intro({ id: 'x1', n: 'X', d: '', i: '', c: '#000' });
    expect(f).toHaveBeenCalled();
    intro({ id: 'chua-co', n: 'Y', d: '', i: '', c: '#000', lt: 1 });
    expect(document.querySelector('#toast')!.textContent).toContain('M14.4');
  });
});
