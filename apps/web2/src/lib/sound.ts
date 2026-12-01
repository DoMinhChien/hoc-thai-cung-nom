/**
 * Âm thanh — port 1:1 bản học viên: tiếng đúng / sai là 2 clip mp3 `CLIP.ok/no` (base64 trong dữ
 * liệu gốc), giải mã bằng Web Audio; chưa giải mã xong / không có dữ liệu → chuỗi nốt dự phòng
 * (`play`) như gốc. Bật / tắt lưu ở localStorage `thai-sound` (khoá gốc).
 */
import { D } from '../data';
import { $ } from './dom';

type Clip = 'ok' | 'no';
let AC: AudioContext | null = null;
const CLIPBUF: Partial<Record<Clip, AudioBuffer>> = {};
let clipLoading = false;

interface WebkitWindow {
  webkitAudioContext?: typeof AudioContext;
}

function ac(): AudioContext | null {
  try {
    const Ctor = window.AudioContext ?? (window as unknown as WebkitWindow).webkitAudioContext;
    if (!Ctor) return null;
    AC = AC ?? new Ctor();
    if (AC.state !== 'running') void AC.resume();
  } catch {
    /* không có Web Audio */
  }
  return AC;
}

function loadClips(): void {
  const c = ac();
  const clips = D.CLIP;
  if (!c || clipLoading || !clips) return;
  clipLoading = true;
  (Object.keys(clips) as Clip[]).forEach((n) => {
    try {
      const b64 = clips[n].split(',')[1] ?? '';
      const bin = atob(b64);
      const u = new Uint8Array(bin.length);
      for (let k = 0; k < bin.length; k++) u[k] = bin.charCodeAt(k);
      const done = (buf: AudioBuffer) => {
        CLIPBUF[n] = buf;
      };
      const pr = c.decodeAudioData(u.buffer, done, () => {});
      if (pr && typeof pr.then === 'function') pr.then(done).catch(() => {});
    } catch {
      /* clip hỏng → dùng nốt dự phòng */
    }
  });
}

export let SOUND = true;
try {
  SOUND = localStorage.getItem('thai-sound') !== 'off';
} catch {
  /* mặc định bật */
}

function clip(n: Clip, vol?: number): boolean {
  if (!SOUND) return true;
  const c = ac();
  if (!c) return false;
  const buf = CLIPBUF[n];
  if (!buf) {
    loadClips();
    return false;
  }
  try {
    const s = c.createBufferSource();
    s.buffer = buf;
    const g = c.createGain();
    g.gain.value = vol || 1;
    s.connect(g).connect(c.destination);
    s.start(c.currentTime + 0.01);
    return true;
  } catch {
    return false;
  }
}

/** iOS: mở khoá âm thanh ở lần chạm đầu (gốc gắn pointerdown / touchend / keydown). */
export function unlock(): void {
  const c = ac();
  if (!c) return;
  loadClips();
  try {
    const b = c.createBuffer(1, 1, 22050);
    const s = c.createBufferSource();
    s.buffer = b;
    s.connect(c.destination);
    s.start(0);
  } catch {
    /* bỏ qua */
  }
}

type Note = [
  freq: number,
  dt: number,
  dur: number,
  type?: OscillatorType,
  vol?: number,
  slide?: number,
];

function note(f: number, t0: number, d: number, type: OscillatorType, vol: number, slide?: number) {
  const c = AC!;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + d);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + d + 0.03);
}

export function play(seq: Note[]): void {
  if (!SOUND) return;
  const c = ac();
  if (!c) return;
  try {
    const t = c.currentTime + 0.02;
    for (const [f, dt, d, type, vol, slide] of seq)
      note(f, t + dt, d, type || 'triangle', vol || 0.3, slide);
  } catch {
    /* bỏ qua */
  }
}

export function applause(dur: number, vol?: number): void {
  if (!SOUND) return;
  const c = ac();
  if (!c) return;
  try {
    const t0 = c.currentTime + 0.05;
    const n = Math.floor(dur * 38);
    const len = Math.floor(c.sampleRate * 0.05);
    for (let i = 0; i < n; i++) {
      const b = c.createBuffer(1, len, c.sampleRate);
      const d = b.getChannelData(0);
      for (let k = 0; k < len; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / len, 6);
      const s = c.createBufferSource();
      s.buffer = b;
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 900 + Math.random() * 1800;
      f.Q.value = 0.8;
      const g = c.createGain();
      const tt = t0 + Math.random() * dur;
      const fade = 1 - Math.max(0, tt - t0 - dur * 0.6) / (dur * 0.4);
      g.gain.value = (vol || 0.5) * (0.4 + Math.random() * 0.6) * Math.max(0.1, fade);
      s.connect(f).connect(g).connect(c.destination);
      s.start(tt);
    }
  } catch {
    /* bỏ qua */
  }
}

/** Hook hiệu ứng `burst` khi đang trong trò (máy trò chơi M14.2 gắn). */
let burstHook: ((ok: boolean) => void) | null = null;
export const setBurstHook = (f: typeof burstHook): void => {
  burstHook = f;
};

export const sfx = {
  ok: (): void => {
    if (!clip('ok', 1))
      play([
        [1568, 0, 0.5, 'sine', 0.5],
        [2093, 0.16, 0.7, 'sine', 0.55],
        [2637, 0.34, 0.4, 'sine', 0.2],
      ]);
    burstHook?.(true);
  },
  no: (): void => {
    try {
      navigator.vibrate?.([90, 60, 90]);
    } catch {
      /* không rung được */
    }
    if (!clip('no', 1))
      play([
        [392, 0, 0.22, 'square', 0.14, 370],
        [294, 0.22, 0.45, 'square', 0.14, 220],
        [147, 0.22, 0.45, 'sawtooth', 0.08, 110],
      ]);
    burstHook?.(false);
  },
  pop: (): void => play([[1300, 0, 0.08, 'square', 0.14, 500]]),
  win: (): void =>
    play([
      [523, 0, 0.16],
      [659, 0.14, 0.16],
      [784, 0.28, 0.16],
      [1046, 0.42, 0.5],
      [1318, 0.42, 0.5, 'sine', 0.12],
    ]),
  tick: (): void => play([[1600, 0, 0.05, 'square', 0.08]]),
};

export function sndUI(): void {
  const b = $('#snd');
  if (!b) return;
  b.textContent = SOUND ? '🔊' : '🔇';
  b.setAttribute('aria-label', SOUND ? 'Tắt âm thanh' : 'Bật âm thanh');
}

export function toggleSound(): void {
  SOUND = !SOUND;
  try {
    localStorage.setItem('thai-sound', SOUND ? 'on' : 'off');
  } catch {
    /* bỏ qua */
  }
  sndUI();
  if (SOUND) sfx.ok();
}

export function initSound(): void {
  addEventListener('pointerdown', unlock, { passive: true });
  addEventListener('touchend', unlock, { passive: true });
  addEventListener('keydown', unlock);
  const b = $('#snd');
  if (b) b.onclick = toggleSound;
  sndUI();
}
