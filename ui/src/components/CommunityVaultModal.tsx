import React, { useEffect, useState } from 'react';
import * as api from '../api';
import { SketchedCard } from './ArchitecturalFrame';

export const CommunityLauncherCards: React.FC<{
  isDark: boolean;
  isCream: boolean;
  query: string;
}> = ({ isDark, isCream, query }) => {
  const [status, setStatus] = useState<{
    gods_eye_installed: boolean;
    gods_eye_running: boolean;
    gods_eye_sha: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const refresh = () => {
    api.getCommunityStatus().then(setStatus).catch(() => {});
  };

  useEffect(() => {
    refresh();
  }, []);

  const q = query.trim().toLowerCase();
  const showArtcraft = !q || 'artcraft creative suite storytold apache'.includes(q);
  const showGodsEye = !q || "god's eye view bilawal sidhu mit spatial globe".includes(q);

  return (
    <>
      {showArtcraft && (
        <SketchedCard isDark={isDark} className="group flex flex-col justify-between p-6 min-h-[250px] transition-all">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
              <span className="px-2 py-0.5 border border-[#4ECDC4]/50 text-[#4ECDC4] font-bold uppercase">
                COMMUNITY · APACHE-2.0
              </span>
              <span className="opacity-65">Built by Storytold</span>
            </div>
            <div className="flex items-center gap-3.5">
              <div className={`w-12 h-12 border flex items-center justify-center font-mono font-extrabold text-base shrink-0 ${isDark ? 'border-[#EBE4D6]/25 bg-[#1C1922] text-[#F0CC66]' : 'border-[#2B241C]/40 bg-[#EAD9B7] text-[#9E5B14]'}`}>
                AC
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-extrabold tracking-tight truncate">ArtCraft Creative Suite</h3>
                <div className="font-mono text-[10px] opacity-65">PhotoCraft · LightCraft · FilmCraft</div>
              </div>
            </div>
            <p className="text-xs opacity-80 leading-relaxed">
              Modular Rust creative apps with its own Craft Launcher &amp; updater. Independent open-source project provided without warranty.
            </p>
          </div>

          <div className="pt-4 flex items-center gap-2">
            <a
              href="https://getartcraft.com/apps"
              target="_blank"
              rel="noopener noreferrer"
              className={`flex-1 py-2 text-center border font-mono text-[11px] font-bold uppercase tracking-wider transition-colors ${
                isCream ? 'border-[#2B241C]/60 bg-[#D7C094] text-[#221C16] hover:bg-[#CBB181]' : 'border-[#F0CC66] text-[#F0CC66] hover:bg-[#F0CC66]/15'
              }`}
            >
              OPEN ARTCRAFT ↗
            </a>
            <a
              href="https://github.com/storytold/artcraft"
              target="_blank"
              rel="noopener noreferrer"
              className={`px-3 py-2 border font-mono text-[10px] uppercase ${isDark ? 'border-[#EBE4D6]/25 hover:border-[#EBE4D6]' : 'border-[#2B241C]/45'}`}
            >
              REPO
            </a>
          </div>
        </SketchedCard>
      )}

      {showGodsEye && (
        <SketchedCard isDark={isDark} className="group flex flex-col justify-between p-6 min-h-[250px] transition-all">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
              <span className="px-2 py-0.5 border border-[#6FE0A4]/50 text-[#6FE0A4] font-bold uppercase">
                COMMUNITY · MIT (CODE)
              </span>
              <span className="opacity-65">Built by Bilawal Sidhu</span>
            </div>
            <div className="flex items-center gap-3.5">
              <div className={`w-12 h-12 border flex items-center justify-center font-mono font-extrabold text-base shrink-0 ${isDark ? 'border-[#EBE4D6]/25 bg-[#1C1922] text-[#4ECDC4]' : 'border-[#2B241C]/40 bg-[#EAD9B7] text-[#2F6F4E]'}`}>
                GE
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-extrabold tracking-tight truncate">God&apos;s Eye View</h3>
                <div className="font-mono text-[10px] text-[#4ECDC4]">
                  {status?.gods_eye_running
                    ? '● RUNNING (:5179)'
                    : status?.gods_eye_installed
                    ? `INSTALLED (${status.gods_eye_sha || 'main'})`
                    : 'NOT INSTALLED'}
                </div>
              </div>
            </div>
            <p className="text-xs opacity-80 leading-relaxed">
              3D spatial globe (flights, vessels, satellites). Syncs from official GitHub repo; third-party dataset terms apply.
            </p>
            {msg && <div className="font-mono text-[10px] text-[#F0CC66] truncate">{msg}</div>}
          </div>

          <div className="pt-4 flex flex-wrap items-center gap-1.5">
            {status?.gods_eye_installed ? (
              <>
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
                  className="flex-1 py-2 bg-[#F0CC66] text-[#141218] font-mono text-[11px] font-bold uppercase tracking-wider"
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
                    className="px-2.5 py-2 border border-rose-400 text-rose-300 font-mono text-[10px] font-bold uppercase"
                    title="Stop background server"
                  >
                    STOP ■
                  </button>
                )}
                <button
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    setMsg('Updating from GitHub...');
                    try {
                      const res = await api.syncGodsEye();
                      setMsg(`Updated (${res.sha})`);
                      refresh();
                    } catch (e: any) {
                      setMsg(e?.message || 'Update failed');
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="px-2.5 py-2 border border-[#6FE0A4]/60 text-[#6FE0A4] font-mono text-[10px] font-bold uppercase disabled:opacity-50"
                  title="Update from official GitHub"
                >
                  {busy ? '...' : '↻'}
                </button>
              </>
            ) : (
              <button
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  setMsg('Installing from GitHub...');
                  try {
                    const res = await api.syncGodsEye();
                    setMsg(`Installed (${res.sha})`);
                    refresh();
                  } catch (e: any) {
                    setMsg(e?.message || 'Install failed (requires git & npm)');
                  } finally {
                    setBusy(false);
                  }
                }}
                className="flex-1 py-2 border border-[#6FE0A4] text-[#6FE0A4] font-mono text-[11px] font-bold uppercase hover:bg-[#6FE0A4]/15 disabled:opacity-50"
              >
                {busy ? 'INSTALLING...' : 'INSTALL'}
              </button>
            )}
            <a
              href="https://github.com/bilawalsidhu/gods-eye-view"
              target="_blank"
              rel="noopener noreferrer"
              className={`px-2.5 py-2 border font-mono text-[10px] uppercase ${isDark ? 'border-[#EBE4D6]/25 hover:border-[#EBE4D6]' : 'border-[#2B241C]/45'}`}
            >
              REPO
            </a>
          </div>
        </SketchedCard>
      )}
    </>
  );
};
