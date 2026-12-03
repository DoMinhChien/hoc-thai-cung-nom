/** Hướng dẫn cho người mới (3 bước) — port 1:1 `onboard` của bản học viên. */
import { h } from '../lib/dom';
import { confetti } from '../lib/fx';
import { say } from '../lib/speech';
import { S, save } from '../lib/store';
import { mascot } from '../lib/ui';

export type Dev = 'ios' | 'android' | 'win' | 'mac' | 'other';

export function deviceOf(ua: string, touchPoints = 0): Dev {
  return /iPhone|iPad|Macintosh.*Mobile/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1)
    ? 'ios'
    : /Android/.test(ua)
      ? 'android'
      : /Windows/.test(ua)
        ? 'win'
        : /Mac/.test(ua)
          ? 'mac'
          : 'other';
}

const GUIDE: Record<Dev, [string, string]> = {
  ios: [
    'iPhone / iPad',
    'Cài đặt → Trợ năng → Nội dung được đọc → Giọng nói → Tiếng Thái → tải giọng Kanya (bản Nâng cao).',
  ],
  android: [
    'Android',
    'Cài đặt → Quản lý chung → Chuyển văn bản thành giọng nói → Google → biểu tượng ⚙️ → Cài đặt dữ liệu giọng nói → tải Tiếng Thái.',
  ],
  win: [
    'Windows',
    'Settings → Time & language → Speech → Add voices → chọn Thai (Thái Lan) → Add.',
  ],
  mac: [
    'Mac',
    'Cài đặt hệ thống → Trợ năng → Nội dung được đọc → Giọng hệ thống → Quản lý giọng nói → tick Tiếng Thái (Kanya).',
  ],
  other: [
    'Máy của bạn',
    'Vào phần cài đặt giọng đọc (Text-to-Speech) của máy và tải giọng Tiếng Thái.',
  ],
};

const hasTh = (): boolean => {
  try {
    return speechSynthesis.getVoices().some((v) => /^th/i.test(v.lang));
  } catch {
    return false;
  }
};

export function onboard(): void {
  S.onb = 1;
  S.motd = new Date().toDateString();
  save();
  let st = 0;
  const md = h('div', { class: 'modal onbm' });
  const card = h('div', { class: 'gbox onb', 'data-testid': 'onboard' });
  md.append(card);
  document.body.append(md);
  const dev = deviceOf(navigator.userAgent, navigator.maxTouchPoints);
  const steps: (() => (HTMLElement | null)[])[] = [
    () => [
      mascot('logo', 'obig'),
      h('h2', {}, 'Chào mừng bạn! 🎉'),
      h(
        'p',
        { class: 'olead' },
        'Ôn tiếng Thái là app ôn bài theo giáo trình của ',
        h('b', {}, 'Tiếng Thái Thạc sĩ Plern – Pin'),
        '.',
      ),
      h(
        'div',
        { class: 'ogrid' },
        [
          ['📗', 'Chuyên sâu 1', 'Khóa A1 · 12 bài'],
          ['📘', 'Chuyên sâu 2', 'Khóa A2 · ngữ pháp'],
          ['🎧', 'Luyện nghe', '32 bài nghe của cô'],
          ['🌏', 'Thế giới tiếng Thái', 'Học qua sở thích'],
        ].map(([e, t, s]) =>
          h('div', { class: 'oitem' }, h('span', {}, e), h('b', {}, t), h('small', {}, s)),
        ),
      ),
    ],
    () => [
      h('div', { class: 'obigemo' }, '🧭'),
      h('h2', {}, 'Bắt đầu từ đâu?'),
      h(
        'ol',
        { class: 'osteps' },
        h('li', {}, h('b', {}, 'Chọn khóa học'), ', rồi chọn một bài.'),
        h(
          'li',
          {},
          'Ở tab ',
          h('b', {}, '🃏 Từ vựng'),
          ', chọn trò theo kỹ năng: Nghe, Nói, Đọc, Viết.',
        ),
        h('li', {}, 'Sang tab ', h('b', {}, '🧱 Dịch câu'), ' để luyện câu của bài.'),
        h('li', {}, 'Vào tab ', h('b', {}, '🎲 Tổng hợp'), ' để ôn lại cả bài.'),
      ),
      h(
        'p',
        { class: 'otip' },
        '💡 Đang chơi muốn đổi trò: bấm ',
        h('b', {}, '🔀'),
        '. Thấy đồng hồ nhanh quá: vào ',
        h('b', {}, '⚙️ Cài đặt → Tốc độ trò chơi'),
        '.',
      ),
    ],
    () => {
      const ok = hasTh();
      const g = GUIDE[dev];
      return [
        h('div', { class: 'obigemo' }, '🔊'),
        h('h2', {}, 'Bật giọng đọc tiếng Thái'),
        ok
          ? h('p', { class: 'ook' }, '✅ Máy của bạn đã có giọng Thái. Bấm nghe thử nhé!')
          : h(
              'div',
              { class: 'owarn' },
              h(
                'p',
                {},
                'Máy này ',
                h('b', {}, 'chưa có giọng tiếng Thái'),
                ', nên các trò nghe sẽ không có tiếng. Cài một lần là xong:',
              ),
              h('p', { class: 'oguide' }, h('b', {}, g[0] + ': '), g[1]),
              h('small', {}, 'Cài xong, mở lại app là nghe được.'),
            ),
        h(
          'button',
          { class: 'btn grey', type: 'button', onclick: () => say('สวัสดีค่ะ ยินดีต้อนรับ') },
          '🔊 Nghe thử: ',
          h('span', { lang: 'th' }, 'สวัสดีค่ะ'),
        ),
      ];
    },
  ];
  function draw() {
    card.innerHTML = '';
    card.append(
      ...steps[st]!().filter((x): x is HTMLElement => !!x),
      h(
        'div',
        { class: 'odots' },
        steps.map((_, k) => h('i', { class: k === st ? 'on' : '' })),
      ),
      h(
        'div',
        { class: 'row' },
        st > 0
          ? h(
              'button',
              {
                class: 'btn grey',
                type: 'button',
                onclick: () => {
                  st--;
                  draw();
                },
              },
              '◀ Trước',
            )
          : h(
              'button',
              { class: 'btn grey', type: 'button', onclick: () => md.remove() },
              'Bỏ qua',
            ),
        st < steps.length - 1
          ? h(
              'button',
              {
                class: 'btn',
                type: 'button',
                onclick: () => {
                  st++;
                  draw();
                },
              },
              'Tiếp ▶',
            )
          : h(
              'button',
              {
                class: 'btn',
                type: 'button',
                onclick: () => {
                  md.remove();
                  confetti();
                },
              },
              'Bắt đầu học! 🚀',
            ),
      ),
    );
  }
  draw();
  try {
    speechSynthesis.addEventListener('voiceschanged', () => {
      if (st === 2 && card.isConnected) draw();
    });
  } catch {
    /* không có TTS */
  }
}
