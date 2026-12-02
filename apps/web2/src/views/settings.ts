/**
 * ⚙️ Cài đặt — port `settingsPanel` của bản học viên (mục tiêu tuần, hướng dẫn, bàn phím, tốc độ
 * trò chơi, giao diện, giọng đọc) + mục **💾 Dữ liệu học** của V2 (xuất / nhập JSON thay đồng bộ
 * claude.ai, spec V2 §1, §4).
 */
import { h, toast } from '../lib/dom';
import { confetti } from '../lib/fx';
import { voicePanel } from '../lib/speech';
import {
  KEY,
  S,
  exportJson,
  parseImport,
  replaceAll,
  save,
  summarize,
  type Store,
} from '../lib/store';
import { applySeason } from '../lib/theme';

/** Gắn từ router (tránh vòng import): vẽ lại màn hiện tại, mở hướng dẫn, mở luyện bàn phím. */
export const settingsHooks = {
  route: (): void => {},
  onboard: null as null | (() => void),
  keyboard: null as null | (() => void),
};

function chipGroup<T extends string | number>(
  items: [T, string][],
  cur: T,
  set: (v: T) => void,
): HTMLDivElement {
  return h(
    'div',
    { class: 'filters' },
    items.map(([k, l]) =>
      h(
        'button',
        {
          type: 'button',
          class: 'fchip',
          'aria-pressed': String(cur === k),
          onclick: (e: Event) => {
            set(k);
            save();
            const me = e.currentTarget as HTMLElement;
            me.parentNode
              ?.querySelectorAll('.fchip')
              .forEach((x) => x.setAttribute('aria-pressed', String(x === me)));
          },
        },
        l,
      ),
    ),
  );
}

export function settingsPanel(): void {
  const md = h('div', {
    class: 'modal',
    onclick: (e: Event) => {
      if (e.target === md) md.remove();
    },
  });
  const soon = (what: string) => toast(what + ' sẽ có ở đợt kế tiếp của V2');
  md.append(
    h(
      'div',
      { class: 'gbox', style: 'max-width:460px', 'data-testid': 'settings-panel' },
      h('h3', { style: 'margin:0 0 8px' }, '⚙️ Cài đặt'),
      h('p', { style: 'font-weight:700;margin:6px 0' }, '🎯 Mục tiêu từ mới mỗi tuần'),
      chipGroup<number>(
        [20, 30, 50, 80, 100].map((g) => [g, g + ' từ']),
        S.goal || 50,
        (g) => (S.goal = g),
      ),
      h(
        'button',
        {
          class: 'btn grey',
          type: 'button',
          style: 'width:100%;margin:8px 0 0',
          onclick: () => {
            md.remove();
            if (settingsHooks.onboard) settingsHooks.onboard();
            else soon('Hướng dẫn cho người mới');
          },
        },
        '📖 Xem lại hướng dẫn cho người mới',
      ),
      h(
        'button',
        {
          class: 'btn grey',
          type: 'button',
          style: 'width:100%;margin:8px 0 0',
          onclick: () => {
            md.remove();
            if (settingsHooks.keyboard) settingsHooks.keyboard();
            else soon('Luyện bàn phím');
          },
        },
        '⌨️ Luyện bàn phím tiếng Thái',
      ),
      h('p', { style: 'font-weight:700;margin:14px 0 6px' }, '⏱️ Tốc độ trò chơi'),
      chipGroup<NonNullable<Store['pace']>>(
        [
          ['fast', '🐇 Nhanh'],
          ['mid', '🐢 Vừa'],
          ['slow', '🦥 Thong thả'],
        ],
        S.pace || 'mid',
        (k) => (S.pace = k),
      ),
      h(
        'small',
        { class: 'count', style: 'display:block;text-align:left' },
        'Vừa: gấp đôi thời gian so với trước. Thong thả: gấp ba.',
      ),
      h('p', { style: 'font-weight:700;margin:14px 0 6px' }, '🌗 Giao diện'),
      chipGroup<NonNullable<Store['ui']>>(
        [
          ['light', '☀️ Sáng, rực rỡ'],
          ['dark', '🌙 Tối'],
          ['auto', '📱 Theo máy'],
        ],
        S.ui || 'light',
        (k) => {
          S.ui = k;
          applySeason();
        },
      ),
      h('p', { style: 'font-weight:700;margin:14px 0 6px' }, '🎙️ Giọng đọc tiếng Thái'),
      h(
        'button',
        {
          class: 'btn grey',
          type: 'button',
          onclick: () => {
            md.remove();
            voicePanel();
          },
        },
        'Chọn giọng, tốc độ, độ cao',
      ),
      dataSection(md),
      h(
        'div',
        { class: 'row' },
        h(
          'button',
          {
            class: 'btn',
            type: 'button',
            onclick: () => {
              md.remove();
              settingsHooks.route();
            },
          },
          'Xong',
        ),
      ),
    ),
  );
  document.body.append(md);
}

/** V2: xuất / nhập tiến độ (thay đồng bộ claude.ai). */
function dataSection(md: HTMLElement): HTMLElement {
  const file = h('input', {
    type: 'file',
    accept: 'application/json,.json,.txt',
    hidden: true,
    'data-testid': 'import-file',
  });
  file.onchange = async () => {
    const f = file.files?.[0];
    file.value = '';
    if (f) importText(await f.text(), md);
  };
  const doExport = () => {
    const blob = new Blob([exportJson()], { type: 'application/json' });
    const a = h('a', {
      href: URL.createObjectURL(blob),
      download: 'on-tieng-thai-' + new Date().toISOString().slice(0, 10) + '.json',
    });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  return h(
    'div',
    { 'data-testid': 'data-section' },
    h('p', { style: 'font-weight:700;margin:14px 0 6px' }, '💾 Dữ liệu học'),
    h(
      'small',
      { class: 'count', style: 'display:block;text-align:left;margin:0 0 6px' },
      'Tiến độ lưu trên máy này. Đổi máy: Xuất ra tệp rồi Nhập ở máy kia. Từ bản cũ trên claude.ai: nhập tệp / đoạn dữ liệu khoá ' +
        KEY +
        '.',
    ),
    h(
      'div',
      { class: 'row', style: 'flex-wrap:wrap' },
      h('button', { class: 'btn grey', type: 'button', onclick: doExport }, '⬇️ Xuất tệp'),
      h(
        'button',
        { class: 'btn grey', type: 'button', onclick: () => file.click() },
        '⬆️ Nhập tệp',
      ),
      h(
        'button',
        {
          class: 'btn grey',
          type: 'button',
          'data-testid': 'import-paste',
          onclick: () => pastePanel(md),
        },
        '📋 Dán dữ liệu',
      ),
    ),
    file,
  );
}

function pastePanel(parent: HTMLElement): void {
  const ta = h('textarea', {
    class: 'fchip',
    rows: '6',
    style: 'width:100%;border-radius:12px;white-space:pre-wrap;text-align:left',
    'aria-label': 'Dữ liệu bản cũ',
    'data-testid': 'import-text',
    placeholder: '{"w":{…},"s":{…},…}',
  });
  const md = h('div', {
    class: 'modal',
    onclick: (e: Event) => {
      if (e.target === md) md.remove();
    },
  });
  md.append(
    h(
      'div',
      { class: 'gbox', style: 'max-width:460px' },
      h('h3', { style: 'margin:0 0 6px' }, '📋 Nhập dữ liệu từ bản cũ'),
      h(
        'p',
        { class: 'note', style: 'text-align:left' },
        'Dán nội dung JSON của tiến độ (giá trị khoá ' + KEY + ') rồi bấm Nhập.',
      ),
      ta,
      h(
        'div',
        { class: 'row' },
        h(
          'button',
          {
            class: 'btn',
            type: 'button',
            'data-testid': 'import-go',
            onclick: () => {
              if (importText(ta.value, parent)) md.remove();
            },
          },
          'Nhập',
        ),
        h('button', { class: 'btn grey', type: 'button', onclick: () => md.remove() }, 'Huỷ'),
      ),
    ),
  );
  document.body.append(md);
}

/** Đọc + xác nhận + thay dữ liệu. Trả về true nếu đã nhập. */
export function importText(text: string, settingsModal?: HTMLElement): boolean {
  let x: Store;
  try {
    x = parseImport(text);
  } catch {
    toast('Dữ liệu không đúng — cần JSON tiến độ của app Ôn tiếng Thái');
    return false;
  }
  const n = summarize(x);
  const when = n.at ? new Date(n.at).toLocaleString('vi-VN') : 'không rõ';
  if (
    !confirm(
      `Nhập ${n.words} từ, ${n.sents} câu (lưu lúc ${when})?\nTiến độ hiện có trên máy này sẽ bị thay thế.`,
    )
  )
    return false;
  replaceAll(x);
  settingsModal?.remove();
  applySeason();
  settingsHooks.route();
  toast(`Đã nhập ${n.words} từ, ${n.sents} câu 🎉`);
  confetti();
  return true;
}
