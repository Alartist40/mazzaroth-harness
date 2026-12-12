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
  | 'binaural_focus'
  | 'space_serene';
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
      : mode === 'space_serene'
      ? 310
      : 480;
  filter.Q.value = mode === 'wind' ? 2.4 : mode === 'stream' ? 1.4 : 0.9;

  const master = ctx.createGain();
  master.gain.value = mode === 'temple_chime' || mode === 'binaural_focus' || mode === 'space_serene' ? ambientVolume * 0.45 : ambientVolume;
  ambientGainNode = master;

  src.connect(filter);
  filter.connect(master);
  master.connect(ctx.destination);
  src.start();

  // Optional binaural / pure 40Hz focus carrier or Serene Space celestial pad
  let oscL: OscillatorNode | null = null;
  let oscR: OscillatorNode | null = null;
  let oscPad: OscillatorNode | null = null;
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
  } else if (mode === 'space_serene') {
    oscL = ctx.createOscillator();
    oscR = ctx.createOscillator();
    oscPad = ctx.createOscillator();
    oscL.type = 'sine';
    oscR.type = 'sine';
    oscPad.type = 'triangle';
    oscL.frequency.value = 110;   // A2 root
    oscR.frequency.value = 164.8; // E3 fifth
    oscPad.frequency.value = 220.4; // gently detuned A3 shimmer
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 420;
    const oscGain = ctx.createGain();
    oscGain.gain.value = 0.018;
    oscL.connect(padFilter);
    oscR.connect(padFilter);
    oscPad.connect(padFilter);
    padFilter.connect(oscGain);
    oscGain.connect(ctx.destination);
    oscL.start();
    oscR.start();
    oscPad.start();
  }

  let lfoTimer: number | null = null;
  const softBell = (freq: number, dur: number, vol: number) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    const t = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.05);
  };
  const noiseCrackle = () => {
    const len = Math.floor(ctx.sampleRate * 0.014);
    const b = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = b.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = ctx.createBufferSource();
    s.buffer = b;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800 + Math.random() * 1600;
    const g = ctx.createGain();
    g.gain.value = ambientVolume * (0.35 + Math.random() * 0.45);
    s.connect(hp);
    hp.connect(g);
    g.connect(ctx.destination);
    s.start();
  };

  if (
    mode === 'campfire' ||
    mode === 'wind' ||
    mode === 'ocean' ||
    mode === 'forest' ||
    mode === 'stream' ||
    mode === 'night_crickets' ||
    mode === 'temple_chime'
  ) {
    lfoTimer = window.setInterval(() => {
      if (mode === 'wind') {
        filter.frequency.setTargetAtTime(240 + Math.random() * 420, ctx.currentTime, 0.9);
      } else if (mode === 'ocean') {
        filter.frequency.setTargetAtTime(110 + Math.random() * 280, ctx.currentTime, 1.9);
      } else if (mode === 'stream') {
        filter.frequency.setTargetAtTime(680 + Math.random() * 520, ctx.currentTime, 0.4);
      } else if (mode === 'forest') {
        // Gentle wind-through-leaves rustle (zero metallic tone blips)
        filter.frequency.setTargetAtTime(420 + Math.random() * 480, ctx.currentTime, 0.7);
      } else if (mode === 'campfire' && Math.random() > 0.35) {
        // Real soft wood crackle noise bursts instead of sine/triangle dots
        noiseCrackle();
      } else if (mode === 'night_crickets' && Math.random() > 0.45) {
        softBell(4100 + Math.random() * 160, 0.045, 0.005);
      } else if (mode === 'temple_chime' && Math.random() > 0.4) {
        softBell(288, 3.0, 0.016);
        setTimeout(() => softBell(432, 2.4, 0.009), 90);
      }
    }, mode === 'wind' ? 1400 : mode === 'ocean' ? 2400 : mode === 'stream' ? 500 : mode === 'forest' ? 1100 : mode === 'night_crickets' ? 1200 : mode === 'temple_chime' ? 5600 : 220);
  }

  ambientStopper = () => {
    try { src.stop(); src.disconnect(); } catch {}
    try { oscL?.stop(); oscL?.disconnect(); } catch {}
    try { oscR?.stop(); oscR?.disconnect(); } catch {}
    try { oscPad?.stop(); oscPad?.disconnect(); } catch {}
    if (lfoTimer !== null) clearInterval(lfoTimer);
  };
}
