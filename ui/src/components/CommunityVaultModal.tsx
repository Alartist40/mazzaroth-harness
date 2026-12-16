import React, { useEffect, useState } from 'react';
import * as api from '../api';
import { SketchedCard, PILLAR_PASTELS } from './ArchitecturalFrame';

export const CommunityLauncherCards: React.FC<{
  isDark: boolean;
  isCream: boolean;
  query: string;
}> = ({ isDark, isCream: _isCream, query }) => {
  const [status, setStatus] = useState<api.CommunityStatusResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const refresh = () => {
    api.getCommunityStatus().then((s) => {
      setStatus(s);
      if (s.gods_eye_installing) {
        setBusy(true);
      } else if (busy && !s.gods_eye_installing) {
        setBusy(false);
        if (s.gods_eye_error) {
          setMsg(s.gods_eye_error);
        } else if (s.gods_eye_installed) {
          setMsg(`Installed (${s.gods_eye_sha || 'main'})`);
        }
      }
    }).catch(() => {});
  };

  useEffect(() => {
    refresh();
  }, []);

  useEffect(() => {
    if (!busy && !status?.gods_eye_installing) return;
    const timer = window.setInterval(refresh, 450);
    return () => window.clearInterval(timer);
  }, [busy, status?.gods_eye_installing]);

  const isInstalling = busy || Boolean(status?.gods_eye_installing);
  const pct = Math.max(0, Math.min(100, status?.gods_eye_progress_pct ?? (isInstalling ? 4 : 0)));
  const downloadedMb = status?.gods_eye_downloaded_mb ?? 0;
  const stageText = status?.gods_eye_stage || 'Preparing GitHub sync...';

  const q = query.trim().toLowerCase();
  const showArtcraft = !q || 'artcraft creative suite storytold apache'.includes(q);
  const showGodsEye = !q || "god's eye view bilawal sidhu mit spatial globe".includes(q);

  const btnCls = isDark
    ? 'border-[#EBE4D6]/45 bg-[#231F2C]/80 text-[#F2ECE1] hover:bg-[#F2ECE1] hover:text-[#141218]'
    : 'border-[#2B241C]/65 bg-[#F4E6C9]/70 text-[#221C16] hover:bg-[#262019] hover:text-[#F6EFE0]';

  return (
    <>
      {showArtcraft && (
        <SketchedCard
          isDark={isDark}
          pastel={PILLAR_PASTELS.nebula}
          className="group p-4 h-full min-h-[252px] flex flex-col justify-between cursor-pointer"
        >
          <div>
            {/* Top Version & GitHub Strip */}
            <div className={`flex items-center justify-between pb-2.5 mb-3.5 border-b font-mono text-[10px] ${isDark ? 'border-[#EBE4D6]/20' : 'border-[#2B241C]/40'}`}>
              <div className="flex items-center gap-1.5">
                <span className="font-semibold tracking-wider text-[#4ECDC4]">APACHE-2.0</span>
                <span className={`px-1.5 py-[1px] border text-[8px] font-mono tracking-widest uppercase ${isDark ? 'border-[#4ECDC4]/45 bg-[#4ECDC4]/10 text-[#4ECDC4]' : 'border-[#2F6F4E]/60 bg-[#2F6F4E]/15 text-[#2F6F4E]'}`}>
                  COMMUNITY
                </span>
              </div>
              <a
                href="https://github.com/storytold/artcraft"
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="opacity-70 hover:opacity-100 tracking-widest uppercase"
              >
                GITHUB ↗
              </a>
            </div>

            {/* Icon + Title + Author Badge */}
            <div className="flex items-start gap-3.5 mb-3.5">
              <div className={`w-12 h-12 border flex items-center justify-center font-mono font-extrabold text-sm shrink-0 ${isDark ? 'border-[#4ECDC4]/40 bg-[#1B2228] text-[#4ECDC4]' : 'border-[#2B241C]/45 bg-[#EAD9B7] text-[#221C16]'}`}>
                AC
              </div>
              <div className="min-w-0 flex-1 pt-0.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h2 className="font-bold text-[15px] leading-tight tracking-tight truncate">ArtCraft</h2>
                  <span className={`px-1.5 py-[1px] border text-[8.5px] font-mono tracking-wider uppercase opacity-80 ${isDark ? 'border-[#EBE4D6]/25' : 'border-[#2B241C]/45'}`}>
                    BY STORYTOLD
                  </span>
                </div>
                <p className="text-[11px] opacity-70 truncate mt-1.5">PhotoCraft · LightCraft · FilmCraft · GridCraft</p>
              </div>
            </div>

            <p className="text-[11.5px] leading-relaxed opacity-85 line-clamp-2 min-h-[2.4rem] mb-3">
              Modular Rust creative suite with its own Craft Launcher &amp; updater. Independent open-source project provided without warranty.
            </p>
            <div className="text-[10px] font-mono opacity-55 mb-3">Source: getartcraft.com/apps</div>
          </div>

          <div className="pt-1 flex items-center gap-1.5">
            <a
              href="https://getartcraft.com/apps"
              target="_blank"
              rel="noopener noreferrer"
              className={`flex-1 py-1.5 px-2.5 border text-center text-[10px] font-mono font-semibold tracking-[0.2em] uppercase transition-all ${btnCls}`}
            >
              OPEN ↗
            </a>
          </div>
        </SketchedCard>
      )}

      {showGodsEye && (
        <SketchedCard
          isDark={isDark}
          pastel={PILLAR_PASTELS.astrolabe}
          className="group p-4 h-full min-h-[252px] flex flex-col justify-between cursor-pointer"
        >
          <div>
            {/* Top Version & GitHub Strip */}
            <div className={`flex items-center justify-between pb-2.5 mb-3.5 border-b font-mono text-[10px] ${isDark ? 'border-[#EBE4D6]/20' : 'border-[#2B241C]/40'}`}>
              <div className="flex items-center gap-1.5">
                <span className="font-semibold tracking-wider text-[#6FE0A4]">MIT (CODE)</span>
                <span className={`px-1.5 py-[1px] border text-[8px] font-mono tracking-widest uppercase ${isDark ? 'border-[#6FE0A4]/45 bg-[#6FE0A4]/10 text-[#6FE0A4]' : 'border-[#2F6F4E]/60 bg-[#2F6F4E]/15 text-[#2F6F4E]'}`}>
                  COMMUNITY
                </span>
              </div>
              <a
                href="https://github.com/bilawalsidhu/gods-eye-view"
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="opacity-70 hover:opacity-100 tracking-widest uppercase"
              >
                GITHUB ↗
              </a>
            </div>

            {/* Icon + Title + Author Badge */}
            <div className="flex items-start gap-3.5 mb-3.5">
              <div className={`w-12 h-12 border flex items-center justify-center font-mono font-extrabold text-sm shrink-0 ${isDark ? 'border-[#6FE0A4]/40 bg-[#182320] text-[#6FE0A4]' : 'border-[#2B241C]/45 bg-[#EAD9B7] text-[#2F6F4E]'}`}>
                GE
              </div>
              <div className="min-w-0 flex-1 pt-0.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h2 className="font-bold text-[15px] leading-tight tracking-tight truncate">God&apos;s Eye View</h2>
                  <span className={`px-1.5 py-[1px] border text-[8.5px] font-mono tracking-wider uppercase opacity-80 ${isDark ? 'border-[#EBE4D6]/25' : 'border-[#2B241C]/45'}`}>
                    BY BILAWAL SIDHU
                  </span>
                </div>
                <p className="text-[11px] opacity-70 truncate mt-1.5">3D Spatial Globe · Flights · Satellites · Quakes</p>
              </div>
            </div>

            <p className="text-[11.5px] leading-relaxed opacity-85 line-clamp-2 min-h-[2.4rem] mb-3">
              Interactive 3D spatial intelligence simulator. Syncs directly from official GitHub; third-party dataset terms apply.
            </p>
            <div className="text-[10px] font-mono opacity-65 mb-3 truncate">
              {msg
                ? msg
                : status?.gods_eye_running
                ? 'Status: ● RUNNING (:5179)'
                : status?.gods_eye_installed
                ? `Installed: ${status.gods_eye_sha || 'main'}`
                : 'Status: Ready to install'}
            </div>
          </div>

          <div className="pt-1">
            {isInstalling ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between font-mono text-[0.6rem] opacity-80 gap-2">
                  <span className="truncate">{stageText}</span>
                  <span className="shrink-0">
                    {downloadedMb > 0 ? `${downloadedMb.toFixed(1)} MB · ` : ''}
                    {pct}%
                  </span>
                </div>
                <div className="h-1 bg-current/15 overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{ width: `${Math.max(4, pct)}%`, backgroundColor: PILLAR_PASTELS.astrolabe.hex }}
                  />
                </div>
              </div>
            ) : status?.gods_eye_installed ? (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={async () => {
                    try {
                      const res = await api.launchGodsEye();
                      setMsg(`Running at ${res.url}`);
                      window.open(res.url, '_blank', 'noopener,noreferrer');
                      refresh();
                    } catch (e: any) {
                      setMsg(e?.message || 'Launch failed');
                    }
                  }}
                  className={`flex-1 py-1.5 px-2.5 border text-[10px] font-mono font-semibold tracking-[0.2em] uppercase transition-all ${btnCls}`}
                >
                  {status.gods_eye_running ? 'OPEN TAB ↗' : 'LAUNCH ↗'}
                </button>
                {status.gods_eye_running && (
                  <button
                    onClick={async () => {
                      await api.stopGodsEye().catch(() => {});
                      setMsg('Stopped cleanly.');
                      refresh();
                    }}
                    className={`p-1.5 border font-mono text-[10px] font-bold uppercase ${isDark ? 'border-rose-400/60 text-rose-300 hover:bg-rose-400/15' : 'border-rose-600 text-rose-700'}`}
                    title="Stop background server"
                  >
                    STOP ■
                  </button>
                )}
                <button
                  disabled={isInstalling}
                  onClick={async () => {
                    setBusy(true);
                    setMsg('Updating from GitHub...');
                    try {
                      await api.syncGodsEye();
                      refresh();
                    } catch (e: any) {
                      setMsg(e?.message || 'Update failed');
                      setBusy(false);
                    }
                  }}
                  className={`p-1.5 border font-mono text-xs leading-none flex items-center justify-center ${isDark ? 'border-[#EBE4D6]/25 hover:border-[#6FE0A4]' : 'border-[#2B241C]/45'}`}
                  title="Update from GitHub"
                >
                  ↻
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  disabled={isInstalling}
                  onClick={async () => {
                    setBusy(true);
                    setMsg('Starting install...');
                    try {
                      await api.syncGodsEye();
                      refresh();
                    } catch (e: any) {
                      setMsg(e?.message || 'Install failed (requires git & npm)');
                      setBusy(false);
                    }
                  }}
                  className={`flex-1 py-1.5 px-2.5 border text-[10px] font-mono font-semibold tracking-[0.2em] uppercase transition-all disabled:opacity-50 ${btnCls}`}
                >
                  INSTALL
                </button>
              </div>
            )}
          </div>
        </SketchedCard>
      )}
    </>
  );
};
