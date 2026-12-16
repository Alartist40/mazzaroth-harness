import React, { useEffect, useState } from 'react';
import * as api from '../api';
import { SketchedCard, PILLAR_PASTELS } from './ArchitecturalFrame';
import { ProgressStrip, StatusDot, playInstallCompleteChime } from './ProgressStrip';

export const CommunityLauncherCards: React.FC<{
  isDark: boolean;
  isCream: boolean;
  query: string;
  compact?: boolean;
  sfxMuted?: boolean;
  onLog?: (msg: string) => void;
}> = ({ isDark, isCream: _isCream, query, compact, sfxMuted, onLog }) => {
  const [status, setStatus] = useState<api.CommunityStatusResponse | null>(null);
  const [directory, setDirectory] = useState<api.CommunityDirEntry[]>([]);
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
          onLog?.(`God's Eye View: ${s.gods_eye_error}`);
        } else if (s.gods_eye_installed) {
          const okText = `Installed (${s.gods_eye_sha || 'main'})`;
          setMsg(okText);
          playInstallCompleteChime(sfxMuted);
          onLog?.(`God's Eye View ready (${s.gods_eye_sha || 'main'})`);
        }
      }
    }).catch(() => {});
  };

  useEffect(() => {
    refresh();
    api.getCommunityDirectory().then(setDirectory).catch(() => {});
  }, []);

  useEffect(() => {
    if (!busy && !status?.gods_eye_installing) return;
    const timer = window.setInterval(refresh, 450);
    return () => window.clearInterval(timer);
  }, [busy, status?.gods_eye_installing]);

  const q = query.trim().toLowerCase();
  const entries = directory.length
    ? directory
    : [
        {
          id: 'artcraft',
          name: 'ArtCraft',
          author: 'STORYTOLD',
          license: 'APACHE-2.0',
          tagline: 'PhotoCraft · LightCraft · FilmCraft · GridCraft',
          description: 'Modular Rust creative suite with its own Craft Launcher & updater. Independent open-source project provided without warranty.',
          url: 'https://getartcraft.com/apps',
          repo_url: 'https://github.com/storytold/artcraft',
          badge: 'AC',
          mode: 'external' as const,
        },
        {
          id: 'gods-eye',
          name: "God's Eye View",
          author: 'BILAWAL SIDHU',
          license: 'MIT (CODE)',
          tagline: '3D Spatial Globe · Flights · Satellites · Quakes',
          description: 'Interactive 3D spatial intelligence simulator. Syncs directly from official GitHub; third-party dataset terms apply.',
          url: 'http://127.0.0.1:5179',
          repo_url: 'https://github.com/bilawalsidhu/gods-eye-view',
          badge: 'GE',
          mode: 'managed' as const,
        },
      ];

  const isInstalling = busy || Boolean(status?.gods_eye_installing);
  const pct = Math.max(0, Math.min(100, status?.gods_eye_progress_pct ?? (isInstalling ? 4 : 0)));
  const downloadedMb = status?.gods_eye_downloaded_mb ?? 0;
  const stageText = status?.gods_eye_stage || 'Preparing GitHub sync...';
  const missingDeps = status && (!status.git_available || !status.npm_available);

  const btnCls = isDark
    ? 'border-[#EBE4D6]/45 bg-[#231F2C]/80 text-[#F2ECE1] hover:bg-[#F2ECE1] hover:text-[#141218]'
    : 'border-[#2B241C]/65 bg-[#F4E6C9]/70 text-[#221C16] hover:bg-[#262019] hover:text-[#F6EFE0]';

  return (
    <>
      {entries
        .filter((e) => !q || `${e.name} ${e.author} ${e.tagline} ${e.license} ${e.description}`.toLowerCase().includes(q))
        .map((entry, idx) => {
          const isManaged = entry.mode === 'managed';
          const pastel = idx % 2 === 0 ? PILLAR_PASTELS.nebula : PILLAR_PASTELS.astrolabe;
          const dotTone: 'ready' | 'active' | 'uninstalled' | 'error' = isManaged
            ? isInstalling
              ? 'active'
              : status?.gods_eye_error
              ? 'error'
              : status?.gods_eye_installed
              ? 'ready'
              : missingDeps
              ? 'error'
              : 'uninstalled'
            : 'ready';

          if (compact) {
            return (
              <SketchedCard
                key={entry.id}
                isDark={isDark}
                pastel={pastel}
                className="group p-3 flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`w-9 h-9 border flex items-center justify-center font-mono font-extrabold text-xs shrink-0 ${isDark ? 'border-[#EBE4D6]/30 bg-[#1B2228]' : 'border-[#2B241C]/45 bg-[#EAD9B7]'}`}>
                    {entry.badge}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <StatusDot tone={dotTone} />
                      <span className="font-bold text-xs truncate">{entry.name}</span>
                    </div>
                    <div className="text-[9.5px] font-mono opacity-60 truncate">BY {entry.author}</div>
                  </div>
                </div>
                {isManaged ? (
                  status?.gods_eye_installed ? (
                    <button
                      onClick={async () => {
                        const res = await api.launchGodsEye().catch(() => null);
                        if (res?.url) window.open(res.url, '_blank', 'noopener,noreferrer');
                        refresh();
                      }}
                      className={`px-2.5 py-1 border text-[9.5px] font-mono uppercase shrink-0 ${btnCls}`}
                    >
                      {status.gods_eye_running ? 'OPEN ↗' : 'LAUNCH'}
                    </button>
                  ) : (
                    <button
                      disabled={isInstalling || Boolean(missingDeps)}
                      onClick={() => {
                        setBusy(true);
                        api.syncGodsEye().then(refresh).catch(() => setBusy(false));
                      }}
                      className={`px-2.5 py-1 border text-[9.5px] font-mono uppercase shrink-0 ${btnCls}`}
                    >
                      {isInstalling ? `${pct}%` : 'INSTALL'}
                    </button>
                  )
                ) : (
                  <a
                    href={entry.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`px-2.5 py-1 border text-[9.5px] font-mono uppercase shrink-0 ${btnCls}`}
                  >
                    OPEN ↗
                  </a>
                )}
              </SketchedCard>
            );
          }

          return (
            <SketchedCard
              key={entry.id}
              isDark={isDark}
              pastel={pastel}
              className="group p-4 h-full min-h-[252px] flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className={`flex items-center justify-between pb-2.5 mb-3.5 border-b font-mono text-[10px] ${isDark ? 'border-[#EBE4D6]/20' : 'border-[#2B241C]/40'}`}>
                  <div className="flex items-center gap-1.5">
                    <StatusDot tone={dotTone} />
                    <span className="font-semibold tracking-wider" style={{ color: pastel.hex }}>{entry.license}</span>
                    <span className={`px-1.5 py-[1px] border text-[8px] font-mono tracking-widest uppercase ${isDark ? 'border-[#EBE4D6]/35 bg-[#EBE4D6]/10' : 'border-[#2B241C]/45 bg-[#2B241C]/10'}`}>
                      COMMUNITY
                    </span>
                  </div>
                  <a
                    href={entry.repo_url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="opacity-70 hover:opacity-100 tracking-widest uppercase"
                  >
                    GITHUB ↗
                  </a>
                </div>

                <div className="flex items-start gap-3.5 mb-3.5">
                  <div
                    className={`w-12 h-12 border flex items-center justify-center font-mono font-extrabold text-sm shrink-0 ${isDark ? 'border-[#EBE4D6]/30 bg-[#1B2228]' : 'border-[#2B241C]/45 bg-[#EAD9B7]'}`}
                    style={{ color: isDark ? pastel.hex : '#221C16' }}
                  >
                    {entry.badge}
                  </div>
                  <div className="min-w-0 flex-1 pt-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h2 className="font-bold text-[15px] leading-tight tracking-tight truncate">{entry.name}</h2>
                      <span className={`px-1.5 py-[1px] border text-[8.5px] font-mono tracking-wider uppercase opacity-80 ${isDark ? 'border-[#EBE4D6]/25' : 'border-[#2B241C]/45'}`}>
                        BY {entry.author}
                      </span>
                    </div>
                    <p className="text-[11px] opacity-70 truncate mt-1.5">{entry.tagline}</p>
                  </div>
                </div>

                <p className="text-[11.5px] leading-relaxed opacity-85 line-clamp-2 min-h-[2.4rem] mb-3">
                  {entry.description}
                </p>
                <div className="text-[10px] font-mono opacity-65 mb-3 truncate">
                  {isManaged ? (
                    missingDeps && !status?.gods_eye_installed ? (
                      <span className="text-rose-400">
                        Missing tools: {!status?.git_available ? 'git ' : ''}{!status?.npm_available ? 'npm' : ''}
                      </span>
                    ) : msg ? (
                      msg
                    ) : status?.gods_eye_running ? (
                      'Status: ● RUNNING (:5179)'
                    ) : status?.gods_eye_installed ? (
                      `Installed: ${status.gods_eye_sha || 'main'}`
                    ) : (
                      'Status: Ready to install'
                    )
                  ) : (
                    `Source: ${entry.url.replace(/^https?:\/\//, '')}`
                  )}
                </div>
              </div>

              <div className="pt-1">
                {isManaged ? (
                  isInstalling ? (
                    <ProgressStrip
                      stage={stageText}
                      pct={pct}
                      downloadedMb={downloadedMb}
                      colorHex={pastel.hex}
                      onCancel={() => {
                        api.cancelGodsEye().then(() => {
                          setBusy(false);
                          setMsg('Cancelled.');
                          refresh();
                        }).catch(() => {});
                      }}
                    />
                  ) : status?.gods_eye_installed ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={async () => {
                          try {
                            const res = await api.launchGodsEye();
                            setMsg(`Running at ${res.url}`);
                            onLog?.(`Launched God's Eye View at ${res.url}`);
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
                            onLog?.("Stopped God's Eye View background server");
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
                  ) : missingDeps ? (
                    <a
                      href={entry.repo_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`block w-full py-1.5 px-2.5 border text-center text-[10px] font-mono font-semibold tracking-[0.14em] uppercase ${isDark ? 'border-rose-400/50 text-rose-300' : 'border-rose-600 text-rose-700'}`}
                    >
                      REQUIRES GIT & NODE.JS ↗
                    </a>
                  ) : (
                    <button
                      disabled={isInstalling}
                      onClick={async () => {
                        setBusy(true);
                        setMsg('Starting install...');
                        try {
                          await api.syncGodsEye();
                          refresh();
                        } catch (e: any) {
                          setMsg(e?.message || 'Install failed');
                          setBusy(false);
                        }
                      }}
                      className={`w-full py-1.5 px-2.5 border text-[10px] font-mono font-semibold tracking-[0.2em] uppercase transition-all ${btnCls}`}
                    >
                      INSTALL
                    </button>
                  )
                ) : (
                  <a
                    href={entry.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`block w-full py-1.5 px-2.5 border text-center text-[10px] font-mono font-semibold tracking-[0.2em] uppercase transition-all ${btnCls}`}
                  >
                    OPEN ↗
                  </a>
                )}
              </div>
            </SketchedCard>
          );
        })}
    </>
  );
};
