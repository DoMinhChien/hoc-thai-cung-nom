/**
 * Helper DOM port 1:1 từ bản học viên (`h`, `$`, `shuffle`, `pick`, `clamp`, `toast`, `graphemes`).
 * Giữ hyperscript `h()` như gốc để mọi màn / trò port sang có DOM + class y hệt (ADR-14).
 */

export type Child = Node | string | number | null | undefined | false | Child[];
/** Thuộc tính: `class`, `style` (cssText), `on*` (listener), còn lại setAttribute (`true` → ""). */
export type Attrs = Record<string, unknown> | null | undefined;

export const $ = <E extends Element = HTMLElement>(s: string, r: ParentNode = document): E | null =>
  r.querySelector<E>(s);

/** Như `$` nhưng ném lỗi khi thiếu (phần tử khung trong index.html luôn có). */
export function must<E extends Element = HTMLElement>(s: string): E {
  const e = $<E>(s);
  if (!e) throw new Error(`Thiếu phần tử ${s}`);
  return e;
}

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs?: Attrs,
  ...kids: Child[]
): HTMLElementTagNameMap[K];
export function h(tag: string, attrs?: Attrs, ...kids: Child[]): HTMLElement;
export function h(tag: string, attrs?: Attrs, ...kids: Child[]): HTMLElement {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = String(v);
    else if (k === 'style') e.style.cssText = String(v);
    else if (k.startsWith('on') && typeof v === 'function')
      e.addEventListener(k.slice(2), v as EventListener);
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of (kids as unknown[]).flat(Infinity) as Child[]) {
    if (c == null || c === false) continue;
    e.append(typeof c === 'object' && 'nodeType' in c ? c : document.createTextNode(String(c)));
  }
  return e;
}

export const shuffle = <T>(a: readonly T[]): T[] => {
  const r = a.slice();
  for (let i = r.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [r[i], r[j]] = [r[j]!, r[i]!];
  }
  return r;
};

export const pick = <T>(a: readonly T[]): T => a[(Math.random() * a.length) | 0]!;

export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

let toastT: ReturnType<typeof setTimeout> | undefined;
export function toast(t: string): void {
  const e = $('#toast');
  if (!e) return;
  e.textContent = t;
  e.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => e.classList.remove('on'), 2200);
}

export const graphemes = (s: string): string[] => {
  try {
    return [...new Intl.Segmenter('th', { granularity: 'grapheme' }).segment(s)].map(
      (x) => x.segment,
    );
  } catch {
    return Array.from(s);
  }
};

/** Đóng mọi `.modal` đang mở (gốc: `$(".modal")?.remove()` trong closeGame). */
export function closeModal(): void {
  $('.modal')?.remove();
}

/** Mở modal kiểu gốc: bấm nền ngoài hộp thì đóng. */
export function modal(...kids: Child[]): HTMLDivElement {
  const md = h('div', {
    class: 'modal',
    onclick: (e: Event) => {
      if (e.target === md) md.remove();
    },
  });
  md.append(...((kids as unknown[]).flat(Infinity) as (Node | string)[]).filter(Boolean));
  document.body.append(md);
  return md;
}
