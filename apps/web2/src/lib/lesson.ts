/**
 * Bài đang học + bộ lọc từ / câu — port `LES`, `WORDS`, `SENTS`, `GROUPS`, `WF`, `SF`, `useLesson`,
 * `wpool`, `spool`, `lprog` của bản học viên (gốc là biến toàn cục).
 */
import type { Group, Lesson, Sent, Word } from '../data/lessons';
import { toast } from './dom';
import { S, knownS, knownW } from './store';

export const L = {
  LES: null as Lesson | null,
  WORDS: [] as Word[],
  SENTS: [] as Sent[],
  GROUPS: {} as Record<string, Group>,
  /** Bộ từ: all | weak | hard | jai | khi | <nhóm>. */
  WF: 'all',
  /** Bộ câu: all | weak | hard | co | jai | khi. */
  SF: 'all',
};

export function useLesson(x: Lesson | null): void {
  if (L.LES === x) return;
  L.LES = x;
  if (!x) return;
  L.WORDS = x.words;
  L.SENTS = x.sents;
  L.GROUPS = x.groups;
  L.WF = 'all';
  L.SF = 'all';
}

/** [số từ đã thuộc, tổng số từ]. */
export const lprog = (x: Lesson): [number, number] => [
  x.words.filter(knownW).length,
  x.words.length,
];

const hardW = (w: Word) => !!S.h?.[w.th];
const hardS = (s: Sent) => !!S.hs?.[String(s.id)];

/** Bộ từ cho trò chơi theo `WF`; từ ⭐ khó lặp lại thêm 1 lần (trừ khi đang chọn bộ ⭐). */
export function wpool(): Word[] {
  const { WORDS, WF, GROUPS } = L;
  let p = WORDS;
  if (WF === 'jai' || WF === 'khi') p = WORDS.filter((w) => w.fam === WF);
  else if (WF === 'weak') p = WORDS.filter((w) => !knownW(w));
  else if (WF === 'hard') p = WORDS.filter(hardW);
  else if (GROUPS[WF]) p = WORDS.filter((w) => w.g === WF || w.cls?.includes(WF));
  if (p.length < 4) {
    toast('Bộ này còn ít từ, dùng tất cả các từ của bài');
    p = WORDS;
  }
  if (WF !== 'hard') p = p.concat(p.filter(hardW));
  return p;
}

export function spool(): Sent[] {
  const { SENTS, SF } = L;
  let p = SENTS;
  if (SF === 'jai' || SF === 'khi') p = SENTS.filter((s) => s.fam === SF);
  else if (SF === 'weak') p = SENTS.filter((s) => !knownS(s));
  else if (SF === 'hard') p = SENTS.filter(hardS);
  else if (SF === 'co') p = SENTS.filter((s) => s.c);
  if (p.length < 3) {
    toast('Bộ này còn ít câu, dùng tất cả các câu của bài');
    p = SENTS;
  }
  if (SF !== 'hard') p = p.concat(p.filter(hardS));
  return p;
}

/** Bài có đủ hình (emoji) cho trò hình — gốc `hasPics`. */
export const hasPics = (): boolean => L.WORDS.filter((w) => w.e).length >= 6;
