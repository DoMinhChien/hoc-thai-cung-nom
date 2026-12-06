/**
 * Gắn hàm chơi cho từng trò (gốc: `f` trong `VGAMES`) — đúng tham số của bản học viên.
 * Trò chưa port (trò câu, loại từ…) chưa đăng ký → bấm ô trò báo "đang làm lại".
 */
import { wpool } from '../lib/lesson';
import { register } from './engine';
import { qtypes } from './q';
import { gClock, gNum, gSay, gScene } from './special';
import {
  gFlash,
  gLink,
  gMatch,
  gMiss,
  gPet,
  gPicListen,
  gPicMatch,
  gQuiz,
  gSort,
  gSpell,
} from './vocab';

/** Các trò từ vựng đã có ở V2 (đợt M14.2). */
export const PORTED_VGAMES = [
  'flash',
  'scene',
  'num',
  'clock',
  'quiz',
  'listen',
  'lspell',
  'match',
  'link',
  'sort',
  'spell',
  'wshadow',
  'wquick',
  'miss',
  'piclisten',
  'picmatch',
  'pet',
] as const;

export function registerGames(): void {
  register('flash', () => gFlash(wpool()));
  register('scene', () => gScene(wpool()));
  register('num', () => gNum());
  register('clock', () => gClock());
  register('quiz', () => gQuiz(wpool(), 10, qtypes()));
  register('listen', () => gQuiz(wpool(), 10, ['a2m'], 'Nghe và chọn', 'listen'));
  register('lspell', () => gQuiz(wpool(), 10, ['a2t'], 'Nghe chọn chữ', 'lspell'));
  register('match', () => gMatch(wpool()));
  register('link', () => gLink(wpool()));
  register('sort', () => gSort(wpool()));
  register('spell', () => gSpell(wpool()));
  register('wshadow', () => gSay(wpool(), 'w', 'shadow'));
  register('wquick', () => gSay(wpool(), 'w', 'quick'));
  register('miss', () => gMiss(wpool()));
  register('piclisten', () => gPicListen(wpool()));
  register('picmatch', () => gPicMatch(wpool()));
  register('pet', () => gPet(wpool()));
}
