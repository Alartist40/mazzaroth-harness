import React, { useEffect, useState } from 'react';
import { ArchitecturalCrosshairs } from './ArchitecturalFrame';
import { loadProfileFromDb, saveProfileToDb } from '../utils/profileSync';
import { playClick, playSuccess } from '../utils/sfx';

const fmtBytes = (n: number) =>
  n >= 1024 * 1024 * 1024
    ? `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`
    : n >= 1024 * 1024
      ? `${(n / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.round(n / 1024)} KB`;

export const SystemHygieneBar: React.FC<{ isCream: boolean; onOpenWizard?: () => void }> = ({ isCream, onOpenWizard }) => {
  const [storage, setStorage] = useState<any>(null);
  const [packsInfo, setPacksInfo] = useState<any>(null);
  const [notice, setNotice] = useState('');
  const [perfMode, setPerfMode] = useState<'ultra' | 'balanced' | 'eco'>(() => {
    try { return (localStorage.getItem('mazzaroth_perf_mode') as any) || 'balanced'; } catch { return 'balanced'; }
  });
  const [profile, setProfile] = useState<'parent' | 'kid1' | 'kid2'>(() => {
    try { return (localStorage.getItem('mazzaroth_active_profile') as any) || 'parent'; } catch { return 'parent'; }
  });

  const refresh = () => {
    fetch('/api/storage').then((r) => (r.ok ? r.json() : null)).then((d) => d && setStorage(d)).catch(() => {});
    fetch('/api/mzpacks').then((r) => (r.ok ? r.json() : null)).then((d) => d && setPacksInfo(d)).catch(() => {});
  };

  useEffect(() => { refresh(); }, []);

  const setPerf = (m: 'ultra' | 'balanced' | 'eco') => {
    playClick();
    setPerfMode(m);
    try {
      localStorage.setItem('mazzaroth_perf_mode', m);
      document.documentElement.dataset.perfMode = m;
    } catch {}
  };

  const switchProfile = async (p: 'parent' | 'kid1' | 'kid2') => {
    playClick();
    // Persist current profile snapshot to SQLite before switching
    await saveProfileToDb(profile);
    setProfile(p);
    try { localStorage.setItem('mazzaroth_active_profile', p); } catch {}
    const loaded = await loadProfileFromDb(p);
    playSuccess();
    setNotice(loaded ? `✓ Loaded ${p.toUpperCase()} profile from SQLite.` : `✓ Switched to ${p.toUpperCase()} (saved in SQLite).`);
  };

  const cleanStorage = async () => {
    playClick();
    try {
      const res = await fetch('/api/storage/clean', { method: 'POST' });
      const d = await res.json();
      playSuccess();
      setNotice(`✓ Cleaned ${d.removed_files || 0} temp audio files (${fmtBytes(d.freed_bytes || 0)} freed) & ran SQLite PRAGMA optimize.`);
      refresh();
    } catch {
      setNotice('Unable to reach /api/storage/clean.');
    }
  };

  const downloadDoctorReport = async () => {
    try {
      const res = await fetch('/api/doctor/report');
      const d = await res.json();
      const blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' });
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = u;
      a.download = 'mazzaroth-diagnostic-redacted.json';
      a.click();
      URL.revokeObjectURL(u);
      playSuccess();
      setNotice('✓ Downloaded zero-telemetry redacted diagnostic bundle.');
    } catch {
      setNotice('Unable to generate diagnostic report.');
    }
  };

  const cardCls = 'relative border border-[var(--mz-border)] bg-[var(--mz-surface)] text-[var(--mz-ink)] p-4 space-y-3';
  const btnCls = isCream ? 'border-[#2B241C]/35 hover:bg-[#2B241C]/10' : 'border-[var(--mz-border)] hover:bg-white/10';

  return (
    <div className="space-y-4 mb-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Disk & Cache Hygiene + Diagnostics */}
        <div className={cardCls}>
          <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold uppercase text-[#F0CC66]">Disk, Cache Hygiene &amp; Diagnostics</span>
            <div className="flex gap-1.5 font-mono text-[10px]">
              <button onClick={cleanStorage} className="px-2.5 py-1 border border-[#4ECDC4] text-[#4ECDC4] font-bold">CLEAN &amp; OPTIMIZE</button>
              <button onClick={downloadDoctorReport} className={`px-2.5 py-1 border font-bold ${btnCls}`}>DOCTOR REPORT</button>
              {onOpenWizard && (
                <button onClick={onOpenWizard} className="px-2.5 py-1 border border-[#F0CC66] text-[#F0CC66] font-bold">SETUP WIZARD</button>
              )}
            </div>
          </div>
          {storage ? (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 font-mono text-[10px]">
              {[
                ['DB', storage.db_bytes],
                ['MAPS', storage.maps_bytes],
                ['MODELS', storage.models_bytes],
                ['TTS TMP', storage.tts_cache_bytes],
                ['PACKS', storage.packs_bytes],
                ['ASSETS', storage.resources_bytes],
              ].map(([lbl, b]) => (
                <div key={String(lbl)} className="p-2 border border-current/15">
                  <div className="opacity-60">{lbl}</div>
                  <div className="font-bold">{fmtBytes(Number(b || 0))}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="font-mono text-[11px] opacity-65">Reading local storage metrics…</div>
          )}
          {notice && <div className="font-mono text-[10px] text-[#4ECDC4]">{notice}</div>}
        </div>

        {/* Performance Governor + Local Profile Separation */}
        <div className={cardCls}>
          <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
          <div className="font-mono text-xs font-bold uppercase text-[#4ECDC4]">Hardware Governor &amp; Family Profiles</div>
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
            <span className="opacity-70">FRAME RATE:</span>
            <div className="flex gap-1">
              {([['ultra', 'ULTRA 60FPS'], ['balanced', 'BALANCED 30FPS'], ['eco', 'ECO 15FPS / SBC']] as const).map(([m, lbl]) => (
                <button
                  key={m}
                  onClick={() => setPerf(m)}
                  className={`px-2 py-1 border font-bold ${perfMode === m ? 'border-[#F0CC66] bg-[#F0CC66]/20 text-[#F0CC66]' : btnCls}`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
            <span className="opacity-70">LOCAL PROFILE:</span>
            <div className="flex gap-1">
              {([['parent', 'PARENT'], ['kid1', 'KID 1'], ['kid2', 'KID 2']] as const).map(([p, lbl]) => (
                <button
                  key={p}
                  onClick={() => switchProfile(p)}
                  className={`px-2.5 py-1 border font-bold ${profile === p ? 'border-[#4ECDC4] bg-[#4ECDC4]/20 text-[#4ECDC4]' : btnCls}`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Modular .mzpack Drop-In Slots */}
      {packsInfo?.catalog && (
        <div className={cardCls}>
          <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-bold uppercase text-[#F0CC66]">
              Modular .mzpack Drop-In Directory (`data/packs/` · {packsInfo.installed?.length || 0} Installed)
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2.5">
            {packsInfo.catalog.map((c: any) => {
              const found = (packsInfo.installed || []).some((x: any) => x.file === c.filename);
              return (
                <div key={c.id} className="p-3 border border-current/20 space-y-1">
                  <div className="flex justify-between font-mono text-[9px] uppercase">
                    <span className="opacity-65">{c.category}</span>
                    <span className={found ? 'text-emerald-400 font-bold' : 'text-amber-400'}>
                      {found ? '● INSTALLED' : '○ SLOT READY'}
                    </span>
                  </div>
                  <div className="text-xs font-bold">{c.title}</div>
                  <p className="text-[11px] opacity-80 leading-snug">{c.description}</p>
                  <div className="font-mono text-[9px] opacity-60 pt-1">{c.needed_data}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
