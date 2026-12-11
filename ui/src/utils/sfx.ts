// 100% Offline Web Audio API Tactile Sound Engine with 4 Sound Profiles

export type SoundProfile = 'crystal' | 'mechanical' | 'wood' | 'muted';

let audioCtx: AudioContext | null = null;
let currentProfile: SoundProfile = (() => {
  try {
    const saved = localStorage.getItem('mazzaroth_sfx_profile') as SoundProfile | null;
    if (saved && ['crystal', 'mechanical', 'wood', 'muted'].includes(saved)) return saved;
    if (localStorage.getItem('mazzaroth_sfx') === 'off') return 'muted';
    return 'crystal';
  } catch {
    return 'crystal';
  }
})();

function getCtx(): AudioContext | null {
  if (currentProfile === 'muted' || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function getSoundProfile(): SoundProfile {
  return currentProfile;
}

export function setSoundProfile(profile: SoundProfile): void {
  currentProfile = profile;
  try {
    localStorage.setItem('mazzaroth_sfx_profile', profile);
    localStorage.setItem('mazzaroth_sfx', profile === 'muted' ? 'off' : 'on');
  } catch {}
}

export function isSfxEnabled(): boolean {
  return currentProfile !== 'muted';
}

export function setSfxEnabled(on: boolean): void {
  setSoundProfile(on ? 'crystal' : 'muted');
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
  gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/** Crisp tactile tap for buttons, tabs, and dropdowns */
export function playClick(): void {
  if (currentProfile === 'mechanical') {
    tone(190, 0.024, 'square', 0.032);
    tone(1100, 0.015, 'triangle', 0.018, 0.005);
  } else if (currentProfile === 'wood') {
    tone(320, 0.045, 'sine', 0.055);
  } else {
    tone(620, 0.045, 'triangle', 0.032);
  }
}

/** Subtle pop for toggles, highlights, and theme switches */
export function playToggle(): void {
  if (currentProfile === 'mechanical') {
    tone(260, 0.028, 'square', 0.03);
    tone(440, 0.03, 'triangle', 0.024, 0.018);
  } else if (currentProfile === 'wood') {
    tone(392, 0.05, 'sine', 0.05);
    tone(523, 0.055, 'sine', 0.04, 0.025);
  } else {
    tone(520, 0.05, 'sine', 0.035);
    tone(780, 0.055, 'sine', 0.025, 0.025);
  }
}

/** Warm ascending chime when launching an app */
export function playOpen(): void {
  if (currentProfile === 'mechanical') {
    tone(300, 0.035, 'triangle', 0.035, 0);
    tone(520, 0.055, 'triangle', 0.035, 0.035);
  } else if (currentProfile === 'wood') {
    tone(330, 0.08, 'sine', 0.05, 0);
    tone(494, 0.1, 'sine', 0.045, 0.05);
  } else {
    tone(440, 0.09, 'sine', 0.038, 0);
    tone(659.25, 0.12, 'sine', 0.035, 0.05);
  }
}

/** Gentle descending tone when returning to launcher */
export function playBack(): void {
  if (currentProfile === 'mechanical') {
    tone(480, 0.035, 'triangle', 0.03, 0);
    tone(260, 0.045, 'triangle', 0.028, 0.03);
  } else if (currentProfile === 'wood') {
    tone(440, 0.06, 'sine', 0.045, 0);
    tone(294, 0.09, 'sine', 0.04, 0.04);
  } else {
    tone(587.33, 0.07, 'sine', 0.03, 0);
    tone(392.0, 0.1, 'sine', 0.028, 0.045);
  }
}

/** Bright harmonic triad for completing tasks, quizzes, devotionals, or exports */
export function playSuccess(): void {
  if (currentProfile === 'wood') {
    tone(392, 0.09, 'sine', 0.05, 0);
    tone(494, 0.09, 'sine', 0.045, 0.055);
    tone(587, 0.14, 'sine', 0.05, 0.11);
  } else {
    tone(523.25, 0.1, 'sine', 0.04, 0);
    tone(659.25, 0.1, 'sine', 0.038, 0.06);
    tone(783.99, 0.16, 'sine', 0.042, 0.12);
  }
}

/** Rising crystalline ping for star-hopping laser steps */
export function playStarHop(step = 0): void {
  const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  tone(scale[step % scale.length], 0.11, 'sine', 0.036);
}

// ── Procedural Offline Ambient Soundscapes (zero audio asset bloat) ──
export type AmbientMode =
  | 'off'
  | 'campfire'
  | 'rain'
  | 'wind'
  | 'ocean'
  | 'forest'
  | 'stream'
  | 'night_crickets'
  | 'library_hum'
  | 'temple_chime'
  | 'binaural_focus';
let ambientMode: AmbientMode = 'off';
let ambientGainNode: GainNode | null = null;
let ambientVolume = 0.045;
let ambientStopper: (() => void) | null = null;

export function getAmbientMode(): AmbientMode {
  return ambientMode;
}

export function getAmbientGain(): number {
  return ambientVolume;
}

export function setAmbientGain(v: number): void {
  ambientVolume = Math.max(0, Math.min(0.25, v));
  if (ambientGainNode) ambientGainNode.gain.value = ambientVolume;
}

export function setAmbientMode(mode: AmbientMode): void {
  if (ambientStopper) {
    ambientStopper();
    ambientStopper = null;
  }
  ambientMode = mode;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('mazzaroth:ambient-change', { detail: mode }));
  }
  if (mode === 'off' || typeof window === 'undefined') return;
  const Ctx = window.AudioContext || (window as any).webkitAudioContext;
  if (!Ctx) return;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  const ctx = audioCtx;

  const bufferSize = ctx.sampleRate * 2;
  const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = noiseBuf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.04 * white) / 1.04;
    data[i] = mode === 'rain' ? white * 0.25 : last * 1.4;
  }

  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = mode === 'rain' || mode === 'stream' || mode === 'night_crickets' ? 'bandpass' : 'lowpass';
  filter.frequency.value =
    mode === 'campfire'
      ? 320
      : mode === 'rain'
      ? 1400
      : mode === 'ocean'
      ? 240
      : mode === 'stream'
      ? 980
      : mode === 'forest'
      ? 620
      : mode === 'night_crickets'
      ? 420
      : mode === 'library_hum'
      ? 160
      : mode === 'temple_chime'
      ? 280
      : mode === 'binaural_focus'
      ? 220
      : 480;
  filter.Q.value = mode === 'wind' ? 2.4 : mode === 'stream' ? 1.4 : 0.9;

  const master = ctx.createGain();
  master.gain.value = mode === 'temple_chime' || mode === 'binaural_focus' ? ambientVolume * 0.45 : ambientVolume;
  ambientGainNode = master;

  src.connect(filter);
  filter.connect(master);
  master.connect(ctx.destination);
  src.start();

  // Optional binaural / pure 40Hz focus carrier
  let oscL: OscillatorNode | null = null;
  let oscR: OscillatorNode | null = null;
  if (mode === 'binaural_focus') {
    oscL = ctx.createOscillator();
    oscR = ctx.createOscillator();
    const oscGain = ctx.createGain();
    oscL.frequency.value = 180;
    oscR.frequency.value = 220; // 40Hz beat
    oscGain.gain.value = 0.025;
    oscL.connect(oscGain);
    oscR.connect(oscGain);
    oscGain.connect(ctx.destination);
    oscL.start();
    oscR.start();
  }

  let lfoTimer: number | null = null;
  if (
    mode === 'campfire' ||
    mode === 'wind' ||
    mode === 'ocean' ||
    mode === 'forest' ||
    mode === 'night_crickets' ||
    mode === 'temple_chime'
  ) {
    lfoTimer = window.setInterval(() => {
      if (mode === 'wind') {
        filter.frequency.setTargetAtTime(280 + Math.random() * 380, ctx.currentTime, 0.9);
      } else if (mode === 'ocean') {
        filter.frequency.setTargetAtTime(140 + Math.random() * 260, ctx.currentTime, 1.8);
      } else if (mode === 'forest' && Math.random() > 0.55) {
        const base = 1800 + Math.random() * 900;
        tone(base, 0.045, 'sine', 0.012);
        tone(base * 1.18, 0.055, 'sine', 0.01, 0.07);
      } else if (mode === 'campfire' && Math.random() > 0.35) {
        tone(180 + Math.random() * 900, 0.025, 'triangle', 0.014);
      } else if (mode === 'night_crickets' && Math.random() > 0.25) {
        const f = 3850 + Math.random() * 250;
        tone(f, 0.028, 'sine', 0.009);
        tone(f, 0.028, 'sine', 0.009, 0.05);
        tone(f, 0.028, 'sine', 0.009, 0.1);
      } else if (mode === 'temple_chime' && Math.random() > 0.35) {
        tone(432, 1.4, 'sine', 0.025);
        tone(648, 1.1, 'sine', 0.012, 0.04);
      }
    }, mode === 'wind' ? 1400 : mode === 'ocean' ? 2400 : mode === 'forest' ? 1600 : mode === 'night_crickets' ? 950 : mode === 'temple_chime' ? 5200 : 280);
  }

  ambientStopper = () => {
    try { src.stop(); src.disconnect(); } catch {}
    try { oscL?.stop(); oscL?.disconnect(); } catch {}
    try { oscR?.stop(); oscR?.disconnect(); } catch {}
    if (lfoTimer !== null) clearInterval(lfoTimer);
  };
}
