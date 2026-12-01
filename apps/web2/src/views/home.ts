/**
 * Trang chính **tạm của M14.0** (khung): kiểm tra dữ liệu, âm thanh, giọng đọc, giao diện, cài
 * đặt. Trang chính thật (`vHome` của gốc) port ở M14.1.
 */
import { D, HAS_DATA, MANIFEST } from '../data';
import { h } from '../lib/dom';
import { confetti, burst } from '../lib/fx';
import { sfx } from '../lib/sound';
import { say, voicePanel } from '../lib/speech';
import { S, TMUL, knownW } from '../lib/store';
import { settingsPanel } from './settings';

export function vHome(v: HTMLElement): void {
  v.innerHTML = '';
  const n = (k: keyof typeof D) => MANIFEST?.constants?.[k]?.size ?? 0;
  const words = [...(D.CS1 ?? []), ...(D.CS2 ?? [])].flatMap((L) =>
    L.W.map((w) => ({ th: w[0]! })),
  );
  const btn = (label: string, onclick: () => void, testid: string) =>
    h('button', { class: 'btn grey', type: 'button', onclick, 'data-testid': testid }, label);
  v.append(
    h(
      'header',
      { class: 'top' },
      h('div', { class: 'badge', 'aria-hidden': 'true' }, '🐢'),
      h(
        'div',
        {},
        h('h1', {}, 'Ôn tiếng Thái'),
        h('p', {}, 'V2 · khung M14.0 (trang chính thật ở M14.1)'),
      ),
    ),
    h(
      'div',
      { class: 'gbox', 'data-testid': 'data-status' },
      HAS_DATA
        ? h(
            'p',
            {},
            `✅ Dữ liệu V2: ${Object.keys(D).length} bảng · Chuyên sâu 1: ${n('CS1')} bài · Chuyên sâu 2: ${n('CS2')} bài · ${n('LISTEN')} bài nghe · đã thuộc ${words.filter(knownW).length}/${words.length} từ.`,
          )
        : h(
            'p',
            {},
            '⚠️ Bản này chưa có dữ liệu (content-v2/ chưa được commit — chờ owner quyết). Khung, âm thanh dự phòng, giọng đọc và cài đặt vẫn chạy.',
          ),
      h('p', { class: 'note' }, `Tốc độ trò chơi: ×${TMUL()} · Giao diện: ${S.ui || 'light'}`),
    ),
    h('h2', {}, 'Thử khung'),
    h(
      'div',
      { class: 'row', style: 'flex-wrap:wrap;justify-content:flex-start' },
      btn('⚙️ Cài đặt', settingsPanel, 'open-settings'),
      btn('🎙️ Giọng đọc', voicePanel, 'open-voice'),
      btn('🔊 Đọc thử', () => say('สวัสดีค่ะ ยินดีต้อนรับ'), 'say-test'),
      btn(
        '✅ Âm đúng',
        () => {
          sfx.ok();
          burst(true);
        },
        'sfx-ok',
      ),
      btn(
        '❌ Âm sai',
        () => {
          sfx.no();
          burst(false);
        },
        'sfx-no',
      ),
      btn(
        '🎉 Pháo giấy',
        () => {
          sfx.win();
          confetti();
        },
        'confetti',
      ),
    ),
    h('h2', {}, 'Các màn của bản gốc'),
    h(
      'p',
      { class: 'note' },
      'URL giữ nguyên như bản học viên; màn chưa làm hiện đợt sẽ làm: ',
      ...['#chuyen-sau-1', '#b1', '#b1-dich', '#luyen-nghe', '#the-gioi', '#hoi-thoai-ai'].flatMap(
        (x, i) => [i ? ' · ' : '', h('a', { href: x }, x)],
      ),
    ),
  );
}
