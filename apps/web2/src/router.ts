/**
 * Router theo `location.hash` — giữ nguyên URL hash của bản học viên (`#home`, `#chuyen-sau-1`,
 * `#b1-dich`…, spec V2 §2). Màn chưa port hiện "Đang làm lại" kèm đợt M14.x; id lạ → Trang chính
 * (như gốc).
 */
import { D } from './data';
import { $, must } from './lib/dom';
import { applySeason } from './lib/theme';
import { vHome } from './views/home';
import { vSoon } from './views/soon';

export type Wave = 'M14.1' | 'M14.3' | 'M14.4' | 'M14.5' | 'M14.6' | 'M14.7' | 'M14.8';

const FIXED: Record<string, [Wave, string]> = {
  'chuyen-sau-1': ['M14.1', 'Chuyên sâu 1'],
  'chuyen-sau-2': ['M14.1', 'Chuyên sâu 2'],
  'luyen-nghe': ['M14.5', 'Luyện nghe'],
  'on-tap': ['M14.3', 'Ôn hôm nay'],
  'cum-tu': ['M14.6', 'Cụm từ giao tiếp'],
  'thong-dung': ['M14.6', 'Từ thông dụng'],
  'trai-nghia': ['M14.6', 'Trái nghĩa, đồng nghĩa'],
  'gia-dinh-tu': ['M14.6', 'Cây từ vựng'],
  'tra-tu': ['M14.6', 'Tra từ'],
  'dia-diem': ['M14.6', 'Địa điểm'],
  'do-meo': ['M14.6', 'Đố mẹo'],
  'kho-tu': ['M14.6', 'Kho từ của tôi'],
  'san-cau': ['M14.6', 'Săn câu'],
  'the-gioi': ['M14.7', 'Thế giới tiếng Thái'],
  'su-that': ['M14.7', 'Sự thật thú vị'],
  'hanh-trinh': ['M14.7', 'Hành trình'],
  'pha-an': ['M14.7', 'Phá án'],
  'vao-bep': ['M14.7', 'Vào bếp'],
  yoga: ['M14.7', 'Yoga'],
  'phat-phap': ['M14.7', 'Phật pháp'],
  'phien-dich': ['M14.7', 'Phiên dịch'],
  'tim-loi': ['M14.7', 'Tìm lỗi'],
  truyen: ['M14.7', 'Truyện'],
  'hoi-thoai-ai': ['M14.8', 'Hội thoại AI'],
  'quan-ly': ['M14.8', 'Quản lý'],
};

const SUFFIX: Record<string, [Wave, string]> = {
  '-dich': ['M14.3', 'Dịch câu'],
  '-mix': ['M14.3', 'Tổng hợp'],
  '-tom-tat': ['M14.4', 'Tóm tắt'],
  '-video': ['M14.4', 'Video bài học'],
  '-cap': ['M14.4', 'Cặp loại từ'],
  '-nghe': ['M14.5', 'Nghe'],
};

/** Bài học có trong dữ liệu (id → tên) — để nhận ra `#b1`, `#c3-dich`… */
function lessonName(id: string): string | null {
  const L = [...(D.CS1 ?? []), ...(D.CS2 ?? [])].find((x) => x.id === id);
  if (L) return L.n;
  const extra: Record<string, string> = {
    lt: 'Loại từ',
    jk: 'ใจ & ขี้',
    'cs1-all': 'Ôn trộn cả Chuyên sâu 1',
    'cs2-all': 'Ôn trộn cả Chuyên sâu 2',
    'nghe-tong-hop': 'Luyện nghe tổng hợp',
  };
  return extra[id] ?? null;
}

/** Màn nào, thuộc đợt nào (null = Trang chính). Tách riêng để test. */
export function resolve(hash: string): { id: string; wave: Wave; title: string } | null {
  const id = (hash || '#home').replace(/^#/, '') || 'home';
  if (id === 'home') return null;
  const f = FIXED[id];
  if (f) return { id, wave: f[0], title: f[1] };
  if (id.startsWith('chang-')) return { id, wave: 'M14.7', title: 'Chặng hành trình' };
  if (id.startsWith('mon-')) return { id, wave: 'M14.7', title: 'Món ăn' };
  const m = /^(.*?)(-dich|-tom-tat|-mix|-nghe|-video|-cap)?$/.exec(id);
  const base = m?.[1] ?? id;
  const suf = m?.[2];
  if (base === 'kho-tu' || base === 'san-cau') {
    const t = FIXED[base]!;
    return { id, wave: t[0], title: t[1] };
  }
  const name = lessonName(base);
  if (!name) return null;
  if (suf) {
    const s = SUFFIX[suf]!;
    return { id, wave: s[0], title: `${name} · ${s[1]}` };
  }
  return { id, wave: 'M14.1', title: name };
}

export function route(): void {
  applySeason();
  const r = resolve(location.hash);
  const fab = $('#fab');
  if (fab) fab.hidden = r?.id === 'tra-tu';
  const v = must('#view');
  if (!r) vHome(v);
  else vSoon(v, r.title, r.wave);
}

export function initRouter(): void {
  addEventListener('hashchange', () => {
    document.body.classList.remove('in-game');
    $('.modal')?.remove();
    try {
      speechSynthesis.cancel();
    } catch {
      /* không có TTS */
    }
    route();
    scrollTo(0, 0);
  });
  route();
}
