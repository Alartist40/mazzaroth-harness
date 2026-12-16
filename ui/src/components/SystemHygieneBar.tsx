import React, { useEffect, useState } from 'react';
import { ArchitecturalCrosshairs } from './ArchitecturalFrame';
import { loadProfileFromDb, saveProfileToDb } from '../utils/profileSync';
import { playClick, playSuccess } from '../utils/sfx';

import * as api from '../api';

const fmtBytes = (n: number) =>
  n >= 1024 * 1024 * 1024
    ? `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`
    : n >= 1024 * 1024
      ? `${(n / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.round(n / 1024)} KB`;

export const SystemHygieneBar: React.FC<{
  isCream: boolean;
  onOpenWizard?: () => void;
  logs?: string[];
  onLog?: (msg: string) => void;
}> = ({ isCream, onOpenWizard, logs = [], onLog }) => {
  const [storage, setStorage] = useState<any>(null);
  const [packsInfo, setPacksInfo] = useState<any>(null);
  const [notice, setNotice] = useState('');
  const [lanPeerUrl, setLanPeerUrl] = useState('');
  const [logOpen, setLogOpen] = useState(false);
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
            <>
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
              {(() => {
                const totalUsed =
                  Number(storage.db_bytes || 0) +
                  Number(storage.maps_bytes || 0) +
                  Number(storage.models_bytes || 0) +
                  Number(storage.tts_cache_bytes || 0) +
                  Number(storage.packs_bytes || 0) +
                  Number(storage.resources_bytes || 0);
                const freeBytes = Number(storage.free_bytes || 0);
                const denom = totalUsed + (freeBytes > 0 ? freeBytes : 10 * 1024 * 1024 * 1024);
                const usedPct = Math.min(100, Math.max(2, Math.round((totalUsed / denom) * 100)));
                return (
                  <div className="space-y-1 pt-1">
                    <div className="flex justify-between font-mono text-[9.5px] opacity-75">
                      <span>SMART STORAGE BUDGET: {fmtBytes(totalUsed)} USED</span>
                      <span>{freeBytes > 0 ? `${fmtBytes(freeBytes)} FREE` : `${usedPct}% OF 10 GB CAP`}</span>
                    </div>
                    <div className="h-1.5 bg-current/15 overflow-hidden">
                      <div className="h-full bg-[#4ECDC4] transition-all" style={{ width: `${usedPct}%` }} />
                    </div>
                  </div>
                );
              })()}
            </>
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
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] pt-1 border-t border-current/15">
            <span className="opacity-70">USB .MZBUNDLE:</span>
            <div className="flex gap-1.5">
              <button
                onClick={async () => {
                  try {
                    const bundle = await api.exportUpdateBundle();
                    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
                    const u = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = u;
                    a.download = `mazzaroth-update-${bundle.launcher_version || 'v1'}.mzbundle`;
                    a.click();
                    URL.revokeObjectURL(u);
                    playSuccess();
                    setNotice('✓ Exported offline .mzbundle for USB transfer.');
                    onLog?.('Exported offline .mzbundle manifest');
                  } catch {
                    setNotice('Failed to export .mzbundle');
                  }
                }}
                className={`px-2 py-1 border font-bold ${btnCls}`}
              >
                EXPORT USB
              </button>
              <label className={`px-2 py-1 border font-bold cursor-pointer ${btnCls}`}>
                IMPORT USB
                <input
                  type="file"
                  accept=".mzbundle,.json"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const parsed = JSON.parse(await file.text());
                      const res = await api.importUpdateBundle(parsed);
                      playSuccess();
                      setNotice(`✓ Imported .mzbundle (${res.imported} items synced).`);
                      onLog?.(`Imported USB .mzbundle (${res.imported} items)`);
                    } catch {
                      setNotice('Invalid .mzbundle file.');
                    }
                  }}
                />
              </label>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
            <input
              type="text"
              value={lanPeerUrl}
              onChange={(e) => setLanPeerUrl(e.target.value)}
              placeholder="LAN Peer e.g. http://192.168.1.50:8080"
              className="flex-1 min-w-[160px] px-2 py-1 border border-current/25 bg-transparent focus:outline-none"
            />
            <button
              onClick={async () => {
                const base = lanPeerUrl.trim().replace(/\/$/, '');
                if (!base) return;
                try {
                  const res = await fetch(`${base}/api/lan/catalog`);
                  if (!res.ok) throw new Error(`HTTP ${res.status}`);
                  const cat = await res.json();
                  if (cat?.apps) {
                    await api.importUpdateBundle({ installed_apps: cat.apps });
                  }
                  playSuccess();
                  setNotice(`✓ Synced catalog from LAN peer (v${cat.node_version || '?'}, ${cat.packs?.length || 0} packs).`);
                  onLog?.(`Synced catalog from LAN peer ${base}`);
                } catch {
                  setNotice('LAN peer unreachable. Verify IP & port 8080.');
                }
              }}
              className="px-2.5 py-1 border border-[#4ECDC4] text-[#4ECDC4] font-bold"
            >
              LAN MIRROR
            </button>
          </div>
        </div>
      </div>

      {/* Collapsible Terminal-Free Activity Log Drawer */}
      <div className={cardCls}>
        <button
          onClick={() => setLogOpen((o) => !o)}
          className="w-full flex items-center justify-between font-mono text-[10px] uppercase tracking-wider"
        >
          <span className="text-[#F0CC66] font-bold">Activity Log ({logs.length})</span>
          <span className="opacity-70">{logOpen ? 'HIDE ▲' : 'SHOW ▼'}</span>
        </button>
        {logOpen && (
          <div className="font-mono text-[10px] space-y-1 max-h-24 overflow-y-auto opacity-85 border-t border-current/15 pt-2">
            {logs.length ? (
              logs.slice(-6).reverse().map((line, i) => <div key={i}>{line}</div>)
            ) : (
              <div className="opacity-60">No recent update, verification, or community actions yet.</div>
            )}
          </div>
        )}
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
