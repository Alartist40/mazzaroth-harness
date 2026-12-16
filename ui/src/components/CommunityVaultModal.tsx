import React, { useEffect, useState } from 'react';
import * as api from '../api';
import { ArchitecturalCrosshairs } from './ArchitecturalFrame';

export const CommunityVaultModal: React.FC<{
  open: boolean;
  onClose: () => void;
  isCream: boolean;
}> = ({ open, onClose, isCream }) => {
  const [status, setStatus] = useState<{ gods_eye_installed: boolean; gods_eye_sha: string; git_available: boolean; npm_available: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const refresh = () => {
    api.getCommunityStatus().then(setStatus).catch(() => {});
  };

  useEffect(() => {
    if (open) refresh();
  }, [open]);

  if (!open) return null;

  const boxCls = isCream
    ? 'bg-[#EFE1C6] border-[#2B241C] text-[#221C16]'
    : 'bg-[#18161E] border-[#EBE4D6]/35 text-[#F2ECE1]';

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4" onClick={onClose}>
      <div className={`relative w-full max-w-2xl border p-5 space-y-4 shadow-2xl ${boxCls}`} onClick={(e) => e.stopPropagation()}>
        <ArchitecturalCrosshairs isDark={!isCream} arm={5} />
        <div className="flex items-center justify-between border-b border-current/20 pb-2.5">
          <div>
            <div className="font-mono text-xs font-bold uppercase tracking-widest text-[#F0CC66]">
              COMMUNITY OPEN-SOURCE VAULT
            </div>
            <div className="text-[11px] opacity-75">
              Curated external open-source tools. Credited directly to their original builders.
            </div>
          </div>
          <button onClick={onClose} className="px-2.5 py-1 border border-current/30 font-mono text-xs">✕</button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* ArtCraft */}
          <div className="border border-current/25 p-4 space-y-2.5 flex flex-col justify-between">
            <div className="space-y-1">
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span className="px-1.5 py-0.5 border border-[#4ECDC4]/50 text-[#4ECDC4] font-bold">APACHE-2.0</span>
                <span className="opacity-65">Built by Storytold</span>
              </div>
              <div className="text-sm font-extrabold">ArtCraft Creative Suite</div>
              <p className="text-xs opacity-80 leading-relaxed">
                Modular Rust creative apps (PhotoCraft, LightCraft, FilmCraft, GridCraft) with its own built-in Craft Launcher &amp; updater.
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <a
                href="https://github.com/storytold/craft-launcher/releases"
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-1.5 text-center border border-[#F0CC66] text-[#F0CC66] font-mono text-[10px] font-bold uppercase hover:bg-[#F0CC66]/15"
              >
                OFFICIAL LAUNCHER ↗
              </a>
              <a
                href="https://github.com/storytold/artcraft"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 border border-current/30 font-mono text-[10px] uppercase hover:border-current"
              >
                REPO
              </a>
            </div>
          </div>

          {/* God's Eye View */}
          <div className="border border-current/25 p-4 space-y-2.5 flex flex-col justify-between">
            <div className="space-y-1">
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span className="px-1.5 py-0.5 border border-[#6FE0A4]/50 text-[#6FE0A4] font-bold">MIT (CODE)</span>
                <span className="opacity-65">Built by Bilawal Sidhu</span>
              </div>
              <div className="text-sm font-extrabold">God&apos;s Eye View</div>
              <p className="text-xs opacity-80 leading-relaxed">
                3D spatial intelligence globe (flights, vessels, satellites, earthquakes). Syncs directly from official GitHub main branch.
              </p>
              {status && (
                <div className="font-mono text-[10px] text-[#4ECDC4]">
                  {status.gods_eye_installed ? `INSTALLED (${status.gods_eye_sha || 'main'})` : 'NOT INSTALLED LOCALLY'}
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  setMsg('Syncing bilawalsidhu/gods-eye-view from GitHub...');
                  try {
                    const res = await api.syncGodsEye();
                    setMsg(`Synced (${res.sha}): ${res.message}`);
                    refresh();
                  } catch (e: any) {
                    setMsg(e?.message || 'Sync failed (requires git, npm & internet).');
                  } finally {
                    setBusy(false);
                  }
                }}
                className="flex-1 py-1.5 border border-[#6FE0A4] text-[#6FE0A4] font-mono text-[10px] font-bold uppercase hover:bg-[#6FE0A4]/15 disabled:opacity-50"
              >
                {busy ? 'SYNCING...' : status?.gods_eye_installed ? 'UPDATE ↻' : 'INSTALL'}
              </button>
              {status?.gods_eye_installed && (
                <button
                  onClick={async () => {
                    try {
                      const res = await api.launchGodsEye();
                      setMsg(`Launched at ${res.url}`);
                      window.open(res.url, '_blank', 'noopener,noreferrer');
                    } catch (e: any) {
                      setMsg(e?.message || 'Launch failed');
                    }
                  }}
                  className="px-3 py-1.5 bg-[#F0CC66] text-[#141218] font-mono text-[10px] font-bold uppercase"
                >
                  LAUNCH
                </button>
              )}
              <a
                href="https://github.com/bilawalsidhu/gods-eye-view"
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1.5 border border-current/30 font-mono text-[10px] uppercase"
              >
                REPO
              </a>
            </div>
          </div>
        </div>

        {msg && <div className="p-2 border border-[#4ECDC4]/50 font-mono text-[10px] text-[#4ECDC4]">{msg}</div>}
        <div className="text-[10px] font-mono opacity-60 pt-1 border-t border-current/15">
          Notice: Community tools are independent open-source projects provided under their respective licenses without warranty. Third-party dataset terms (e.g., CC BY-NC-SA) apply.
        </div>
      </div>
    </div>
  );
};
