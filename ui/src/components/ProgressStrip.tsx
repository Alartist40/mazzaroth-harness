import React from 'react';

/** Subtle harmonic completion chime (respects SFX mute flag). */
export function playInstallCompleteChime(muted?: boolean) {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.045, now + idx * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.36);
    });
    window.setTimeout(() => { ctx.close().catch(() => {}); }, 700);
  } catch {
    // AudioContext blocked or unavailable
  }
}

export const StatusDot: React.FC<{
  tone: 'ready' | 'active' | 'uninstalled' | 'error';
  title?: string;
}> = ({ tone, title }) => {
  const cls =
    tone === 'ready'
      ? 'bg-[#3A8F62]'
      : tone === 'active'
      ? 'bg-[#F0CC66] animate-pulse'
      : tone === 'error'
      ? 'bg-rose-500'
      : 'bg-slate-400/60';
  return <span title={title} className={`inline-block w-1.5 h-1.5 rounded-full shrink-0 ${cls}`} />;
};

export const ProgressStrip: React.FC<{
  stage: string;
  pct: number;
  downloadedMb?: number;
  totalMb?: number;
  colorHex: string;
  onCancel?: () => void;
}> = ({ stage, pct, downloadedMb, totalMb, colorHex, onCancel }) => {
  const safePct = Math.max(4, Math.min(100, Math.round(pct)));
  const sizeLabel =
    downloadedMb && downloadedMb > 0
      ? totalMb && totalMb > 0
        ? `${downloadedMb.toFixed(1)} / ${totalMb.toFixed(1)} MB · `
        : `${downloadedMb.toFixed(1)} MB · `
      : '';
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between font-mono text-[0.6rem] opacity-85 gap-2">
        <span className="truncate uppercase tracking-wider">{stage}</span>
        <div className="flex items-center gap-1.5 shrink-0">
          <span>
            {sizeLabel}
            {Math.round(pct)}%
          </span>
          {onCancel && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCancel();
              }}
              className="px-1 border border-current/30 hover:border-rose-400 hover:text-rose-400 leading-tight"
              title="Cancel download"
            >
              ✕
            </button>
          )}
        </div>
      </div>
      <div className="h-1 bg-current/15 overflow-hidden">
        <div
          className="h-full transition-all duration-300"
          style={{ width: `${safePct}%`, backgroundColor: colorHex }}
        />
      </div>
    </div>
  );
};
