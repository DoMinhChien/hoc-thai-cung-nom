/**
 * Giọng đọc — port nhánh Web Speech của bản học viên (`pickVoice`, `say`, `bsay`, `voicePanel`).
 * Gốc có thêm "Giọng Claude" (`claude.use("tts")`, chỉ chạy trong claude.ai) → V2 bỏ (spec V2 §4).
 */
import { h, toast } from './dom';
import { S, save } from './store';

/** Xếp hạng giọng Thái: 3 = chất lượng cao (⭐), 2 = giọng tên quen tốt, 1 = online, 0 = khác. */
export function voiceScore(name: string): number {
  return /premium|enhanced|natural|neural|nâng cao|cao cấp/i.test(name)
    ? 3
    : /premwadee|niwat|kanya|achara|narisa|google/i.test(name)
      ? 2
      : /online/i.test(name)
        ? 1
        : 0;
}

/** Giọng có ⭐ trong bảng chọn. */
export const goodVoice = (name: string): boolean =>
  /premium|enhanced|natural|neural|nâng cao|cao cấp/i.test(name);

const thaiVoices = (): SpeechSynthesisVoice[] => {
  try {
    return speechSynthesis.getVoices().filter((v) => /^th/i.test(v.lang));
  } catch {
    return [];
  }
};

/** Giọng tốt nhất máy có (ổn định: cùng điểm giữ thứ tự hệ thống). */
export function bestVoice<V extends { name: string }>(vs: readonly V[]): V | null {
  return vs.slice().sort((a, b) => voiceScore(b.name) - voiceScore(a.name))[0] ?? null;
}

let VOICE: SpeechSynthesisVoice | null = null;
let warned = false;

function pickVoice(): void {
  VOICE = bestVoice(thaiVoices());
}

export function initSpeech(): void {
  if ('speechSynthesis' in window) {
    pickVoice();
    speechSynthesis.onvoiceschanged = pickVoice;
  }
}

export function say(t: string | null | undefined): void {
  t = (t || '').trim();
  if (!t) return;
  bsay(t);
}

export function bsay(t: string): void {
  const V = S.voice ?? {};
  try {
    if (!('speechSynthesis' in window)) throw new Error('no tts');
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t);
    u.lang = 'th-TH';
    let v = VOICE;
    if (V.name) {
      const f = speechSynthesis.getVoices().find((x) => x.name === V.name);
      if (f) v = f;
    }
    if (v) u.voice = v;
    u.rate = V.rate || 0.95;
    u.pitch = V.pitch || 1.05;
    speechSynthesis.speak(u);
    if (!v && !warned) {
      warned = true;
      toast('Máy này chưa có giọng đọc tiếng Thái. Vào ⚙️ Cài đặt → Giọng đọc để xem cách cài');
    }
  } catch {
    if (!warned) {
      warned = true;
      toast('Trình duyệt này không đọc được tiếng Thái');
    }
  }
}

export function voicePanel(): void {
  const V = (S.voice = S.voice ?? {});
  const md = h('div', {
    class: 'modal',
    onclick: (e: Event) => {
      if (e.target === md) md.remove();
    },
  });
  const vs = thaiVoices();
  const sel = h('select', { class: 'fchip', style: 'width:100%;padding:10px' });
  sel.append(h('option', { value: '' }, 'Tự động (giọng tốt nhất máy có)'));
  vs.forEach((v) =>
    sel.append(
      h(
        'option',
        { value: 'b:' + v.name, selected: V.engine !== 'claude' && V.name === v.name },
        v.name + (goodVoice(v.name) ? ' ⭐' : ''),
      ),
    ),
  );
  const rate = h('input', {
    type: 'range',
    min: '0.6',
    max: '1.3',
    step: '0.05',
    value: String(V.rate || 0.95),
    'aria-label': 'Tốc độ',
  });
  const pitch = h('input', {
    type: 'range',
    min: '0.8',
    max: '1.4',
    step: '0.05',
    value: String(V.pitch || 1.05),
    'aria-label': 'Độ cao giọng',
  });
  const apply = () => {
    const x = sel.value;
    V.engine = 'browser';
    V.name = x.startsWith('b:') ? x.slice(2) : '';
    V.rate = +rate.value;
    V.pitch = +pitch.value;
    save();
  };
  [sel, rate, pitch].forEach((x) => (x.onchange = apply));
  const lab = (t: string) =>
    h('label', { class: 'count', style: 'display:block;text-align:left;margin:10px 0 2px' }, t);
  md.append(
    h(
      'div',
      { class: 'gbox', style: 'max-width:460px', 'data-testid': 'voice-panel' },
      h('h3', { style: 'margin:0 0 6px' }, '🎙️ Giọng đọc tiếng Thái'),
      lab('Chọn giọng'),
      sel,
      lab('Tốc độ đọc'),
      rate,
      lab('Độ cao giọng (cao hơn nghe tươi, có năng lượng hơn)'),
      pitch,
      h(
        'div',
        { class: 'row' },
        h(
          'button',
          {
            class: 'btn',
            type: 'button',
            onclick: () => {
              apply();
              say('สวัสดีค่ะ! วันนี้มาเรียนภาษาไทยกันนะคะ สู้ๆ!');
            },
          },
          '▶ Thử giọng',
        ),
        h('button', { class: 'btn grey', type: 'button', onclick: () => md.remove() }, 'Xong'),
      ),
      h(
        'p',
        { class: 'note', style: 'text-align:left' },
        vs.length ? 'Giọng có ⭐ là giọng chất lượng cao.' : 'Máy này chưa có giọng tiếng Thái.',
      ),
      h(
        'details',
        {},
        h('summary', { style: 'font-weight:700;cursor:pointer' }, 'Cách có giọng Thái hay hơn'),
        h(
          'p',
          { class: 'note', style: 'text-align:left' },
          'iPhone, iPad: Cài đặt → Trợ năng → Nội dung được đọc → Giọng nói → Thái → tải Kanya bản Nâng cao. Tải xong, mở lại web và chọn giọng có ⭐.',
        ),
        h(
          'p',
          { class: 'note', style: 'text-align:left' },
          'Laptop Windows: mở web bằng Microsoft Edge, chọn giọng “Premwadee Online (Natural)” hoặc “Niwat Online (Natural)”. Đây là giọng tự nhiên nhất.',
        ),
        h('p', { class: 'note', style: 'text-align:left' }, 'Chrome: chọn “Google ไทย”.'),
      ),
    ),
  );
  document.body.append(md);
}

/** Nút 🔊 nhỏ cạnh chữ Thái. */
export const spk = (t: string): HTMLButtonElement =>
  h(
    'button',
    {
      class: 'spk',
      type: 'button',
      'aria-label': 'Nghe đọc',
      onclick: (e: Event) => {
        e.stopPropagation();
        say(t);
      },
    },
    '🔊',
  );
