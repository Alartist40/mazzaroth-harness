import React, { useEffect, useState } from 'react';
import * as api from '../api';
import { SketchedCard, getCardSequencePastel } from './ArchitecturalFrame';
import { ProgressStrip, StatusDot, playInstallCompleteChime } from './ProgressStrip';
import type { UserTier } from '../types';

const CommunityLogo: React.FC<{ id: string; color: string; compact?: boolean }> = ({ id, color, compact }) => {
  const cls = compact ? 'w-7 h-7' : 'w-10 h-10';
  return (
    <svg viewBox="0 0 36 36" className={cls} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {id === 'artcraft' && (
        <>
          <polygon points="18,6 30,28 6,28" />
          <circle cx="18" cy="20" r="4" stroke={color} />
          <line x1="18" y1="6" x2="18" y2="16" stroke={color} />
        </>
      )}
      {id === 'gods-eye' && (
        <>
          <circle cx="18" cy="18" r="11" />
          <ellipse cx="18" cy="18" rx="11" ry="4.5" stroke={color} />
          <line x1="18" y1="7" x2="18" y2="29" />
          <circle cx="18" cy="18" r="2" fill={color} stroke="none" />
        </>
      )}
      {id === 'kiwix' && (
        <>
          <path d="M8 9h8a3 3 0 0 1 3 3v16a2 2 0 0 0-2-2H8z" />
          <path d="M28 9h-8a3 3 0 0 0-3 3v16a2 2 0 0 1 2-2h9z" stroke={color} />
        </>
      )}
      {id === 'organic-maps' && (
        <>
          <path d="M18 30s8-8.5 8-14.5a8 8 0 1 0-16 0C10 21.5 18 30 18 30z" />
          <circle cx="18" cy="15.5" r="3" stroke={color} />
        </>
      )}
      {id === 'stellarium' && (
        <>
          <circle cx="18" cy="18" r="10" strokeDasharray="3 2" />
          <polygon points="18,8 20.5,15.5 28,18 20.5,20.5 18,28 15.5,20.5 8,18 15.5,15.5" stroke={color} />
        </>
      )}
      {id === 'podman' && (
        <>
          <rect x="8" y="12" width="20" height="15" rx="2" />
          <rect x="12" y="8" width="5" height="4" stroke={color} />
          <rect x="19" y="8" width="5" height="4" stroke={color} />
          <line x1="12" y1="18" x2="24" y2="18" stroke={color} />
          <line x1="12" y1="22" x2="20" y2="22" />
        </>
      )}
      {id === 'qbittorrent' && (
        <>
          <circle cx="18" cy="18" r="10" />
          <path d="M18 11v12M13 18l5 5 5-5" stroke={color} />
        </>
      )}
      {!['artcraft', 'gods-eye', 'kiwix', 'organic-maps', 'stellarium', 'podman', 'qbittorrent'].includes(id) && (
        <circle cx="18" cy="18" r="9" stroke={color} />
      )}
    </svg>
  );
};

const DEFAULT_COMMUNITY_DIR: api.CommunityDirEntry[] = [
  { id: 'artcraft', name: 'ArtCraft', author: 'STORYTOLD', license: 'APACHE-2.0', tagline: 'PhotoCraft · LightCraft · FilmCraft · GridCraft', description: 'Modular Rust creative suite with its own Craft Launcher & updater. Independent open-source project provided without warranty.', url: 'https://getartcraft.com/apps', repo_url: 'https://github.com/storytold/artcraft', badge: 'AC', mode: 'external' },
  { id: 'gods-eye', name: "God's Eye View", author: 'BILAWAL SIDHU', license: 'MIT (CODE)', tagline: '3D Spatial Globe · Flights · Satellites · Quakes', description: 'Interactive 3D spatial intelligence simulator. Syncs directly from official GitHub; third-party dataset terms apply.', url: 'http://127.0.0.1:5179', repo_url: 'https://github.com/bilawalsidhu/gods-eye-view', badge: 'GE', mode: 'managed' },
  { id: 'kiwix', name: 'Kiwix Offline', author: 'KIWIX ORG', license: 'GPL-3.0', tagline: 'Offline Wikipedia · Medical · Gutenberg ZIMs', description: 'Read Wikipedia, WikiMed, and educational archives completely offline via portable .zim knowledge bundles.', url: 'https://kiwix.org/en/applications/', repo_url: 'https://github.com/kiwix/kiwix-tools', badge: 'KX', mode: 'external' },
  { id: 'organic-maps', name: 'Organic Maps', author: 'ORGANIC MAPS', license: 'APACHE-2.0', tagline: 'Offline Hiking · Cycling · Turn-by-Turn OSM', description: 'Fast privacy-focused offline maps for travelers, hikers, and cyclists with zero telemetry.', url: 'https://organicmaps.app/', repo_url: 'https://github.com/organicmaps/organicmaps', badge: 'OM', mode: 'external' },
  { id: 'stellarium', name: 'Stellarium Web', author: 'STELLARIUM', license: 'GPL-2.0', tagline: 'Real-Time Planetarium · Deep Sky · Ephemeris', description: 'Open-source planetarium showing realistic sky views, constellations, and deep-sky catalogs.', url: 'https://stellarium-web.org/', repo_url: 'https://github.com/Stellarium/stellarium', badge: 'ST', mode: 'external' },
  { id: 'podman', name: 'Podman & Desktop', author: 'PODMAN', license: 'APACHE-2.0', tagline: 'Rootless Containers · Docker Alternative · Local API', description: 'Daemonless open-source container engine & desktop environment for isolated developer sandboxes.', url: 'https://podman-desktop.io/', repo_url: 'https://github.com/podman-desktop/podman-desktop', badge: 'PD', mode: 'service' },
  { id: 'qbittorrent', name: 'qBittorrent', author: 'QBITTORRENT', license: 'GPL-2.0', tagline: 'Open-Source BitTorrent · WebUI (:8085) · Zero Ads', description: 'Lightweight open-source BitTorrent client with managed localhost WebUI for legal ISO & dataset distribution.', url: 'http://127.0.0.1:8085', repo_url: 'https://github.com/qbittorrent/qBittorrent', badge: 'QB', mode: 'service' },
];

export const CommunityLauncherCards: React.FC<{
  isDark: boolean;
  isCream: boolean;
  query: string;
  userTier?: UserTier;
  startIndex?: number;
  compact?: boolean;
  sfxMuted?: boolean;
  onLog?: (msg: string) => void;
}> = ({ isDark, isCream: _isCream, query, userTier = 'pro', startIndex = 0, compact, sfxMuted, onLog }) => {
  const [status, setStatus] = useState<api.CommunityStatusResponse | null>(null);
  const [directory, setDirectory] = useState<api.CommunityDirEntry[]>(DEFAULT_COMMUNITY_DIR);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [svcMsgs, setSvcMsgs] = useState<Record<string, string>>({});
  const [enabledSvcs, setEnabledSvcs] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem('mazzaroth_community_enabled') || '{}');
    } catch {
      return {};
    }
  });
  const setSvcEnabled = (id: string, val: boolean) => {
    setEnabledSvcs((prev) => {
      const next = { ...prev, [id]: val };
      try { localStorage.setItem('mazzaroth_community_enabled', JSON.stringify(next)); } catch {}
      return next;
    });
  };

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

  if (userTier === 'kid') return null;
  const TECH_ONLY_IDS = new Set(['podman', 'qbittorrent', 'gods-eye']);

  return (
    <>
      {entries
        .filter((e) => (userTier === 'pro' || !TECH_ONLY_IDS.has(e.id)))
        .filter((e) => !q || `${e.name} ${e.author} ${e.tagline} ${e.license} ${e.description}`.toLowerCase().includes(q))
        .map((entry, idx) => {
          const isManaged = entry.mode === 'managed';
          const isService = entry.mode === 'service';
          const svcOptedIn = Boolean(enabledSvcs[entry.id]);
          const svcAvailable = svcOptedIn && (entry.id === 'podman' ? status?.podman_available : entry.id === 'qbittorrent' ? status?.qbittorrent_available : false);
          const svcHostReady = entry.id === 'podman' ? status?.podman_available : entry.id === 'qbittorrent' ? status?.qbittorrent_available : false;
          const svcRunning = entry.id === 'podman' ? status?.podman_running : entry.id === 'qbittorrent' ? status?.qbittorrent_running : false;
          const pastel = getCardSequencePastel(startIndex + idx);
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
            : isService
            ? svcRunning
              ? 'active'
              : svcAvailable
              ? 'ready'
              : 'uninstalled'
            : 'ready';

          if (compact) {
            return (
              <SketchedCard
                key={entry.id}
                isDark={isDark}
                pastel={pastel}
                className="group p-4 min-h-[78px] flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-12 h-12 border flex items-center justify-center shrink-0 ${isDark ? 'border-[#EBE4D6]/30 bg-[#1B2228]' : 'border-[#2B241C]/45 bg-[#EAD9B7]'}`}
                    style={{ color: isDark ? pastel.hex : '#221C16' }}
                  >
                    <CommunityLogo id={entry.id} color={pastel.hex} compact />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <StatusDot tone={dotTone} />
                      <span className="font-bold text-sm truncate">{entry.name}</span>
                    </div>
                    <div className="text-[10.5px] font-mono opacity-65 truncate">BY {entry.author}</div>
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
                      className={`px-3 py-1.5 border text-[10.5px] font-mono font-semibold uppercase shrink-0 ${btnCls}`}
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
                      className={`px-3 py-1.5 border text-[10.5px] font-mono font-semibold uppercase shrink-0 ${btnCls}`}
                    >
                      {isInstalling ? `${pct}%` : 'INSTALL'}
                    </button>
                  )
                ) : isService && svcAvailable ? (
                  <button
                    onClick={async () => {
                      const res = await api.launchCommunityService(entry.id).catch(() => null);
                      if (res?.url && entry.id === 'qbittorrent') window.open(res.url, '_blank', 'noopener,noreferrer');
                      refresh();
                    }}
                    className={`px-2.5 py-1 border text-[9.5px] font-mono uppercase shrink-0 ${btnCls}`}
                  >
                    {svcRunning ? 'OPEN ↗' : 'START'}
                  </button>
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
              className="group p-4 h-full min-h-[268px] flex flex-col justify-between cursor-pointer"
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
                    className={`w-16 h-16 border flex items-center justify-center shrink-0 ${isDark ? 'border-[#EBE4D6]/30 bg-[#1B2228]' : 'border-[#2B241C]/45 bg-[#EAD9B7]'}`}
                    style={{ color: isDark ? pastel.hex : '#221C16' }}
                  >
                    <CommunityLogo id={entry.id} color={pastel.hex} />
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
                  ) : isService ? (
                    svcMsgs[entry.id]
                      ? svcMsgs[entry.id]
                      : !svcOptedIn
                      ? 'Status: Not enabled (opt-in)'
                      : svcRunning
                      ? `Status: ● RUNNING (${entry.id === 'podman' ? ':8888' : ':8085'})`
                      : svcHostReady
                      ? 'Status: Enabled & ready'
                      : 'Status: Requires host install'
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
                ) : isService ? (
                  !svcOptedIn ? (
                    <button
                      onClick={() => {
                        if (svcHostReady) {
                          setSvcEnabled(entry.id, true);
                          setSvcMsgs((p) => ({ ...p, [entry.id]: 'Enabled. Ready to start localhost.' }));
                          onLog?.(`Enabled ${entry.name} integration`);
                        } else {
                          window.open(entry.url, '_blank', 'noopener,noreferrer');
                        }
                      }}
                      className={`w-full py-1.5 px-2.5 border text-[10px] font-mono font-semibold tracking-[0.18em] uppercase transition-all ${btnCls}`}
                    >
                      {svcHostReady ? 'INSTALL / ENABLE' : 'DOWNLOAD / INSTALL ↗'}
                    </button>
                  ) : svcAvailable ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={async () => {
                          try {
                            const res = await api.launchCommunityService(entry.id);
                            setSvcMsgs((p) => ({ ...p, [entry.id]: `Running at ${res.url}` }));
                            onLog?.(`Started ${entry.name} at ${res.url}`);
                            if (entry.id === 'qbittorrent') {
                              window.open(res.url, '_blank', 'noopener,noreferrer');
                            }
                            refresh();
                          } catch (e: any) {
                            setSvcMsgs((p) => ({ ...p, [entry.id]: e?.message || 'Start failed' }));
                          }
                        }}
                        className={`flex-1 py-1.5 px-2.5 border text-[10px] font-mono font-semibold tracking-[0.2em] uppercase transition-all ${btnCls}`}
                      >
                        {svcRunning ? (entry.id === 'qbittorrent' ? 'OPEN WEBUI ↗' : 'RUNNING ●') : 'START LOCALHOST ↗'}
                      </button>
                      {svcRunning ? (
                        <button
                          onClick={async () => {
                            await api.stopCommunityService(entry.id).catch(() => {});
                            setSvcMsgs((p) => ({ ...p, [entry.id]: 'Stopped cleanly.' }));
                            onLog?.(`Stopped ${entry.name}`);
                            refresh();
                          }}
                          className={`p-1.5 border font-mono text-[10px] font-bold uppercase ${isDark ? 'border-rose-400/60 text-rose-300 hover:bg-rose-400/15' : 'border-rose-600 text-rose-700'}`}
                          title="Stop localhost service"
                        >
                          STOP ■
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            setSvcEnabled(entry.id, false);
                            setSvcMsgs((p) => ({ ...p, [entry.id]: 'Disabled.' }));
                          }}
                          className={`p-1.5 border font-mono text-[10px] uppercase ${isDark ? 'border-[#EBE4D6]/25 text-[#EBE4D6]/70 hover:text-rose-300' : 'border-[#2B241C]/45'}`}
                          title="Disable integration"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ) : (
                    <a
                      href={entry.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`block w-full py-1.5 px-2.5 border text-center text-[10px] font-mono font-semibold tracking-[0.2em] uppercase transition-all ${btnCls}`}
                    >
                      DOWNLOAD ↗
                    </a>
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
