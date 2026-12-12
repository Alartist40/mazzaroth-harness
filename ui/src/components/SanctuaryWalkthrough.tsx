import React, { Suspense, lazy, useState } from 'react';
import { playClick } from '../utils/sfx';
import { useSuite } from '../context/SuiteContext';

const Tabernacle3DExplorer = lazy(() => import('./Tabernacle3DExplorer'));

const SANCTUARY_MEDIA = [
  {
    id: 'tabernacle_clip',
    title: 'Tabernacle Compound Walkthrough (Video)',
    ref: 'Exodus 25–40',
    type: 'video' as const,
    src: '/resources/tabernacle_clip.mp4',
  },
  {
    id: 'ark_clip',
    title: 'Ark of the Covenant (Video)',
    ref: 'Exodus 25:10–22',
    type: 'video' as const,
    src: '/resources/ark_of_the_covenant_clip.mp4',
  },
  {
    id: 'tabernacle_diag',
    title: 'Tabernaculum in Deserto',
    ref: 'Exodus 25–40',
    type: 'image' as const,
    src: '/resources/tabernacle_diagram.jpeg',
  },
  {
    id: 'ark_diag',
    title: 'Ark of the Covenant (Arca Foederis)',
    ref: 'Exodus 25:10–22 · Heb 9:4',
    type: 'image' as const,
    src: '/resources/ark_of_the_covenant_diagram.jpeg',
  },
  {
    id: 'lampstand_diag',
    title: 'Golden Lampstand (Menorah)',
    ref: 'Exodus 25:31–40',
    type: 'image' as const,
    src: '/resources/golden_lampstand_diagram.jpeg',
  },
  {
    id: 'altar_diag',
    title: 'Altar of Burnt Offering & Bronze Laver',
    ref: 'Exodus 27:1–8 · 30:17–21',
    type: 'image' as const,
    src: '/resources/altar_of_burnt_offering_diagram.jpeg',
  },
  {
    id: 'breastplate_diag',
    title: "High Priest's Garments & Breastplate",
    ref: 'Exodus 28',
    type: 'image' as const,
    src: '/resources/priest_breasplate_diagram.jpeg',
  },
];

export const SanctuaryWalkthrough: React.FC<{ isCream: boolean }> = ({ isCream }) => {
  const { lang } = useSuite();
  const [tab, setTab] = useState<'3d' | 'media'>('3d');
  const st = {
    en: { hdr: 'SANCTUARY 3D & PARCHMENT ATLAS', tab3d: '3D TABERNACLE & OBJECTS', tabMedia: 'VIDEOS & DIAGRAMS' },
    ja: { hdr: '聖所3D・羊皮紙図解アトラス', tab3d: '3D 幕屋＆聖具', tabMedia: '動画＆図解' },
    es: { hdr: 'SANTUARIO 3D Y ATLAS', tab3d: 'TABERNÁCULO Y OBJETOS 3D', tabMedia: 'VIDEOS Y DIAGRAMAS' },
    fr: { hdr: 'SANCTUAIRE 3D & ATLAS', tab3d: 'TABERNACLE & OBJETS 3D', tabMedia: 'VIDÉOS & SCHÉMAS' },
    pt: { hdr: 'SANTUÁRIO 3D E ATLAS', tab3d: 'TABERNÁCULO E OBJETOS 3D', tabMedia: 'VÍDEOS E DIAGRAMAS' },
  }[lang] || { hdr: 'SANCTUARY 3D & PARCHMENT ATLAS', tab3d: '3D TABERNACLE & OBJECTS', tabMedia: 'VIDEOS & DIAGRAMS' };

  return (
    <div className="flex flex-col h-full min-h-[540px] relative">
      <div className={`flex items-center justify-between px-3 py-1.5 border-b font-mono text-[10px] ${
        isCream ? 'bg-[#EFE1C6] border-[#2B241C]/30 text-[#221C16]' : 'bg-[#141218] border-[#EBE4D6]/20 text-[#F2ECE1]'
      }`}>
        <div className="flex items-center gap-2">
          <span className="font-bold tracking-wider uppercase">{st.hdr}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => { playClick(); setTab('3d'); }}
            className={`px-2.5 py-0.5 border uppercase font-bold ${
              tab === '3d' ? 'border-[#F0CC66] bg-[#F0CC66] text-[#141218]' : 'border-current/25 opacity-75 hover:opacity-100'
            }`}
          >
            {st.tab3d}
          </button>
          <button
            type="button"
            onClick={() => { playClick(); setTab('media'); }}
            className={`px-2.5 py-0.5 border uppercase font-bold ${
              tab === 'media' ? 'border-[#4ECDC4] bg-[#4ECDC4] text-[#141218]' : 'border-current/25 opacity-75 hover:opacity-100'
            }`}
          >
            {st.tabMedia} ({SANCTUARY_MEDIA.length})
          </button>
        </div>
      </div>

      {tab === '3d' ? (
        <div className="flex-1 min-h-0 relative overflow-hidden">
          <Suspense
            fallback={
              <div className="h-full flex items-center justify-center font-mono text-xs opacity-70">
                Loading 3D Tabernacle &amp; Sacred Objects Studio...
              </div>
            }
          >
            <Tabernacle3DExplorer />
          </Suspense>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {SANCTUARY_MEDIA.map((m) => (
            <div
              key={m.id}
              className={`border p-3 space-y-2 ${
                isCream ? 'bg-[#F5E9CE] border-[#2B241C]/35 text-[#221C16]' : 'bg-[#18161E] border-[#EBE4D6]/20 text-[#F2ECE1]'
              }`}
            >
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="font-bold">{m.title}</span>
                <span className="opacity-65 text-[10px]">{m.ref}</span>
              </div>
              {m.type === 'video' ? (
                <video
                  src={m.src}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full max-h-64 bg-black border border-current/15"
                />
              ) : (
                <a href={m.src} target="_blank" rel="noreferrer" className="block">
                  <img
                    src={m.src}
                    alt={m.title}
                    loading="lazy"
                    className="w-full h-56 object-cover border border-current/15 hover:opacity-95 transition-opacity"
                  />
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
