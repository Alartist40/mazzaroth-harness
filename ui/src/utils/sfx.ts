// 100% Offline Web Audio API Tactile Sound Engine (zero external audio files)

let audioCtx: AudioContext | null = null;
let sfxEnabled = (() => {
  try {
    return localStorage.getItem('mazzaroth_sfx') !== 'off';
  } catch {
    return true;
  }
})();

function getCtx(): AudioContext | null {
  if (!sfxEnabled || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSfxEnabled(): boolean {
  return sfxEnabled;
}

export function setSfxEnabled(on: boolean): void {
  sfxEnabled = on;
  try {
    localStorage.setItem('mazzaroth_sfx', on ? 'on' : 'off');
  } catch {}
}

function tone(freq: number, duration: number, type: OscillatorType = 'sine', gainVal = 0.045, delay = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/** Crisp tactile tap for buttons, tabs, and dropdowns */
export function playClick(): void {
  tone(620, 0.045, 'triangle', 0.032);
}

/** Subtle pop for toggles, highlights, and theme switches */
export function playToggle(): void {
  tone(520, 0.05, 'sine', 0.035);
  tone(780, 0.055, 'sine', 0.025, 0.025);
}

/** Warm ascending chime when launching an app */
export function playOpen(): void {
  tone(440, 0.09, 'sine', 0.038, 0);
  tone(659.25, 0.12, 'sine', 0.035, 0.05);
}

/** Gentle descending tone when returning to launcher */
export function playBack(): void {
  tone(587.33, 0.07, 'sine', 0.03, 0);
  tone(392.0, 0.1, 'sine', 0.028, 0.045);
}

/** Bright harmonic triad for completing tasks, quizzes, devotionals, or exports */
export function playSuccess(): void {
  tone(523.25, 0.1, 'sine', 0.04, 0);
  tone(659.25, 0.1, 'sine', 0.038, 0.06);
  tone(783.99, 0.16, 'sine', 0.042, 0.12);
}
