import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useSuite } from '../context/SuiteContext';

const mkIco = (d: string): React.FC<{ className?: string }> => ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);
const Box = mkIco('M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z M3.3 7l8.7 5 8.7-5 M12 22V12');
const Compass = mkIco('M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M16.2 7.8l-2 6.4-6.4 2 2-6.4 6.4-2z');
const Eye = mkIco('M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z');
const EyeOff = mkIco('M17.9 17.9A10.1 10.1 0 0 1 12 19c-6.4 0-10-7-10-7a18.5 18.5 0 0 1 5.1-5.9 M9.9 4.2A9.1 9.1 0 0 1 12 4c6.4 0 10 8 10 8a18.5 18.5 0 0 1-2.2 3.2 M2 2l20 20');
const Flame = mkIco('M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4.5 2-6 1.5 2.5 4 4.2 4 8a5 5 0 0 1-10 0c0-1.5.5-2.8 1.5-3.8');
const Info = mkIco('M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M12 16v-4 M12 8h.01');
const Layers = mkIco('M12 2L2 7l10 5 10-5-10-5z M2 17l10 5 10-5 M2 12l10 5 10-5');
const Moon = mkIco('M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z');
const RotateCcw = mkIco('M3 12a9 9 0 1 0 3-6.7L3 8 M3 3v5h5');
const Sparkles = mkIco('M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z');
const Sun = mkIco('M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v2 M12 20v2 M4.9 4.9l1.4 1.4 M17.7 17.7l1.4 1.4 M2 12h2 M20 12h2 M4.9 19.1l1.4-1.4 M17.7 6.3l1.4-1.4');
const X = mkIco('M18 6L6 18 M6 6l12 12');

// ============================================================================
// TYPES & BIBLICAL TABERNACLE DATA DEFINITIONS
// ============================================================================

type AppViewMode = 'tabernacle' | 'studio';

type ThemeMode = 'day' | 'night';

type TabernacleZone = 'Outer Court' | 'Holy Place' | 'Most Holy Place';

type StudioArtifactKey =
  | 'ark'
  | 'menorah'
  | 'table'
  | 'incense'
  | 'altar'
  | 'laver';

type CameraPresetKey =
  | 'overview'
  | 'gate'
  | 'outerCourt'
  | 'holyPlace'
  | 'mostHolyPlace';

interface SacredArtifact {
  id: string;
  name: string;
  hebrewName: string;
  zone: TabernacleZone;
  scriptureRef: string;
  dimensions: string;
  materials: string;
  description: string;
  worldPosition: THREE.Vector3;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
}

interface CameraPreset {
  id: CameraPresetKey;
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
}

interface StudioCallout {
  id: string;
  label: string;
  detail: string;
  pos: THREE.Vector3;
}

interface StudioArtifactSpec {
  id: StudioArtifactKey;
  name: string;
  hebrewName: string;
  scriptureRef: string;
  subtitle: string;
  summary: string;
  callouts: StudioCallout[];
}

const STUDIO_ARTIFACTS: StudioArtifactSpec[] = [
  {
    id: 'ark',
    name: 'Ark of the Covenant (Cutaway)',
    hebrewName: 'Aron HaBrit (אֲרוֹן הַבְּרִית)',
    scriptureRef: 'Exodus 25:10–22; Hebrews 9:4',
    subtitle: 'Most Holy Place • Cutaway Interior & Mercy Seat',
    summary:
      'Detailed cutaway reconstruction showing the solid gold Mercy Seat (Kapporet), kneeling hammered-gold cherubim with overarching feathered wings, golden crown molding, carrying poles in rings, and the three sacred contents inside.',
    callouts: [
      {
        id: 'cherubim',
        label: 'Golden Cherubim',
        detail: 'Two kneeling figures hammered from one piece of pure gold with the Mercy Seat.',
        pos: new THREE.Vector3(-0.78, 2.38, 0),
      },
      {
        id: 'wings',
        label: 'Outstretched Wings',
        detail: 'Feathered wings arched upward and forward, overshadowing the Mercy Seat.',
        pos: new THREE.Vector3(0.55, 2.78, 0),
      },
      {
        id: 'mercySeat',
        label: 'The Mercy Seat (Propitiatory)',
        detail: 'Solid pure gold lid (2.5 × 1.5 cubits) where atonement blood was sprinkled once a year.',
        pos: new THREE.Vector3(-1.18, 1.62, 0.45),
      },
      {
        id: 'rings',
        label: 'Carrying Rings',
        detail: 'Four cast-gold rings mounted on the four feet to hold the poles permanently.',
        pos: new THREE.Vector3(-1.35, 0.72, 0.88),
      },
      {
        id: 'poles',
        label: 'Gold-Overlaid Acacia Poles',
        detail: 'Acacia wood staves overlaid with pure gold, never removed from the rings (Ex. 25:15).',
        pos: new THREE.Vector3(-1.85, 0.72, 0.88),
      },
      {
        id: 'tablets',
        label: 'Tablets of the Law',
        detail: 'Two stone tablets inscribed with the Ten Commandments (Decalogue) inside the Ark.',
        pos: new THREE.Vector3(-0.22, 1.05, 0.42),
      },
      {
        id: 'rod',
        label: "Aaron's Budding Rod",
        detail: 'The almond staff of Aaron that sprouted buds, blossoms, and ripe almonds (Num. 17:8).',
        pos: new THREE.Vector3(0.18, 0.45, 0.52),
      },
      {
        id: 'manna',
        label: 'Golden Jar of Manna',
        detail: 'An omer of wilderness manna preserved in a golden urn for future generations (Ex. 16:33).',
        pos: new THREE.Vector3(0.42, 0.82, 0.42),
      },
    ],
  },
  {
    id: 'menorah',
    name: 'Golden Lampstand (Menorah)',
    hebrewName: 'Menorat HaZahav (מְנוֹרַת הַזָּהָב)',
    scriptureRef: 'Exodus 25:31–40; 37:17–24',
    subtitle: 'Holy Place (South) • Hammered Pure Gold',
    summary:
      'Beaten from a single talent (~75 lbs) of pure gold with a central shaft, six curved branches, almond-blossom cups, knops, and seven olive-oil lamps.',
    callouts: [
      {
        id: 'lamps',
        label: 'Seven Oil Lamps',
        detail: 'Seven golden lamps fed with pure beaten olive oil burning continuously before the Lord.',
        pos: new THREE.Vector3(0, 3.05, 0),
      },
      {
        id: 'almondCups',
        label: 'Almond Blossom Cups & Knops',
        detail: 'Three sets of almond-shaped calyxes, buds, and flowers hammered along every branch.',
        pos: new THREE.Vector3(-0.95, 2.25, 0),
      },
      {
        id: 'centralShaft',
        label: 'Central Golden Shaft',
        detail: 'Adorned with four almond-blossom bowls and knops supporting the six side branches.',
        pos: new THREE.Vector3(0, 1.65, 0),
      },
      {
        id: 'pedestal',
        label: 'Stepped Golden Base',
        detail: 'Fluted circular pedestal hammered from the same single talent of pure gold.',
        pos: new THREE.Vector3(0, 0.25, 0.45),
      },
    ],
  },
  {
    id: 'table',
    name: 'Table of Showbread',
    hebrewName: 'Shulchan HaPanim (שֻׁלְחַן הַפָּנִים)',
    scriptureRef: 'Exodus 25:23–30; Leviticus 24:5–9',
    subtitle: 'Holy Place (North) • Bread of the Presence',
    summary:
      'Acacia wood overlaid with pure gold featuring a handbreadth border, double golden crown molding, rings and poles, golden frankincense bowls, and twelve loaves.',
    callouts: [
      {
        id: 'loaves',
        label: 'Twelve Unleavened Loaves',
        detail: 'Two stacks of six loaves baked from fine flour—one for each of the twelve tribes.',
        pos: new THREE.Vector3(0, 1.85, -0.55),
      },
      {
        id: 'frankincense',
        label: 'Golden Frankincense Bowls',
        detail: 'Pure frankincense placed atop each row as a memorial portion renewed every Sabbath.',
        pos: new THREE.Vector3(0, 2.22, 0.55),
      },
      {
        id: 'crownBorder',
        label: 'Double Crown Molding',
        detail: 'Ornate gold rim around the tabletop and the handbreadth frame to secure the bread.',
        pos: new THREE.Vector3(0.72, 1.48, 0.9),
      },
      {
        id: 'tablePoles',
        label: 'Rings & Carrying Staves',
        detail: 'Four gold rings fastened near the feet on the four corners for Levitical transport.',
        pos: new THREE.Vector3(-0.78, 0.55, 1.15),
      },
    ],
  },
  {
    id: 'incense',
    name: 'Golden Altar of Incense',
    hebrewName: 'Mizbeach HaKetoret (מִזְבַּח הַקְּטֹרֶת)',
    scriptureRef: 'Exodus 30:1–10; 37:25–28',
    subtitle: 'Holy Place (Before the Veil) • Sacred Incense',
    summary:
      'Square acacia altar overlaid with pure gold, crowned with golden molding, four corner horns, carrying rings, and glowing coals sending up fragrant incense.',
    callouts: [
      {
        id: 'incenseSmoke',
        label: 'Sacred Incense Censer',
        detail: 'Compounded from stacte, onycha, galbanum, and pure frankincense burned morning and evening.',
        pos: new THREE.Vector3(0, 2.45, 0),
      },
      {
        id: 'incenseHorns',
        label: 'Four Golden Horns',
        detail: 'Projecting from the four corners of one piece with the altar; anointed on the Day of Atonement.',
        pos: new THREE.Vector3(-0.62, 2.28, 0.62),
      },
      {
        id: 'incenseCrown',
        label: 'Golden Crown & Panels',
        detail: 'Carved gold trim encircling the top edge and recessed side panels.',
        pos: new THREE.Vector3(0.68, 1.45, 0.68),
      },
    ],
  },
  {
    id: 'altar',
    name: 'Altar of Burnt Offering',
    hebrewName: 'Mizbeach HaOlah (מִזְבַּח הָעוֹלָה)',
    scriptureRef: 'Exodus 27:1–8; 38:1–7',
    subtitle: 'Outer Court • Bronze-Clad Acacia Wood',
    summary:
      'Hollow square altar (5 × 5 × 3 cubits) overlaid with bronze, fitted with a halfway bronze grating network, four corner horns, firepan, and carrying poles.',
    callouts: [
      {
        id: 'sacredFire',
        label: 'Perpetual Sacred Fire',
        detail: 'Kindled by God and kept burning continually upon the bronze hearth (Lev. 6:13).',
        pos: new THREE.Vector3(0, 2.45, 0),
      },
      {
        id: 'bronzeHorns',
        label: 'Four Bronze Corner Horns',
        detail: 'Projecting upward from each corner where sacrificial blood was applied.',
        pos: new THREE.Vector3(-1.45, 2.48, 1.45),
      },
      {
        id: 'ledgeGrate',
        label: 'Midway Ledge & Grate',
        detail: 'Projecting bronze compass ledge with a mesh grating extending beneath the hearth.',
        pos: new THREE.Vector3(1.68, 1.45, 1.1),
      },
      {
        id: 'bronzePoles',
        label: 'Bronze-Overlaid Staves',
        detail: 'Long acacia poles plated in bronze slid through four cast-bronze rings.',
        pos: new THREE.Vector3(-2.3, 1.45, 1.75),
      },
    ],
  },
  {
    id: 'laver',
    name: 'The Bronze Laver',
    hebrewName: 'Kiyor Nechoshet (כִּיּוֹר נְחֹשֶׁת)',
    scriptureRef: 'Exodus 30:17–21; 38:8',
    subtitle: 'Outer Court • Polished Mirror Bronze',
    summary:
      'Cast from the polished bronze mirrors donated by the women serving at the entrance of the Tent of Meeting, resting on a fluted bronze pedestal.',
    callouts: [
      {
        id: 'waterBasin',
        label: 'Upper Purification Basin',
        detail: 'Holds clean water for washing priestly hands and feet prior to sanctuary service.',
        pos: new THREE.Vector3(0, 2.35, 0),
      },
      {
        id: 'mirrorBronze',
        label: 'Polished Mirror Bronze',
        detail: 'Forged from burnished bronze mirrors reflecting the priests as they cleansed themselves.',
        pos: new THREE.Vector3(1.25, 1.85, 0.8),
      },
      {
        id: 'laverFoot',
        label: 'Fluted Bronze Foot (Base)',
        detail: 'Separate lower bronze stand supporting the bowl between the Altar and the Sanctuary.',
        pos: new THREE.Vector3(-0.85, 0.65, 0.85),
      },
    ],
  },
];

const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    label: 'Aerial Overview',
    pos: [0, 28, 48],
    target: [0, 1, 2],
  },
  {
    id: 'gate',
    label: 'Eastern Gate',
    pos: [0, 5.5, 41],
    target: [0, 2.2, 28],
  },
  {
    id: 'outerCourt',
    label: 'Outer Court',
    pos: [10, 7.5, 22],
    target: [0, 2, 13],
  },
  {
    id: 'holyPlace',
    label: 'Holy Place',
    pos: [0, 5.2, 3.5],
    target: [0, 2.1, -6.5],
  },
  {
    id: 'mostHolyPlace',
    label: 'Most Holy Place',
    pos: [0, 4.4, -12.2],
    target: [0, 1.8, -17.5],
  },
];

const SACRED_ARTIFACTS: SacredArtifact[] = [
  {
    id: 'gate',
    name: 'Gate of the Court',
    hebrewName: 'Sha’ar HeChatzer (שַׁעַר הֶחָצֵר)',
    zone: 'Outer Court',
    scriptureRef: 'Exodus 27:16–17',
    dimensions: '20 cubits wide × 5 cubits high (~30 ft × 7.5 ft)',
    materials: 'Blue, purple, and scarlet yarn & fine twined linen on 4 bronze pillars',
    description:
      'The single eastern entrance into the Tabernacle courtyard, woven with cherubim motifs in royal purple, blue, and crimson.',
    worldPosition: new THREE.Vector3(0, 3.4, 30),
    cameraPos: [0, 5.2, 39],
    cameraTarget: [0, 2.0, 30],
  },
  {
    id: 'altar',
    name: 'Altar of Burnt Offering',
    hebrewName: 'Mizbeach HaOlah (מִזְבַּח הָעוֹלָה)',
    zone: 'Outer Court',
    scriptureRef: 'Exodus 27:1–8; Leviticus 6:13',
    dimensions: '5 cubits × 5 cubits × 3 cubits high (~7.5 ft × 7.5 ft × 4.5 ft)',
    materials: 'Acacia wood overlaid with bronze, four corner horns, bronze grate & poles',
    description:
      'Standing directly inside the eastern gate, the Brazen Altar burned continuously with sacred fire for burnt, peace, and sin offerings.',
    worldPosition: new THREE.Vector3(0, 3.9, 18),
    cameraPos: [6.8, 5.5, 24.5],
    cameraTarget: [0, 2.1, 18],
  },
  {
    id: 'laver',
    name: 'The Bronze Laver',
    hebrewName: 'Kiyor Nechoshet (כִּיּוֹר נְחֹשֶׁת)',
    zone: 'Outer Court',
    scriptureRef: 'Exodus 30:17–21; 38:8',
    dimensions: 'Circular basin & pedestal between Altar and Sanctuary',
    materials: 'Cast from the polished bronze mirrors of the women serving at the entrance',
    description:
      'Filled with pure water so Aaron and his sons could wash their hands and feet before entering the Holy Place or approaching the altar.',
    worldPosition: new THREE.Vector3(0, 3.1, 8),
    cameraPos: [5.4, 4.8, 12.6],
    cameraTarget: [0, 1.8, 8],
  },
  {
    id: 'menorah',
    name: 'Golden Lampstand (Menorah)',
    hebrewName: 'Menorat HaZahav (מְנוֹרַת הַזָּהָב)',
    zone: 'Holy Place',
    scriptureRef: 'Exodus 25:31–40; 27:20–21',
    dimensions: 'Hammered from one talent (~75 lbs) of pure gold',
    materials: 'Pure beaten gold with almond-blossom cups, buds, and 7 olive-oil lamps',
    description:
      'Positioned on the south side of the Holy Place, its seven lamps burned pure pressed olive oil to illuminate the sanctuary.',
    worldPosition: new THREE.Vector3(-3.2, 3.3, -4),
    cameraPos: [0.6, 3.5, -1.2],
    cameraTarget: [-3.2, 1.8, -4],
  },
  {
    id: 'table',
    name: 'Table of Showbread',
    hebrewName: 'Shulchan HaPanim (שֻׁלְחַן הַפָּנִים)',
    zone: 'Holy Place',
    scriptureRef: 'Exodus 25:23–30; Leviticus 24:5–9',
    dimensions: '2 cubits × 1 cubit × 1.5 cubits high (~3 ft × 1.5 ft × 2.25 ft)',
    materials: 'Acacia wood overlaid with pure gold, double golden crown molding & dishes',
    description:
      'Set on the north side of the Holy Place holding twelve loaves of Bread of the Presence—one for each tribe of Israel—arranged in two stacks of six.',
    worldPosition: new THREE.Vector3(3.2, 2.5, -4),
    cameraPos: [-0.6, 3.4, -1.2],
    cameraTarget: [3.2, 1.5, -4],
  },
  {
    id: 'incense',
    name: 'Golden Altar of Incense',
    hebrewName: 'Mizbeach HaKetoret (מִזְבַּח הַקְּטֹרֶת)',
    zone: 'Holy Place',
    scriptureRef: 'Exodus 30:1–10',
    dimensions: '1 cubit × 1 cubit × 2 cubits high (~1.5 ft × 1.5 ft × 3 ft)',
    materials: 'Acacia wood overlaid with pure gold, golden crown & four corner horns',
    description:
      'Placed directly before the inner veil, where fragrant sacred incense was burned morning and evening as a symbol of ascending prayer.',
    worldPosition: new THREE.Vector3(0, 2.8, -9.5),
    cameraPos: [3.4, 3.6, -5.8],
    cameraTarget: [0, 1.7, -9.5],
  },
  {
    id: 'ark',
    name: 'Ark of the Covenant & Mercy Seat',
    hebrewName: 'Aron HaBrit (אֲרוֹן הַבְּרִית)',
    zone: 'Most Holy Place',
    scriptureRef: 'Exodus 25:10–22',
    dimensions: '2.5 cubits × 1.5 cubits × 1.5 cubits (~3.75 ft × 2.25 ft × 2.25 ft)',
    materials: 'Acacia chest overlaid inside and out with pure gold; solid gold Mercy Seat & Cherubim',
    description:
      'Enthroned behind the inner veil in the Holy of Holies, housing the Tablets of the Testimony beneath the outstretched wings of two golden cherubim.',
    worldPosition: new THREE.Vector3(0, 2.9, -17.5),
    cameraPos: [0, 3.7, -12.6],
    cameraTarget: [0, 1.6, -17.5],
  },
];

// ============================================================================
// PROCEDURAL CANVAS TEXTURES (Lightweight & Cached)
// ============================================================================

function createTapestryTexture(isEntrance: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Rich Royal Purple & Indigo stylized base
    const grad = ctx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0, '#2a163b');
    grad.addColorStop(0.5, '#3b1d52');
    grad.addColorStop(1, '#2a163b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);

    // Crimson & Gold Ornamental Borders
    ctx.fillStyle = '#7a1c24';
    ctx.fillRect(0, 0, 256, 10);
    ctx.fillRect(0, 118, 256, 10);

    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2;
    ctx.strokeRect(5, 5, 246, 118);

    // Stylized Winged Emblems
    const panels = isEntrance ? 4 : 3;
    const panelWidth = 256 / panels;
    for (let i = 0; i < panels; i++) {
      const cx = i * panelWidth + panelWidth / 2;
      const cy = 66;

      if (i > 0) {
        ctx.strokeStyle = '#c59b27';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(i * panelWidth, 10);
        ctx.lineTo(i * panelWidth, 118);
        ctx.stroke();
      }

      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = '#d9b148';

      // Minimalist geometric cherub emblem
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(5, 14);
      ctx.lineTo(-5, 14);
      ctx.closePath();
      ctx.fill();

      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.lineTo(dir * 22, -18);
        ctx.lineTo(dir * 18, 2);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

function createLinenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#f5ede0';
    ctx.fillRect(0, 0, 64, 64);

    // Clean vertical pleat bands for a crisp, stylized look
    for (let x = 0; x < 64; x += 8) {
      ctx.fillStyle = x % 16 === 0 ? 'rgba(185, 165, 135, 0.14)' : 'rgba(255, 253, 248, 0.25)';
      ctx.fillRect(x, 0, 8, 64);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 1);
  return tex;
}

function createSoftGlowSprite(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
    grad.addColorStop(0, 'rgba(255, 250, 220, 1)');
    grad.addColorStop(0.4, 'rgba(255, 185, 75, 0.65)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 32);
  }
  return new THREE.CanvasTexture(canvas);
}

function createTabletsTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#dcd4c6';
    ctx.fillRect(0, 0, 256, 256);

    // Subtle stone grain
    for (let i = 0; i < 600; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(90,85,78,0.12)' : 'rgba(255,255,255,0.16)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }

    // Center dividing groove
    ctx.fillStyle = '#5c554b';
    ctx.fillRect(125, 0, 6, 256);

    // Engraved Paleo-Hebrew style Decalogue lines (5 on left, 5 on right)
    ctx.fillStyle = '#3b352e';
    for (const colX of [22, 146]) {
      for (let line = 0; line < 10; line++) {
        const y = 36 + line * 19;
        const width = 76 - ((line * 13) % 24);
        ctx.fillRect(colX + (84 - width), y, width, 4);
      }
    }
  }
  return new THREE.CanvasTexture(canvas);
}

/**
 * Generates a lightweight procedural HDRI-like environment map via PMREMGenerator
 * so metallic gold, silver, and bronze surfaces reflect warm sky & ground gradients
 * rather than looking dark or muddy.
 */
function createMetallicEnvMap(
  renderer: THREE.WebGLRenderer,
  topColor: string,
  horizonColor: string,
  bottomColor: string
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  const skyGeo = new THREE.SphereGeometry(20, 24, 16);
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 64);
    grad.addColorStop(0.0, topColor);
    grad.addColorStop(0.48, horizonColor);
    grad.addColorStop(0.54, bottomColor);
    grad.addColorStop(1.0, '#2a1d12');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 64);

    // Warm studio/sun specular bounce highlights for crisp metallic reflections
    ctx.fillStyle = 'rgba(255, 248, 225, 0.9)';
    ctx.beginPath();
    ctx.arc(36, 18, 7, 0, Math.PI * 2);
    ctx.arc(96, 22, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  const skyTex = new THREE.CanvasTexture(canvas);
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  envScene.add(skyMesh);

  const renderTarget = pmrem.fromScene(envScene, 0.035);
  skyGeo.dispose();
  skyMat.dispose();
  skyTex.dispose();
  pmrem.dispose();

  return renderTarget.texture;
}

// ============================================================================
// MAIN REACT TYPESCRIPT COMPONENT
// ============================================================================

export default function App(): React.ReactElement {
  const { theme: suiteTheme, lang } = useSuite();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const studioMountRef = useRef<HTMLDivElement | null>(null);

  // View Mode State ('tabernacle' = Full Compound | 'studio' = Detailed Artifacts)
  const [viewMode, setViewMode] = useState<AppViewMode>('tabernacle');
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => (suiteTheme === 'cream' ? 'day' : 'night'));
  useEffect(() => {
    setThemeMode(suiteTheme === 'cream' ? 'day' : 'night');
  }, [suiteTheme]);
  const t3d = {
    en: { full: 'Full Tabernacle', objects: 'Sacred Objects (Detailed)', night: 'Night Study', day: 'Daylight', hideRoof: 'Hide Roof', showRoof: 'Show Roof', pins: 'Pins', orbit: 'Orbit' },
    ja: { full: '幕屋全体 3D', objects: '聖具詳細スタジオ', night: '夜間モード', day: '昼間モード', hideRoof: '天幕を隠す', showRoof: '天幕を表示', pins: 'ピン', orbit: '自動回転' },
    es: { full: 'Tabernáculo 3D', objects: 'Objetos Sagrados', night: 'Noche', day: 'Día', hideRoof: 'Ocultar Techo', showRoof: 'Mostrar Techo', pins: 'Pines', orbit: 'Órbita' },
    fr: { full: 'Tabernacle 3D', objects: 'Objets Sacrés', night: 'Nuit', day: 'Jour', hideRoof: 'Cacher Toit', showRoof: 'Voir Toit', pins: 'Repères', orbit: 'Orbite' },
    pt: { full: 'Tabernáculo 3D', objects: 'Objetos Sagrados', night: 'Noite', day: 'Dia', hideRoof: 'Ocultar Teto', showRoof: 'Ver Teto', pins: 'Pinos', orbit: 'Órbita' },
  }[lang] || { full: 'Full Tabernacle', objects: 'Sacred Objects (Detailed)', night: 'Night Study', day: 'Daylight', hideRoof: 'Hide Roof', showRoof: 'Show Roof', pins: 'Pins', orbit: 'Orbit' };
  const [selectedStudioItem, setSelectedStudioItem] = useState<StudioArtifactKey>('ark');
  const [spotQuizId, setSpotQuizId] = useState<StudioArtifactKey | null>(null);
  const [spotScore, setSpotScore] = useState(0);
  const [activeCallout, setActiveCallout] = useState<StudioCallout | null>(null);
  const [studioAutoRotate, setStudioAutoRotate] = useState<boolean>(true);
  const [showStudioLabels, setShowStudioLabels] = useState<boolean>(true);
  const [studioCalloutPins, setStudioCalloutPins] = useState<
    Array<{ id: string; label: string; x: number; y: number; visible: boolean }>
  >([]);

  // UI & Interactive State (Full Tabernacle)
  const [selectedArtifact, setSelectedArtifact] = useState<SacredArtifact | null>(null);
  const [activePreset, setActivePreset] = useState<CameraPresetKey>('overview');
  const [showSanctuaryRoof, setShowSanctuaryRoof] = useState<boolean>(false);
  const [showHotspots, setShowHotspots] = useState<boolean>(true);
  const [sunElevation, setSunElevation] = useState<number>(28);
  const [autoOrbit, setAutoOrbit] = useState<boolean>(false);
  const [hotspotPositions, setHotspotPositions] = useState<
    Array<{ id: string; name: string; x: number; y: number; visible: boolean }>
  >([]);

  // Mutable refs for animation loop synchronization
  const cameraTargetGoal = useRef<THREE.Vector3>(new THREE.Vector3(0, 1, 2));
  const cameraPosGoal = useRef<THREE.Vector3>(new THREE.Vector3(0, 28, 48));
  const isTransitioningRef = useRef<boolean>(false);
  const roofGroupRef = useRef<THREE.Group | null>(null);
  const sunLightRef = useRef<THREE.DirectionalLight | null>(null);
  const sunSphereRef = useRef<THREE.Mesh | null>(null);
  const pillarOfFireGroupRef = useRef<THREE.Group | null>(null);
  const autoOrbitRef = useRef<boolean>(false);
  const showHotspotsRef = useRef<boolean>(true);
  const themeModeRef = useRef<ThemeMode>('day');

  useEffect(() => {
    themeModeRef.current = themeMode;
  }, [themeMode]);

  useEffect(() => {
    autoOrbitRef.current = autoOrbit;
  }, [autoOrbit]);

  useEffect(() => {
    showHotspotsRef.current = showHotspots;
  }, [showHotspots]);

  // Toggle Sanctuary Coverings (Goat hair, Ram skins, Badger/Porpoise skins)
  useEffect(() => {
    if (roofGroupRef.current) {
      roofGroupRef.current.visible = showSanctuaryRoof;
    }
  }, [showSanctuaryRoof]);

  // Update Golden Hour Sun Angle
  useEffect(() => {
    if (sunLightRef.current && themeMode === 'day') {
      const rad = THREE.MathUtils.degToRad(sunElevation);
      const dist = 75;
      const x = -Math.cos(rad) * dist * 0.75;
      const y = Math.sin(rad) * dist;
      const z = -Math.cos(rad) * dist * 0.65;
      sunLightRef.current.position.set(x, Math.max(8, y), z);
      if (sunSphereRef.current) {
        sunSphereRef.current.position.set(x * 1.8, Math.max(12, y * 1.8), z * 1.8);
      }
    }
  }, [sunElevation, themeMode]);

  // Trigger smooth camera flight to preset
  const handleSelectPreset = (preset: CameraPreset) => {
    setActivePreset(preset.id);
    setSelectedArtifact(null);
    setAutoOrbit(false);
    cameraPosGoal.current.set(...preset.pos);
    cameraTargetGoal.current.set(...preset.target);
    isTransitioningRef.current = true;
  };

  // Trigger smooth camera flight to specific artifact
  const handleSelectArtifact = (artifact: SacredArtifact) => {
    setSelectedArtifact(artifact);
    setAutoOrbit(false);
    // Automatically reveal interior if selecting an interior Holy Place / Most Holy Place item
    if (artifact.zone !== 'Outer Court') {
      setShowSanctuaryRoof(false);
    }
    cameraPosGoal.current.set(...artifact.cameraPos);
    cameraTargetGoal.current.set(...artifact.cameraTarget);
    isTransitioningRef.current = true;
  };

  // ==========================================================================
  // THREE.JS SCENE CONSTRUCTION & ANIMATION LOOP
  // ==========================================================================
  // THREE.JS SCENE CONSTRUCTION & ANIMATION LOOP (FULL TABERNACLE)
  // ==========================================================================
  useEffect(() => {
    if (viewMode !== 'tabernacle') return;
    const container = mountRef.current;
    if (!container) return;

    const isNight = themeMode === 'night';
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isNight ? '#111625' : '#e8c391');
    scene.fog = new THREE.FogExp2(isNight ? '#111625' : '#e8c391', isNight ? 0.0048 : 0.0042);

    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      0.2,
      400
    );
    camera.position.copy(cameraPosGoal.current);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isNight ? 1.05 : 1.15;
    container.appendChild(renderer.domElement);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // Environment Map for rich gold/bronze/silver reflections
    const envMap = track(
      createMetallicEnvMap(
        renderer,
        isNight ? '#243252' : '#fff6e0',
        isNight ? '#4a3d31' : '#f7cf92',
        isNight ? '#14110f' : '#8c6239'
      )
    );
    scene.environment = envMap;

    // Three-Point Lighting (Day Golden Hour vs Night Twilight Study)
    const hemiLight = new THREE.HemisphereLight(
      isNight ? '#5c7299' : '#fff7e8',
      isNight ? '#261e18' : '#b8834b',
      isNight ? 0.65 : 1.05
    );
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(
      isNight ? '#8aa8d6' : '#ffe0ad',
      isNight ? 0.85 : 2.6
    );
    const initRad = THREE.MathUtils.degToRad(sunElevation);
    sunLight.position.set(
      -Math.cos(initRad) * 75 * 0.75,
      Math.max(8, Math.sin(initRad) * 75),
      -Math.cos(initRad) * 75 * 0.65
    );
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 180;
    const d = 46;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);
    sunLightRef.current = sunLight;

    // Cool-warm sky bounce fill light to eliminate harsh dark shadows
    const fillBounceLight = new THREE.DirectionalLight(
      isNight ? '#475c82' : '#ffdca8',
      isNight ? 0.35 : 0.65
    );
    fillBounceLight.position.set(35, 22, 42);
    scene.add(fillBounceLight);

    const sunSphere = new THREE.Mesh(
      track(new THREE.SphereGeometry(isNight ? 3.5 : 5, 16, 16)),
      track(new THREE.MeshBasicMaterial({ color: isNight ? '#dbe8ff' : '#fff5d6' }))
    );
    sunSphere.position.copy(sunLight.position).multiplyScalar(1.8);
    scene.add(sunSphere);
    sunSphereRef.current = sunSphere;

    // Materials with calibrated metalness & roughness (Stylized & Clean)
    const sandMat = track(
      new THREE.MeshStandardMaterial({
        color: isNight ? '#3a343b' : '#d6a874',
        roughness: 0.92,
      })
    );
    const courtFloorMat = track(
      new THREE.MeshStandardMaterial({
        color: isNight ? '#59493a' : '#c4935c',
        roughness: 0.94,
      })
    );
    const linenMat = track(
      new THREE.MeshStandardMaterial({
        map: track(createLinenTexture()),
        color: isNight ? '#b5b8c4' : '#ffffff',
        roughness: 0.86,
        side: THREE.DoubleSide,
      })
    );
    const gateTapestryMat = track(
      new THREE.MeshStandardMaterial({
        map: track(createTapestryTexture(true)),
        roughness: 0.76,
        side: THREE.DoubleSide,
      })
    );
    const veilTapestryMat = track(
      new THREE.MeshStandardMaterial({
        map: track(createTapestryTexture(false)),
        roughness: 0.76,
        side: THREE.DoubleSide,
      })
    );
    const bronzeMat = track(
      new THREE.MeshStandardMaterial({
        color: '#c9823c',
        metalness: 0.82,
        roughness: 0.28,
        envMapIntensity: 1.25,
      })
    );
    const darkBronzeMat = track(
      new THREE.MeshStandardMaterial({
        color: '#73461e',
        metalness: 0.72,
        roughness: 0.42,
        envMapIntensity: 1.1,
      })
    );
    const silverMat = track(
      new THREE.MeshStandardMaterial({
        color: '#eef2f6',
        metalness: 0.88,
        roughness: 0.2,
        envMapIntensity: 1.3,
      })
    );
    const goldMat = track(
      new THREE.MeshStandardMaterial({
        color: '#ffcf48',
        metalness: 0.9,
        roughness: 0.2,
        envMapIntensity: 1.35,
      })
    );
    const burnishedGoldMat = track(
      new THREE.MeshStandardMaterial({
        color: '#e0a92b',
        metalness: 0.85,
        roughness: 0.26,
        envMapIntensity: 1.35,
      })
    );
    const veilBackdropMat = track(
      new THREE.MeshStandardMaterial({
        map: track(createTapestryTexture(false)),
        roughness: 0.72,
        side: THREE.DoubleSide,
      })
    );
    const glowSpriteTex = track(createSoftGlowSprite());

    // ========================================================================
    // 1. DESERT FLOOR & COURTYARD GROUND
    // ========================================================================
    const desertPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(360, 360)), sandMat);
    desertPlane.rotation.x = -Math.PI / 2;
    desertPlane.receiveShadow = true;
    scene.add(desertPlane);

    const courtGround = new THREE.Mesh(track(new THREE.PlaneGeometry(30, 60)), courtFloorMat);
    courtGround.rotation.x = -Math.PI / 2;
    courtGround.position.y = 0.02;
    courtGround.receiveShadow = true;
    scene.add(courtGround);

    // ========================================================================
    // 2. OUTER COURTYARD (100 × 50 CUBITS => 60 × 30 UNITS)
    // ========================================================================
    const courtGroup = new THREE.Group();
    scene.add(courtGroup);

    const wallHeight = 3.0;
    const southCurtain = new THREE.Mesh(track(new THREE.PlaneGeometry(60, wallHeight)), linenMat);
    southCurtain.position.set(-15, wallHeight / 2, 0);
    southCurtain.rotation.y = Math.PI / 2;
    southCurtain.castShadow = true;
    southCurtain.receiveShadow = true;
    courtGroup.add(southCurtain);

    const northCurtain = new THREE.Mesh(track(new THREE.PlaneGeometry(60, wallHeight)), linenMat);
    northCurtain.position.set(15, wallHeight / 2, 0);
    northCurtain.rotation.y = -Math.PI / 2;
    northCurtain.castShadow = true;
    northCurtain.receiveShadow = true;
    courtGroup.add(northCurtain);

    const westCurtain = new THREE.Mesh(track(new THREE.PlaneGeometry(30, wallHeight)), linenMat);
    westCurtain.position.set(0, wallHeight / 2, -30);
    westCurtain.castShadow = true;
    westCurtain.receiveShadow = true;
    courtGroup.add(westCurtain);

    const eastWingGeo = track(new THREE.PlaneGeometry(9, wallHeight));
    const eastLeft = new THREE.Mesh(eastWingGeo, linenMat);
    eastLeft.position.set(-10.5, wallHeight / 2, 30);
    eastLeft.castShadow = true;
    eastLeft.receiveShadow = true;
    courtGroup.add(eastLeft);

    const eastRight = new THREE.Mesh(eastWingGeo, linenMat);
    eastRight.position.set(10.5, wallHeight / 2, 30);
    eastRight.castShadow = true;
    eastRight.receiveShadow = true;
    courtGroup.add(eastRight);

    const gateHangings = new THREE.Mesh(
      track(new THREE.PlaneGeometry(12, wallHeight + 0.15)),
      gateTapestryMat
    );
    gateHangings.position.set(0, (wallHeight + 0.15) / 2, 30.05);
    gateHangings.castShadow = true;
    courtGroup.add(gateHangings);

    // Instanced Courtyard Pillars, Bases & Silver Capitals
    const pillarPositions: Array<[number, number]> = [];
    for (let i = 0; i <= 20; i++) {
      const z = -30 + i * 3;
      pillarPositions.push([-15, z], [15, z]);
    }
    for (let i = 1; i < 10; i++) {
      pillarPositions.push([-15 + i * 3, -30]);
    }
    [-12, -9, -6, -2, 2, 6, 9, 12].forEach((x) => {
      pillarPositions.push([x, 30]);
    });

    const pSocketGeo = track(new THREE.CylinderGeometry(0.18, 0.24, 0.24, 8));
    const pShaftGeo = track(new THREE.CylinderGeometry(0.08, 0.09, wallHeight + 0.25, 8));
    const pCapGeo = track(new THREE.SphereGeometry(0.14, 10, 8));

    const socketInst = new THREE.InstancedMesh(pSocketGeo, darkBronzeMat, pillarPositions.length);
    const shaftInst = new THREE.InstancedMesh(pShaftGeo, bronzeMat, pillarPositions.length);
    const capInst = new THREE.InstancedMesh(pCapGeo, silverMat, pillarPositions.length);
    shaftInst.castShadow = true;

    const dummy = new THREE.Object3D();
    pillarPositions.forEach(([px, pz], idx) => {
      dummy.position.set(px, 0.12, pz);
      dummy.updateMatrix();
      socketInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(px, (wallHeight + 0.25) / 2, pz);
      dummy.updateMatrix();
      shaftInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(px, wallHeight + 0.28, pz);
      dummy.updateMatrix();
      capInst.setMatrixAt(idx, dummy.matrix);
    });
    courtGroup.add(socketInst, shaftInst, capInst);

    // Stylized Guy-Ropes & Pegs around Courtyard (matching Image 1 illustration)
    const ropePoints: number[] = [];
    pillarPositions.forEach(([px, pz]) => {
      let ox = 0;
      let oz = 0;
      if (Math.abs(px) === 15) ox = Math.sign(px) * 1.45;
      if (Math.abs(pz) === 30) oz = Math.sign(pz) * 1.45;
      ropePoints.push(px, wallHeight + 0.1, pz, px + ox, 0.02, pz + oz);
    });
    const ropeGeo = track(new THREE.BufferGeometry());
    ropeGeo.setAttribute('position', new THREE.Float32BufferAttribute(ropePoints, 3));
    const ropeMat = track(
      new THREE.LineBasicMaterial({
        color: isNight ? '#6e778a' : '#8a6c4c',
        transparent: true,
        opacity: 0.65,
      })
    );
    courtGroup.add(new THREE.LineSegments(ropeGeo, ropeMat));

    // ========================================================================
    // 3. OUTER COURT FURNISHINGS (BRAZEN ALTAR & BRONZE LAVER)
    // ========================================================================
    const altarParticles: Array<{
      sprite: THREE.Sprite;
      basePos: THREE.Vector3;
      speed: number;
      phase: number;
      isSmoke: boolean;
    }> = [];

    const smokeSpriteMat = track(
      new THREE.SpriteMaterial({
        map: glowSpriteTex,
        color: '#f2eadc',
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.34,
      })
    );

    // Brazen Altar (z = 18)
    const altarGroup = new THREE.Group();
    altarGroup.position.set(0, 0, 18);
    scene.add(altarGroup);

    const altarBase = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 0.25, 3.8)), darkBronzeMat);
    altarBase.position.y = 0.125;
    altarBase.receiveShadow = true;
    altarGroup.add(altarBase);

    const altarBody = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 2.2, 3.2)), bronzeMat);
    altarBody.position.y = 1.3;
    altarBody.castShadow = true;
    altarBody.receiveShadow = true;
    altarGroup.add(altarBody);

    const altarLedge = new THREE.Mesh(track(new THREE.BoxGeometry(3.65, 0.18, 3.65)), darkBronzeMat);
    altarLedge.position.y = 1.5;
    altarGroup.add(altarLedge);

    const bHornGeo = track(new THREE.ConeGeometry(0.18, 0.56, 8));
    for (const hx of [-1.48, 1.48]) {
      for (const hz of [-1.48, 1.48]) {
        const horn = new THREE.Mesh(bHornGeo, bronzeMat);
        horn.position.set(hx, 2.62, hz);
        horn.rotation.z = -Math.sign(hx) * 0.2;
        horn.rotation.x = Math.sign(hz) * 0.2;
        altarGroup.add(horn);
      }
    }

    const altarPoleGeo = track(new THREE.CylinderGeometry(0.06, 0.06, 5.8, 10));
    for (const pz of [-1.85, 1.85]) {
      const pole = new THREE.Mesh(altarPoleGeo, bronzeMat);
      pole.rotation.z = Math.PI / 2;
      pole.position.set(0, 1.5, pz);
      altarGroup.add(pole);
    }

    const altarCoals = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.6, 0.14, 2.6)),
      track(new THREE.MeshBasicMaterial({ color: '#ff5200' }))
    );
    altarCoals.position.y = 2.38;
    altarGroup.add(altarCoals);

    const fireSpriteMat = track(
      new THREE.SpriteMaterial({
        map: glowSpriteTex,
        color: '#ff9626',
        blending: THREE.AdditiveBlending,
      })
    );
    for (let i = 0; i < 8; i++) {
      const fSp = new THREE.Sprite(fireSpriteMat);
      const angle = (i / 8) * Math.PI * 2;
      fSp.position.set(Math.cos(angle) * 0.55, 2.6 + (i % 3) * 0.2, 18 + Math.sin(angle) * 0.55);
      fSp.scale.set(0.95, 1.25, 1);
      scene.add(fSp);
      altarParticles.push({
        sprite: fSp,
        basePos: fSp.position.clone(),
        speed: 1.6,
        phase: i * 0.85,
        isSmoke: false,
      });
    }

    for (let i = 0; i < 6; i++) {
      const sSp = new THREE.Sprite(smokeSpriteMat);
      sSp.position.set(0, 3.2 + i * 0.65, 18);
      sSp.scale.set(1.1 + i * 0.22, 1.1 + i * 0.22, 1);
      scene.add(sSp);
      altarParticles.push({
        sprite: sSp,
        basePos: sSp.position.clone(),
        speed: 1.1,
        phase: i * 1.0,
        isSmoke: true,
      });
    }

    const altarFireLight = new THREE.PointLight('#ff8a24', 4.2, 16);
    altarFireLight.position.set(0, 3.3, 18);
    scene.add(altarFireLight);

    // Bronze Laver (z = 8)
    const laverProfile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.95, 0),
      new THREE.Vector2(0.86, 0.2),
      new THREE.Vector2(0.42, 0.72),
      new THREE.Vector2(0.36, 1.28),
      new THREE.Vector2(1.22, 1.68),
      new THREE.Vector2(1.48, 2.08),
      new THREE.Vector2(1.36, 2.08),
      new THREE.Vector2(1.02, 1.68),
      new THREE.Vector2(0, 1.6),
    ];
    const laverMesh = new THREE.Mesh(track(new THREE.LatheGeometry(laverProfile, 24)), bronzeMat);
    laverMesh.position.set(0, 0, 8);
    laverMesh.castShadow = true;
    scene.add(laverMesh);

    const laverWater = new THREE.Mesh(
      track(new THREE.CircleGeometry(1.34, 24)),
      track(
        new THREE.MeshStandardMaterial({
          color: '#52a3bf',
          metalness: 0.35,
          roughness: 0.12,
        })
      )
    );
    laverWater.rotation.x = -Math.PI / 2;
    laverWater.position.set(0, 2.0, 8);
    scene.add(laverWater);

    // ========================================================================
    // 4. SANCTUARY STRUCTURE (HOLY PLACE & MOST HOLY PLACE: z = -2 to -20)
    // ========================================================================
    const sanctuaryGroup = new THREE.Group();
    scene.add(sanctuaryGroup);

    // Golden Boards (20 South, 20 North, 8 West) & Silver Sockets
    const boardGeo = track(new THREE.BoxGeometry(0.18, 4.5, 0.88));
    const sSocketGeo = track(new THREE.BoxGeometry(0.28, 0.25, 0.88));
    const boardTransforms: Array<{ pos: [number, number, number]; rotY: number }> = [];

    for (let i = 0; i < 20; i++) {
      const z = -2.45 - i * 0.9;
      boardTransforms.push({ pos: [-4.5, 2.35, z], rotY: 0 });
      boardTransforms.push({ pos: [4.5, 2.35, z], rotY: 0 });
    }
    for (let i = 0; i < 8; i++) {
      const x = -3.85 + i * 1.1;
      boardTransforms.push({ pos: [x, 2.35, -20.5], rotY: Math.PI / 2 });
    }

    const boardInst = new THREE.InstancedMesh(boardGeo, goldMat, boardTransforms.length);
    const silverInst = new THREE.InstancedMesh(sSocketGeo, silverMat, boardTransforms.length);
    boardInst.castShadow = true;
    boardInst.receiveShadow = true;

    boardTransforms.forEach(({ pos, rotY }, idx) => {
      dummy.position.set(pos[0], pos[1], pos[2]);
      dummy.rotation.set(0, rotY, 0);
      dummy.updateMatrix();
      boardInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(pos[0], 0.125, pos[2]);
      dummy.rotation.set(0, rotY, 0);
      dummy.updateMatrix();
      silverInst.setMatrixAt(idx, dummy.matrix);
    });
    sanctuaryGroup.add(boardInst, silverInst);

    // Exterior Crossbars
    const sideBarGeo = track(new THREE.CylinderGeometry(0.06, 0.06, 18.2, 10));
    for (const sx of [-4.65, 4.65]) {
      for (const by of [1.2, 2.4, 3.6]) {
        const bar = new THREE.Mesh(sideBarGeo, burnishedGoldMat);
        bar.rotation.x = Math.PI / 2;
        bar.position.set(sx, by, -11.4);
        sanctuaryGroup.add(bar);
      }
    }

    // Sanctuary Entrance Pillars & Parted Embroidered Screen (z = -2)
    const sPillarGeo = track(new THREE.CylinderGeometry(0.12, 0.14, 4.5, 12));
    [-4.3, -2.15, 0, 2.15, 4.3].forEach((px) => {
      const p = new THREE.Mesh(sPillarGeo, goldMat);
      p.position.set(px, 2.25, -2);
      sanctuaryGroup.add(p);
    });

    const entrancePanelGeo = track(new THREE.PlaneGeometry(2.3, 4.45));
    for (const side of [-1, 1]) {
      const curtain = new THREE.Mesh(entrancePanelGeo, gateTapestryMat);
      curtain.position.set(side * 3.15, 2.225, -2.02);
      sanctuaryGroup.add(curtain);
    }

    // Inner Veil Separating Holy Place from Most Holy Place (z = -14)
    const innerVeilGeo = track(new THREE.PlaneGeometry(3.2, 4.45));
    for (const side of [-1, 1]) {
      const veilHalf = new THREE.Mesh(innerVeilGeo, veilTapestryMat);
      veilHalf.position.set(side * 2.8, 2.225, -14);
      sanctuaryGroup.add(veilHalf);
    }

    // Toggleable 4-Layer Sanctuary Roof Coverings
    const roofGroup = new THREE.Group();
    roofGroup.visible = showSanctuaryRoof;
    scene.add(roofGroup);
    roofGroupRef.current = roofGroup;

    const linenRoof = new THREE.Mesh(
      track(new THREE.BoxGeometry(9.2, 0.1, 18.6)),
      veilTapestryMat
    );
    linenRoof.position.set(0, 4.58, -11.3);
    roofGroup.add(linenRoof);

    const goatHairRoof = new THREE.Mesh(
      track(new THREE.BoxGeometry(9.5, 0.12, 18.9)),
      track(new THREE.MeshStandardMaterial({ color: '#2b2623', roughness: 0.92 }))
    );
    goatHairRoof.position.set(0, 4.68, -11.3);
    roofGroup.add(goatHairRoof);

    const ramSkinRoof = new THREE.Mesh(
      track(new THREE.BoxGeometry(9.7, 0.12, 19.1)),
      track(new THREE.MeshStandardMaterial({ color: '#7a231d', roughness: 0.85 }))
    );
    ramSkinRoof.position.set(0, 4.78, -11.3);
    roofGroup.add(ramSkinRoof);

    const outerTachashRoof = new THREE.Mesh(
      track(new THREE.BoxGeometry(9.9, 0.14, 19.3)),
      track(new THREE.MeshStandardMaterial({ color: '#473c33', roughness: 0.88 }))
    );
    outerTachashRoof.position.set(0, 4.9, -11.3);
    outerTachashRoof.castShadow = true;
    roofGroup.add(outerTachashRoof);

    // ========================================================================
    // 5. INTERIOR SACRED FURNISHINGS (HOLY PLACE & MOST HOLY PLACE)
    // ========================================================================
    // A) Golden Menorah (South side of Holy Place: x = -3.2, z = -4)
    const menorahGroup = new THREE.Group();
    menorahGroup.position.set(-3.2, 0, -4);
    menorahGroup.rotation.y = Math.PI / 2;
    scene.add(menorahGroup);

    const mBaseProfile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.68, 0),
      new THREE.Vector2(0.58, 0.14),
      new THREE.Vector2(0.32, 0.28),
      new THREE.Vector2(0.12, 0.42),
    ];
    const mBase = new THREE.Mesh(track(new THREE.LatheGeometry(mBaseProfile, 20)), goldMat);
    menorahGroup.add(mBase);

    const mStem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.09, 2.45, 14)), goldMat);
    mStem.position.y = 1.55;
    menorahGroup.add(mStem);

    const mKnopGeo = track(new THREE.SphereGeometry(0.1, 12, 10));
    [0.85, 1.3, 1.75, 2.25].forEach((ky) => {
      const knop = new THREE.Mesh(mKnopGeo, goldMat);
      knop.scale.set(1.1, 1.3, 1.1);
      knop.position.y = ky;
      menorahGroup.add(knop);
    });

    const mCupGeo = track(new THREE.CylinderGeometry(0.11, 0.06, 0.15, 12));
    const mFlameMat = track(
      new THREE.SpriteMaterial({
        map: glowSpriteTex,
        color: '#ffe07d',
        blending: THREE.AdditiveBlending,
      })
    );

    [0.42, 0.76, 1.1].forEach((rad, i) => {
      const oy = 1.75 - i * 0.45;
      const arc = new THREE.Mesh(
        track(new THREE.TorusGeometry(rad, 0.042, 10, 28, Math.PI)),
        goldMat
      );
      arc.rotation.z = Math.PI;
      arc.position.y = oy;
      menorahGroup.add(arc);

      const vh = 2.75 - oy;
      const extGeo = track(new THREE.CylinderGeometry(0.042, 0.042, vh, 10));
      for (const s of [-1, 1]) {
        const ext = new THREE.Mesh(extGeo, goldMat);
        ext.position.set(s * rad, oy + vh / 2, 0);
        menorahGroup.add(ext);

        const cup = new THREE.Mesh(mCupGeo, goldMat);
        cup.position.set(s * rad, 2.8, 0);
        menorahGroup.add(cup);

        const flame = new THREE.Sprite(mFlameMat);
        flame.scale.set(0.35, 0.48, 1);
        flame.position.set(s * rad, 3.0, 0);
        menorahGroup.add(flame);
      }
    });

    const centerCup = new THREE.Mesh(mCupGeo, goldMat);
    centerCup.position.set(0, 2.8, 0);
    menorahGroup.add(centerCup);
    const centerFlame = new THREE.Sprite(mFlameMat);
    centerFlame.scale.set(0.38, 0.52, 1);
    centerFlame.position.set(0, 3.02, 0);
    menorahGroup.add(centerFlame);

    const menorahLight = new THREE.PointLight('#ffd67a', 3.0, 14);
    menorahLight.position.set(-3.2, 3.1, -4);
    scene.add(menorahLight);

    // B) Table of Showbread (North side of Holy Place: x = 3.2, z = -4)
    const tableGroup = new THREE.Group();
    tableGroup.position.set(3.2, 0, -4);
    scene.add(tableGroup);

    const tableTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.34, 0.16, 2.34)), goldMat);
    tableTop.position.y = 1.45;
    tableTop.castShadow = true;
    tableGroup.add(tableTop);

    const tableCrown = new THREE.Mesh(track(new THREE.BoxGeometry(1.42, 0.08, 2.42)), goldMat);
    tableCrown.position.y = 1.54;
    tableGroup.add(tableCrown);

    const tLegGeo = track(new THREE.BoxGeometry(0.14, 1.45, 0.14));
    for (const lx of [-0.52, 0.52]) {
      for (const lz of [-0.98, 0.98]) {
        const leg = new THREE.Mesh(tLegGeo, goldMat);
        leg.position.set(lx, 0.725, lz);
        tableGroup.add(leg);
      }
    }

    const loafGeo = track(new THREE.CylinderGeometry(0.32, 0.34, 0.08, 16));
    const loafMat = track(new THREE.MeshStandardMaterial({ color: '#d99e4e', roughness: 0.72 }));
    const bowlGeo = track(new THREE.CylinderGeometry(0.16, 0.09, 0.12, 14));
    for (const lz of [-0.55, 0.55]) {
      for (let stack = 0; stack < 6; stack++) {
        const loaf = new THREE.Mesh(loafGeo, loafMat);
        loaf.position.set(0, 1.62 + stack * 0.085, lz);
        tableGroup.add(loaf);
      }
      const bowl = new THREE.Mesh(bowlGeo, goldMat);
      bowl.position.set(0, 2.15, lz);
      tableGroup.add(bowl);
    }

    // C) Golden Altar of Incense (Before the Inner Veil: x = 0, z = -9.5)
    const incenseGroup = new THREE.Group();
    incenseGroup.position.set(0, 0, -9.5);
    scene.add(incenseGroup);

    const incensePlinth = new THREE.Mesh(track(new THREE.BoxGeometry(1.28, 0.14, 1.28)), goldMat);
    incensePlinth.position.y = 0.07;
    incenseGroup.add(incensePlinth);

    const incenseBody = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 2.0, 1.12)), goldMat);
    incenseBody.position.y = 1.08;
    incenseBody.castShadow = true;
    incenseGroup.add(incenseBody);

    const incenseCrown = new THREE.Mesh(track(new THREE.BoxGeometry(1.3, 0.16, 1.3)), goldMat);
    incenseCrown.position.y = 2.12;
    incenseGroup.add(incenseCrown);

    const iHornGeo = track(new THREE.ConeGeometry(0.08, 0.3, 8));
    for (const hx of [-0.54, 0.54]) {
      for (const hz of [-0.54, 0.54]) {
        const ih = new THREE.Mesh(iHornGeo, goldMat);
        ih.position.set(hx, 2.32, hz);
        incenseGroup.add(ih);
      }
    }

    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Sprite(smokeSpriteMat);
      sp.position.set(0, 2.5 + i * 0.45, -9.5);
      sp.scale.set(0.65 + i * 0.16, 0.65 + i * 0.16, 1);
      scene.add(sp);
      altarParticles.push({
        sprite: sp,
        basePos: sp.position.clone(),
        speed: 0.85,
        phase: i * 0.9,
        isSmoke: true,
      });
    }

    // D) Ark of the Covenant & Mercy Seat (Most Holy Place: x = 0, z = -17.5)
    const arkGroup = new THREE.Group();
    arkGroup.position.set(0, 0, -17.5);
    scene.add(arkGroup);

    const arkFootGeo = track(new THREE.BoxGeometry(0.18, 0.25, 0.18));
    for (const fx of [-1.1, 1.1]) {
      for (const fz of [-0.62, 0.62]) {
        const foot = new THREE.Mesh(arkFootGeo, burnishedGoldMat);
        foot.position.set(fx, 0.125, fz);
        arkGroup.add(foot);
      }
    }

    const arkChest = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 1.15, 1.4)), goldMat);
    arkChest.position.y = 0.825;
    arkChest.castShadow = true;
    arkGroup.add(arkChest);

    const arkCrown = new THREE.Mesh(track(new THREE.BoxGeometry(2.56, 0.12, 1.56)), burnishedGoldMat);
    arkCrown.position.y = 1.42;
    arkGroup.add(arkCrown);

    const mercySeat = new THREE.Mesh(track(new THREE.BoxGeometry(2.44, 0.1, 1.44)), goldMat);
    mercySeat.position.y = 1.52;
    arkGroup.add(mercySeat);

    const arkPoleGeo = track(new THREE.CylinderGeometry(0.05, 0.05, 4.1, 10));
    const arkRingGeo = track(new THREE.TorusGeometry(0.11, 0.025, 8, 16));
    for (const pz of [-0.76, 0.76]) {
      const pole = new THREE.Mesh(arkPoleGeo, goldMat);
      pole.rotation.z = Math.PI / 2;
      pole.position.set(0, 0.55, pz);
      arkGroup.add(pole);

      for (const rx of [-1.05, 1.05]) {
        const ring = new THREE.Mesh(arkRingGeo, burnishedGoldMat);
        ring.position.set(rx, 0.55, pz);
        arkGroup.add(ring);
      }
    }

    // Two Kneeling Golden Cherubim with Sculpted Curved Wings
    const miniWingShape = new THREE.Shape();
    miniWingShape.moveTo(0, 0);
    miniWingShape.bezierCurveTo(0.15, 0.35, 0.52, 0.62, 0.85, 0.58);
    miniWingShape.bezierCurveTo(0.66, 0.32, 0.42, 0.14, 0.12, -0.05);
    miniWingShape.closePath();
    const miniWingGeo = track(
      new THREE.ExtrudeGeometry(miniWingShape, { depth: 0.03, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01 })
    );
    for (const side of [-1, 1]) {
      const cherub = new THREE.Group();
      cherub.position.set(side * 0.72, 1.57, 0);

      const knees = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.16, 0.28)), goldMat);
      knees.position.set(-side * 0.05, 0.08, 0);
      cherub.add(knees);

      const torso = new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.19, 0.52, 12)), goldMat);
      torso.position.set(0, 0.38, 0);
      torso.rotation.z = side * 0.14;
      cherub.add(torso);

      const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 12, 12)), goldMat);
      head.position.set(-side * 0.1, 0.72, 0);
      cherub.add(head);

      const wing = new THREE.Mesh(miniWingGeo, burnishedGoldMat);
      wing.position.set(side * 0.04, 0.52, -0.015);
      if (side === 1) wing.scale.x = -1;
      cherub.add(wing);

      arkGroup.add(cherub);
    }

    const shekinahLight = new THREE.PointLight('#ffe8a8', isNight ? 5.6 : 3.4, 20);
    shekinahLight.position.set(0, 3.3, -17.5);
    scene.add(shekinahLight);

    // ========================================================================
    // 5B. LUMINOUS PILLAR OF FIRE ABOVE MOST HOLY PLACE (NIGHT MODE / EXODUS 13:21)
    // ========================================================================
    const pillarGroup = new THREE.Group();
    pillarGroup.position.set(0, 4.4, -17.5);
    pillarGroup.visible = isNight;
    scene.add(pillarGroup);
    pillarOfFireGroupRef.current = pillarGroup;

    const flameSpritesPillar: Array<{
      sprite: THREE.Sprite;
      angle: number;
      radius: number;
      baseY: number;
      speed: number;
      phase: number;
    }> = [];

    const coreFlameMat = track(
      new THREE.SpriteMaterial({
        map: glowSpriteTex,
        color: '#fff4b8',
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      })
    );
    const midFlameMat = track(
      new THREE.SpriteMaterial({
        map: glowSpriteTex,
        color: '#ff9d2e',
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      })
    );
    const outerFlameMat = track(
      new THREE.SpriteMaterial({
        map: glowSpriteTex,
        color: '#ff4e00',
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );

    // Create 64 swirling ascending fire plumes forming a bright tornadic flame column
    for (let i = 0; i < 64; i++) {
      const t = i / 63; // 0 at sanctuary roof -> 1 high in the sky
      const y = t * 26;
      const radius = 0.55 + Math.pow(t, 0.85) * 4.2;
      const angle = t * Math.PI * 7 + (i % 3) * ((Math.PI * 2) / 3);
      const mat = i % 3 === 0 ? coreFlameMat : i % 3 === 1 ? midFlameMat : outerFlameMat;
      const sp = new THREE.Sprite(mat);
      const scale = 2.4 + t * 5.2;
      sp.scale.set(scale, scale * 1.45, 1);
      sp.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      pillarGroup.add(sp);
      flameSpritesPillar.push({
        sprite: sp,
        angle,
        radius,
        baseY: y,
        speed: 1.8 - t * 0.6,
        phase: i * 0.45,
      });
    }

    const pillarBaseGlow = new THREE.PointLight('#ffbe44', isNight ? 12 : 0, 42);
    pillarBaseGlow.position.set(0, 6.5, -17.5);
    scene.add(pillarBaseGlow);

    const pillarSkyLight = new THREE.PointLight('#ff881a', isNight ? 10 : 0, 75);
    pillarSkyLight.position.set(0, 18, -17.5);
    scene.add(pillarSkyLight);

    // ========================================================================
    // 6. CAMERA ORBIT / PAN / ZOOM CONTROLS & ANIMATION LOOP
    // ========================================================================
    const currentTarget = cameraTargetGoal.current.clone();
    const spherical = new THREE.Spherical().setFromVector3(
      camera.position.clone().sub(currentTarget)
    );

    let isDragging = false;
    let isPanning = false;
    let prevPointer = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      isPanning = e.shiftKey || e.button === 2;
      isTransitioningRef.current = false;
      prevPointer = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - prevPointer.x;
      const dy = e.clientY - prevPointer.y;
      prevPointer = { x: e.clientX, y: e.clientY };

      if (isPanning) {
        const panSpeed = spherical.radius * 0.0014;
        const right = new THREE.Vector3();
        const forward = new THREE.Vector3();
        camera.getWorldDirection(forward);
        forward.y = 0;
        forward.normalize();
        right.crossVectors(forward, camera.up).normalize();

        currentTarget.addScaledVector(right, -dx * panSpeed);
        currentTarget.addScaledVector(forward, dy * panSpeed);
      } else {
        spherical.theta -= dx * 0.0065;
        spherical.phi = THREE.MathUtils.clamp(spherical.phi - dy * 0.0065, 0.14, Math.PI / 2 - 0.04);
      }
    };

    const onPointerUp = () => {
      isDragging = false;
      isPanning = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      isTransitioningRef.current = false;
      spherical.radius = THREE.MathUtils.clamp(spherical.radius * (1 + e.deltaY * 0.001), 3.5, 95);
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };

    const domElem = renderer.domElement;
    domElem.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    domElem.addEventListener('wheel', onWheel, { passive: false });
    domElem.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('resize', onResize);

    let animId = 0;
    let lastRenderMs = 0;
    let lastHotspotSig = '';
    const clock = new THREE.Clock();

    const animate = (nowMs = 0) => {
      animId = requestAnimationFrame(animate);
      if (document.hidden) return;
      const perf = document.documentElement.dataset.perfMode || 'balanced';
      const minInterval = perf === 'eco' ? 66 : perf === 'ultra' ? 16 : 33;
      if (nowMs && !isDragging && !isTransitioningRef.current && nowMs - lastRenderMs < minInterval) return;
      lastRenderMs = nowMs;
      const elapsed = clock.getElapsedTime();

      if (isTransitioningRef.current) {
        currentTarget.lerp(cameraTargetGoal.current, 0.08);
        const goalOffset = cameraPosGoal.current.clone().sub(cameraTargetGoal.current);
        const goalSpherical = new THREE.Spherical().setFromVector3(goalOffset);
        spherical.radius = THREE.MathUtils.lerp(spherical.radius, goalSpherical.radius, 0.08);
        spherical.phi = THREE.MathUtils.lerp(spherical.phi, goalSpherical.phi, 0.08);
        spherical.theta = THREE.MathUtils.lerp(spherical.theta, goalSpherical.theta, 0.08);

        if (
          currentTarget.distanceTo(cameraTargetGoal.current) < 0.05 &&
          Math.abs(spherical.radius - goalSpherical.radius) < 0.05
        ) {
          isTransitioningRef.current = false;
        }
      } else if (autoOrbitRef.current && !isDragging) {
        spherical.theta += 0.0025;
      }

      const offset = new THREE.Vector3().setFromSpherical(spherical);
      camera.position.copy(currentTarget).add(offset);
      camera.lookAt(currentTarget);

      // Animate Altar Fire & Incense Smoke
      altarFireLight.intensity = (isNight ? 5.2 : 3.8) + Math.sin(elapsed * 11) * 0.55;
      if (pillarOfFireGroupRef.current && pillarOfFireGroupRef.current.visible) {
        pillarBaseGlow.intensity = 11.5 + Math.sin(elapsed * 9) * 1.8;
        pillarSkyLight.intensity = 9.5 + Math.cos(elapsed * 7) * 1.4;
        flameSpritesPillar.forEach((fp) => {
          const rotAngle = fp.angle + elapsed * fp.speed;
          const sway = Math.sin(elapsed * 3.2 + fp.phase) * 0.25;
          fp.sprite.position.x = Math.cos(rotAngle) * (fp.radius + sway);
          fp.sprite.position.z = Math.sin(rotAngle) * (fp.radius + sway);
          fp.sprite.position.y = fp.baseY + Math.sin(elapsed * 5 + fp.phase) * 0.35;
        });
      }
      altarParticles.forEach((p) => {
        if (p.isSmoke) {
          const cycle = (elapsed * p.speed + p.phase) % 2.4;
          p.sprite.position.y = p.basePos.y + cycle * 0.9;
          p.sprite.position.x = p.basePos.x + Math.sin(elapsed * 1.8 + p.phase) * 0.25;
        } else {
          p.sprite.position.y = p.basePos.y + Math.sin(elapsed * 8 + p.phase) * 0.12;
        }
      });

      // Project 3D Artifact Hotspot Pins to 2D Viewport
      if (showHotspotsRef.current && container) {
        const w = container.clientWidth;
        const h = container.clientHeight;
        const projected = SACRED_ARTIFACTS.map((art) => {
          const v = art.worldPosition.clone().project(camera);
          const inFront = v.z < 1;
          const x = (v.x * 0.5 + 0.5) * w;
          const y = (-v.y * 0.5 + 0.5) * h;
          return {
            id: art.id,
            name: art.name,
            x,
            y,
            visible: inFront && x > 24 && x < w - 24 && y > 24 && y < h - 24,
          };
        });
        const sig = projected.map((p) => `${p.visible ? 1 : 0}:${Math.round(p.x / 2)}:${Math.round(p.y / 2)}`).join('|');
        if (sig !== lastHotspotSig) {
          lastHotspotSig = sig;
          setHotspotPositions(projected);
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      domElem.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      domElem.removeEventListener('wheel', onWheel);
      domElem.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('resize', onResize);
      scene.traverse((obj: any) => {
        obj.geometry?.dispose?.();
        if (Array.isArray(obj.material)) obj.material.forEach((m: any) => m?.dispose?.());
        else obj.material?.dispose?.();
      });
      disposables.forEach((item) => item.dispose());
      renderer.dispose();
      if (container.contains(domElem)) {
        container.removeChild(domElem);
      }
    };
  }, [viewMode, themeMode]);

  // ==========================================================================
  // THREE.JS SACRED ARTIFACTS STUDIO (HIGH-DETAIL OBJECT INSPECTION)
  // ==========================================================================
  useEffect(() => {
    if (viewMode !== 'studio') return;
    const container = studioMountRef.current;
    if (!container) return;

    const isNight = themeMode === 'night';
    const currentSpec =
      STUDIO_ARTIFACTS.find((item) => item.id === selectedStudioItem) || STUDIO_ARTIFACTS[0];

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isNight ? '#0e0c0a' : '#efe3ce');

    const camera = new THREE.PerspectiveCamera(
      40,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    camera.position.set(3.4, 2.35, 4.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.shadowMap.enabled = false;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isNight ? 1.15 : 1.22;
    container.appendChild(renderer.domElement);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // High-Reflectance Studio Environment Map (Day Parchment vs Night Study)
    const studioEnvMap = track(
      createMetallicEnvMap(
        renderer,
        isNight ? '#2b2438' : '#fff7e6',
        isNight ? '#d99e4e' : '#ffd896',
        isNight ? '#1f160f' : '#856542'
      )
    );
    scene.environment = studioEnvMap;

    // Clean Multi-Point Studio Lighting (No Scenery/Walls/Floors)
    const ambient = new THREE.HemisphereLight(
      isNight ? '#d4c3aa' : '#fff7ea',
      isNight ? '#3d2e22' : '#9c7d5c',
      isNight ? 0.95 : 1.3
    );
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(
      isNight ? '#ffe3ad' : '#fff4de',
      isNight ? 2.4 : 2.8
    );
    keyLight.position.set(3.8, 6.5, 4.8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#ffd88a', isNight ? 1.8 : 2.1);
    rimLight.position.set(-4.5, 4.2, -4.8);
    scene.add(rimLight);

    const frontFillLight = new THREE.DirectionalLight('#ffe8c2', isNight ? 1.15 : 1.45);
    frontFillLight.position.set(-2.2, 2.2, 5.2);
    scene.add(frontFillLight);

    const bottomBounceLight = new THREE.DirectionalLight('#f5c97b', isNight ? 0.75 : 0.95);
    bottomBounceLight.position.set(0, -4.5, 2.0);
    scene.add(bottomBounceLight);

    // Calibrated Studio Materials with Rich Specular & Environment Reflections
    const goldMat = track(
      new THREE.MeshStandardMaterial({
        color: '#ffd24c',
        metalness: 0.88,
        roughness: 0.18,
        envMapIntensity: 1.5,
      })
    );
    const burnishedGoldMat = track(
      new THREE.MeshStandardMaterial({
        color: '#e0a92b',
        metalness: 0.85,
        roughness: 0.26,
        envMapIntensity: 1.35,
      })
    );
    const bronzeMat = track(
      new THREE.MeshStandardMaterial({
        color: '#cc823b',
        metalness: 0.82,
        roughness: 0.24,
        envMapIntensity: 1.45,
      })
    );
    const darkBronzeMat = track(
      new THREE.MeshStandardMaterial({
        color: '#6e421b',
        metalness: 0.74,
        roughness: 0.38,
        envMapIntensity: 1.2,
      })
    );
    const acaciaMat = track(
      new THREE.MeshStandardMaterial({
        color: '#7d4b26',
        roughness: 0.68,
        metalness: 0.08,
      })
    );
    const stoneTabletsMat = track(
      new THREE.MeshStandardMaterial({
        map: track(createTabletsTexture()),
        roughness: 0.78,
        metalness: 0.04,
      })
    );
    const glowSpriteTex = track(createSoftGlowSprite());

    // Root Group for the Selected Detailed Floating Artifact
    const modelGroup = new THREE.Group();
    scene.add(modelGroup);

    const animatedLights: THREE.PointLight[] = [];
    const flameSprites: Array<{ sprite: THREE.Sprite; basePos: THREE.Vector3; phase: number }> = [];

    // ========================================================================
    // BUILD HIGH-DETAIL FLOATING MODEL BASED ON SELECTED ARTIFACT
    // ========================================================================
    // BUILD HIGH-DETAIL MODEL BASED ON SELECTED ARTIFACT
    // ========================================================================
    if (selectedStudioItem === 'ark') {
      // 1. Sculpted Lathe Feet & Stepped Base Molding
      const footProfile = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.13, 0),
        new THREE.Vector2(0.1, 0.08),
        new THREE.Vector2(0.15, 0.18),
        new THREE.Vector2(0.12, 0.28),
      ];
      const footGeo = track(new THREE.LatheGeometry(footProfile, 18));
      for (const fx of [-1.22, 1.22]) {
        for (const fz of [-0.74, 0.74]) {
          const foot = new THREE.Mesh(footGeo, burnishedGoldMat);
          foot.position.set(fx, 0.02, fz);
          foot.castShadow = true;
          modelGroup.add(foot);
        }
      }

      const lowerPlinth = new THREE.Mesh(
        track(new THREE.BoxGeometry(2.76, 0.12, 1.76)),
        burnishedGoldMat
      );
      lowerPlinth.position.y = 0.32;
      lowerPlinth.castShadow = true;
      modelGroup.add(lowerPlinth);

      const upperBaseStep = new THREE.Mesh(
        track(new THREE.BoxGeometry(2.66, 0.08, 1.66)),
        goldMat
      );
      upperBaseStep.position.y = 0.41;
      modelGroup.add(upperBaseStep);

      // 2. Cutaway Chest Walls with Embossed Side Reliefs & Corner Pilasters
      const backWall = new THREE.Mesh(track(new THREE.BoxGeometry(2.62, 1.12, 0.12)), goldMat);
      backWall.position.set(0, 0.98, -0.76);
      backWall.castShadow = true;
      modelGroup.add(backWall);

      const sideWallGeo = track(new THREE.BoxGeometry(0.12, 1.12, 1.62));
      const reliefMedallionGeo = track(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 20));
      for (const sx of [-1.25, 1.25]) {
        const sw = new THREE.Mesh(sideWallGeo, goldMat);
        sw.position.set(sx, 0.98, 0);
        sw.castShadow = true;
        modelGroup.add(sw);

        // Side recessed frame + embossed circular botanical medallion
        const reliefFrame = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.05, 0.78, 1.12)),
          burnishedGoldMat
        );
        reliefFrame.position.set(sx + Math.sign(sx) * 0.045, 0.98, 0);
        modelGroup.add(reliefFrame);

        const medallion = new THREE.Mesh(reliefMedallionGeo, goldMat);
        medallion.rotation.z = Math.PI / 2;
        medallion.position.set(sx + Math.sign(sx) * 0.075, 0.98, 0);
        modelGroup.add(medallion);
      }

      // Corner Fluted Gold Pilasters
      const cornerPilasterGeo = track(new THREE.CylinderGeometry(0.075, 0.075, 1.16, 12));
      for (const cx of [-1.28, 1.28]) {
        for (const cz of [-0.79, 0.79]) {
          const pilaster = new THREE.Mesh(cornerPilasterGeo, burnishedGoldMat);
          pilaster.position.set(cx, 0.98, cz);
          modelGroup.add(pilaster);
        }
      }

      // Partial Front Framing Panels so Cutaway Window reveals the Sacred Interior
      const frontPillarFrameGeo = track(new THREE.BoxGeometry(0.54, 1.12, 0.12));
      for (const fx of [-0.98, 0.98]) {
        const fp = new THREE.Mesh(frontPillarFrameGeo, goldMat);
        fp.position.set(fx, 0.98, 0.76);
        fp.castShadow = true;
        modelGroup.add(fp);

        const frontTrim = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.32, 0.76, 0.05)),
          burnishedGoldMat
        );
        frontTrim.position.set(fx, 0.98, 0.81);
        modelGroup.add(frontTrim);
      }

      // Interior Acacia & Gold Floor
      const innerFloor = new THREE.Mesh(track(new THREE.BoxGeometry(2.42, 0.08, 1.44)), acaciaMat);
      innerFloor.position.set(0, 0.45, 0);
      modelGroup.add(innerFloor);

      // 3. Three Sacred Interior Relics (Hebrews 9:4)
      // A) Two Stone Tablets of the Ten Commandments
      const tabletGeo = track(new THREE.BoxGeometry(0.42, 0.74, 0.09));
      const tabletTopGeo = track(new THREE.CylinderGeometry(0.21, 0.21, 0.09, 16));
      for (const tx of [-0.36, 0.08]) {
        const tabletGroup = new THREE.Group();
        tabletGroup.position.set(tx, 0.87, -0.1);
        tabletGroup.rotation.x = -0.16;

        const body = new THREE.Mesh(tabletGeo, stoneTabletsMat);
        body.castShadow = true;
        tabletGroup.add(body);

        const arch = new THREE.Mesh(tabletTopGeo, stoneTabletsMat);
        arch.rotation.x = Math.PI / 2;
        arch.position.y = 0.37;
        tabletGroup.add(arch);

        modelGroup.add(tabletGroup);
      }

      // B) Aaron's Budding Almond Rod
      const rodMesh = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.024, 0.032, 1.05, 10)),
        acaciaMat
      );
      rodMesh.rotation.z = Math.PI / 2 - 0.05;
      rodMesh.position.set(0.1, 0.52, 0.32);
      modelGroup.add(rodMesh);

      const blossomMat = track(
        new THREE.MeshStandardMaterial({ color: '#fff3f6', roughness: 0.45 })
      );
      const blossomGeo = track(new THREE.SphereGeometry(0.038, 8, 8));
      for (let b = 0; b < 7; b++) {
        const blossom = new THREE.Mesh(blossomGeo, blossomMat);
        blossom.position.set(0.32 + b * 0.045, 0.55 + Math.sin(b * 1.4) * 0.03, 0.34);
        modelGroup.add(blossom);
      }

      // C) Golden Jar of Manna (Lathe Urn)
      const jarProfile = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.14, 0),
        new THREE.Vector2(0.22, 0.16),
        new THREE.Vector2(0.24, 0.34),
        new THREE.Vector2(0.14, 0.48),
        new THREE.Vector2(0.19, 0.56),
        new THREE.Vector2(0.12, 0.62),
        new THREE.Vector2(0, 0.64),
      ];
      const mannaJar = new THREE.Mesh(
        track(new THREE.LatheGeometry(jarProfile, 22)),
        burnishedGoldMat
      );
      mannaJar.position.set(0.62, 0.49, 0.05);
      mannaJar.castShadow = true;
      modelGroup.add(mannaJar);

      // 4. Four Carrying Rings & Gold-Overlaid Acacia Poles
      const ringGeo = track(new THREE.TorusGeometry(0.14, 0.032, 10, 20));
      const poleGeo = track(new THREE.CylinderGeometry(0.058, 0.058, 4.7, 14));
      const poleTipGeo = track(new THREE.SphereGeometry(0.072, 12, 12));
      for (const pz of [-0.88, 0.88]) {
        const pole = new THREE.Mesh(poleGeo, goldMat);
        pole.rotation.z = Math.PI / 2;
        pole.position.set(0, 0.72, pz);
        pole.castShadow = true;
        modelGroup.add(pole);

        for (const endX of [-2.35, 2.35]) {
          const tip = new THREE.Mesh(poleTipGeo, burnishedGoldMat);
          tip.position.set(endX, 0.72, pz);
          modelGroup.add(tip);
        }

        for (const rx of [-1.22, 1.22]) {
          const ring = new THREE.Mesh(ringGeo, burnishedGoldMat);
          ring.position.set(rx, 0.72, pz);
          modelGroup.add(ring);
        }
      }

      // 5. Crown Molding & Solid Gold Mercy Seat (Kapporet) with Scalloped Rim
      const arkCrown = new THREE.Mesh(
        track(new THREE.BoxGeometry(2.82, 0.12, 1.82)),
        burnishedGoldMat
      );
      arkCrown.position.y = 1.56;
      arkCrown.castShadow = true;
      modelGroup.add(arkCrown);

      const mercySeat = new THREE.Mesh(track(new THREE.BoxGeometry(2.7, 0.12, 1.7)), goldMat);
      mercySeat.position.y = 1.68;
      mercySeat.castShadow = true;
      modelGroup.add(mercySeat);

      // Scalloped Golden Crown Crest around Mercy Seat Perimeter
      const scallopGeo = track(new THREE.ConeGeometry(0.048, 0.09, 8));
      for (let i = 0; i <= 16; i++) {
        const sx = -1.32 + (i / 16) * 2.64;
        for (const sz of [-0.83, 0.83]) {
          const crest = new THREE.Mesh(scallopGeo, goldMat);
          crest.position.set(sx, 1.78, sz);
          modelGroup.add(crest);
        }
      }
      for (let j = 1; j < 10; j++) {
        const sz = -0.83 + (j / 10) * 1.66;
        for (const sx of [-1.32, 1.32]) {
          const crest = new THREE.Mesh(scallopGeo, goldMat);
          crest.position.set(sx, 1.78, sz);
          modelGroup.add(crest);
        }
      }

      // 6. Sculpted Kneeling Golden Cherubim with Gracefully Curved Feathered Wings
      // Create an organic, curved angel wing silhouette via Shape + ExtrudeGeometry
      const createAngelWingGeometry = (scaleFactor: number, depth: number): THREE.ExtrudeGeometry => {
        const shape = new THREE.Shape();
        shape.moveTo(0, 0);
        // Upper leading arch curving up and forward over the Mercy Seat
        shape.bezierCurveTo(
          0.18 * scaleFactor,
          0.42 * scaleFactor,
          0.56 * scaleFactor,
          0.74 * scaleFactor,
          0.98 * scaleFactor,
          0.66 * scaleFactor
        );
        // Primary feather tips curving downward
        shape.bezierCurveTo(
          0.86 * scaleFactor,
          0.48 * scaleFactor,
          0.72 * scaleFactor,
          0.34 * scaleFactor,
          0.56 * scaleFactor,
          0.26 * scaleFactor
        );
        // Secondary inner feather curve back to shoulder
        shape.bezierCurveTo(
          0.42 * scaleFactor,
          0.16 * scaleFactor,
          0.24 * scaleFactor,
          0.04 * scaleFactor,
          0.08 * scaleFactor,
          -0.06 * scaleFactor
        );
        shape.closePath();

        return track(
          new THREE.ExtrudeGeometry(shape, {
            depth,
            bevelEnabled: true,
            bevelSegments: 3,
            steps: 1,
            bevelSize: 0.012,
            bevelThickness: 0.012,
          })
        );
      };

      const outerWingGeo = createAngelWingGeometry(1.02, 0.026);
      const innerWingGeo = createAngelWingGeometry(0.84, 0.022);
      const plumeTipGeo = track(new THREE.ConeGeometry(0.024, 0.24, 8));

      const upperArmGeo = track(new THREE.CylinderGeometry(0.044, 0.038, 0.26, 12));
      const forearmGeo = track(new THREE.CylinderGeometry(0.036, 0.032, 0.24, 12));

      for (const side of [-1, 1]) {
        const cherub = new THREE.Group();
        cherub.position.set(side * 0.84, 1.74, 0);

        // Kneeling Legs & Bent Knees resting on the Mercy Seat
        const kneeBase = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.38, 0.16, 0.34)),
          burnishedGoldMat
        );
        kneeBase.position.set(-side * 0.06, 0.08, 0);
        cherub.add(kneeBase);

        // Draped Lower Tunic / Skirt
        const skirt = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.14, 0.23, 0.36, 18)),
          goldMat
        );
        skirt.position.set(side * 0.02, 0.28, 0);
        cherub.add(skirt);

        // Golden Sash Belt
        const belt = new THREE.Mesh(
          track(new THREE.TorusGeometry(0.14, 0.022, 10, 20)),
          burnishedGoldMat
        );
        belt.rotation.x = Math.PI / 2;
        belt.position.set(side * 0.01, 0.45, 0);
        cherub.add(belt);

        // Sculpted Upper Torso & Shoulders
        const torso = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.15, 0.13, 0.36, 18)),
          goldMat
        );
        torso.position.set(-side * 0.02, 0.62, 0);
        torso.rotation.z = side * 0.16;
        cherub.add(torso);

        const shoulders = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.155, 16, 12)),
          goldMat
        );
        shoulders.scale.set(0.85, 0.65, 1.25);
        shoulders.position.set(-side * 0.05, 0.77, 0);
        cherub.add(shoulders);

        // Neck & Bowed Head looking toward the Mercy Seat
        const neck = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.048, 0.058, 0.1, 12)),
          goldMat
        );
        neck.position.set(-side * 0.08, 0.85, 0);
        cherub.add(neck);

        const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.125, 18, 18)), goldMat);
        head.position.set(-side * 0.13, 0.96, 0);
        cherub.add(head);

        // Flowing Sculpted Hair & Crown Fillet
        const hairBack = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.132, 16, 16)),
          burnishedGoldMat
        );
        hairBack.scale.set(1.05, 1.15, 1.05);
        hairBack.position.set(-side * 0.09, 0.96, 0);
        cherub.add(hairBack);

        const crownFillet = new THREE.Mesh(
          track(new THREE.TorusGeometry(0.115, 0.018, 8, 20)),
          goldMat
        );
        crownFillet.rotation.x = Math.PI / 2 + side * 0.25;
        crownFillet.position.set(-side * 0.13, 1.02, 0);
        cherub.add(crownFillet);

        // Articulated Arms & Hands Folded in Prayer/Reverence
        for (const az of [-0.14, 0.14]) {
          const upperArm = new THREE.Mesh(upperArmGeo, goldMat);
          upperArm.position.set(-side * 0.11, 0.68, az);
          upperArm.rotation.z = side * 0.55;
          cherub.add(upperArm);

          const forearm = new THREE.Mesh(forearmGeo, burnishedGoldMat);
          forearm.position.set(-side * 0.22, 0.62, az * 0.55);
          forearm.rotation.z = side * 1.25;
          forearm.rotation.y = Math.sign(az) * 0.35;
          cherub.add(forearm);
        }

        // Pair of Curved, Layered Feathered Angel Wings Arching Over the Mercy Seat
        for (const wingSide of [-1, 1]) {
          const wingPivot = new THREE.Group();
          wingPivot.position.set(side * 0.04, 0.74, wingSide * 0.11);
          // Fan the pair of wings slightly outward in Z for graceful 3D depth
          wingPivot.rotation.y = side * wingSide * 0.18;

          const primaryWing = new THREE.Mesh(outerWingGeo, goldMat);
          primaryWing.position.z = -0.013;
          if (side === 1) {
            primaryWing.scale.x = -1;
          }
          wingPivot.add(primaryWing);

          // Secondary layered feather covert overlapping the primary wing
          const secondaryWing = new THREE.Mesh(innerWingGeo, burnishedGoldMat);
          secondaryWing.position.set(-side * 0.02, -0.02, wingSide * 0.016 - 0.011);
          if (side === 1) {
            secondaryWing.scale.x = -1;
          }
          wingPivot.add(secondaryWing);

          // Individual sculpted feather tips along the outer trailing edge
          for (let f = 0; f < 6; f++) {
            const t = f / 5;
            const plume = new THREE.Mesh(
              plumeTipGeo,
              f % 2 === 0 ? goldMat : burnishedGoldMat
            );
            plume.position.set(
              -side * (0.46 + t * 0.48),
              0.22 + t * 0.42,
              0
            );
            plume.rotation.z = side * (1.1 + t * 0.35);
            wingPivot.add(plume);
          }

          cherub.add(wingPivot);
        }

        modelGroup.add(cherub);
      }
    } else if (selectedStudioItem === 'menorah') {
      // High-Detail Golden Menorah with Almond Knops, Calyxes & Blossoms
      const basePoints = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.74, 0),
        new THREE.Vector2(0.68, 0.1),
        new THREE.Vector2(0.5, 0.2),
        new THREE.Vector2(0.32, 0.32),
        new THREE.Vector2(0.18, 0.44),
        new THREE.Vector2(0.11, 0.54),
      ];
      const base = new THREE.Mesh(track(new THREE.LatheGeometry(basePoints, 28)), goldMat);
      base.castShadow = true;
      modelGroup.add(base);

      const mainStem = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.065, 0.1, 2.55, 18)),
        goldMat
      );
      mainStem.position.y = 1.68;
      mainStem.castShadow = true;
      modelGroup.add(mainStem);

      // Almond Knops & Calyx Petals along Central Shaft
      const knopGeo = track(new THREE.SphereGeometry(0.11, 16, 16));
      const calyxGeo = track(new THREE.ConeGeometry(0.14, 0.14, 12, 1, true));
      for (const ky of [0.85, 1.35, 1.85, 2.35]) {
        const knop = new THREE.Mesh(knopGeo, burnishedGoldMat);
        knop.scale.set(1.1, 1.35, 1.1);
        knop.position.y = ky;
        modelGroup.add(knop);

        const calyx = new THREE.Mesh(calyxGeo, goldMat);
        calyx.rotation.x = Math.PI;
        calyx.position.y = ky + 0.08;
        modelGroup.add(calyx);
      }

      // Three Concentric Curved Pairs of Branches
      const branchRadii = [0.42, 0.78, 1.14];
      const branchOrigins = [1.85, 1.35, 0.85];
      branchRadii.forEach((rad, idx) => {
        const originY = branchOrigins[idx];
        const arc = new THREE.Mesh(
          track(new THREE.TorusGeometry(rad, 0.048, 14, 36, Math.PI)),
          goldMat
        );
        arc.rotation.z = Math.PI;
        arc.position.y = originY;
        arc.castShadow = true;
        modelGroup.add(arc);

        const vertHeight = 2.92 - originY;
        const vertGeo = track(new THREE.CylinderGeometry(0.045, 0.048, vertHeight, 14));
        for (const side of [-1, 1]) {
          const ext = new THREE.Mesh(vertGeo, goldMat);
          ext.position.set(side * rad, originY + vertHeight / 2, 0);
          modelGroup.add(ext);

          // Three sets of almond blossoms along each side branch (Exodus 25:33)
          [0.25, 0.55, 0.82].forEach((frac) => {
            const bKnop = new THREE.Mesh(knopGeo, burnishedGoldMat);
            bKnop.scale.set(0.78, 1.05, 0.78);
            bKnop.position.set(side * rad, originY + vertHeight * frac, 0);
            modelGroup.add(bKnop);
          });
        }
      });

      // Seven Oil Lamps & Flames
      const lampOffsets = [-1.14, -0.78, -0.42, 0, 0.42, 0.78, 1.14];
      const cupGeo = track(new THREE.CylinderGeometry(0.12, 0.06, 0.16, 16));
      const flameMat = track(
        new THREE.SpriteMaterial({
          map: glowSpriteTex,
          color: '#ffe280',
          blending: THREE.AdditiveBlending,
        })
      );
      lampOffsets.forEach((lx, i) => {
        const cup = new THREE.Mesh(cupGeo, goldMat);
        cup.position.set(lx, 2.98, 0);
        modelGroup.add(cup);

        const sp = new THREE.Sprite(flameMat);
        sp.scale.set(0.45, 0.62, 1);
        sp.position.set(lx, 3.22, 0);
        modelGroup.add(sp);
        flameSprites.push({ sprite: sp, basePos: sp.position.clone(), phase: i * 1.1 });
      });

      const menorahGlow = new THREE.PointLight('#ffd87a', 3.8, 11);
      menorahGlow.position.set(0, 3.3, 0.5);
      modelGroup.add(menorahGlow);
      animatedLights.push(menorahGlow);
    } else if (selectedStudioItem === 'table') {
      // High-Detail Table of Showbread
      const tabletop = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 0.14, 2.5)), goldMat);
      tabletop.position.y = 1.42;
      tabletop.castShadow = true;
      modelGroup.add(tabletop);

      // Handbreadth Border Frame & Double Crown Molding
      const frame = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.34, 0.24, 2.42)),
        burnishedGoldMat
      );
      frame.position.y = 1.24;
      modelGroup.add(frame);

      const upperCrown = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.48, 0.08, 2.58)),
        burnishedGoldMat
      );
      upperCrown.position.y = 1.51;
      modelGroup.add(upperCrown);

      const lowerCrown = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.42, 0.07, 2.52)),
        burnishedGoldMat
      );
      lowerCrown.position.y = 1.12;
      modelGroup.add(lowerCrown);

      // Four Legs, Rings & Carrying Staves
      const legGeo = track(new THREE.BoxGeometry(0.14, 1.38, 0.14));
      const ringGeo = track(new THREE.TorusGeometry(0.11, 0.025, 8, 16));
      for (const lx of [-0.56, 0.56]) {
        for (const lz of [-1.08, 1.08]) {
          const leg = new THREE.Mesh(legGeo, goldMat);
          leg.position.set(lx, 0.69, lz);
          leg.castShadow = true;
          modelGroup.add(leg);

          const ring = new THREE.Mesh(ringGeo, burnishedGoldMat);
          ring.rotation.y = Math.PI / 2;
          ring.position.set(lx + Math.sign(lx) * 0.11, 0.55, lz);
          modelGroup.add(ring);
        }
      }

      const poleGeo = track(new THREE.CylinderGeometry(0.045, 0.045, 3.6, 12));
      for (const px of [-0.68, 0.68]) {
        const pole = new THREE.Mesh(poleGeo, goldMat);
        pole.rotation.x = Math.PI / 2;
        pole.position.set(px, 0.55, 0);
        modelGroup.add(pole);
      }

      // 12 Loaves of Showbread in Two Stacks of Six + Golden Frankincense Bowls
      const breadMat = track(
        new THREE.MeshStandardMaterial({ color: '#d99e4e', roughness: 0.72 })
      );
      const loafGeo = track(new THREE.CylinderGeometry(0.36, 0.38, 0.085, 20));
      const bowlGeo = track(new THREE.CylinderGeometry(0.18, 0.1, 0.14, 16));
      const incensePileMat = track(
        new THREE.MeshStandardMaterial({ color: '#fff7e0', roughness: 0.5 })
      );
      for (const sz of [-0.58, 0.58]) {
        for (let s = 0; s < 6; s++) {
          const loaf = new THREE.Mesh(loafGeo, breadMat);
          loaf.position.set(0, 1.59 + s * 0.09, sz);
          loaf.castShadow = true;
          modelGroup.add(loaf);
        }
        const bowl = new THREE.Mesh(bowlGeo, goldMat);
        bowl.position.set(0, 2.18, sz);
        modelGroup.add(bowl);

        const pile = new THREE.Mesh(track(new THREE.SphereGeometry(0.12, 12, 10)), incensePileMat);
        pile.scale.set(1, 0.55, 1);
        pile.position.set(0, 2.25, sz);
        modelGroup.add(pile);
      }
    } else if (selectedStudioItem === 'incense') {
      // High-Detail Golden Altar of Incense
      const plinth = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.36, 0.16, 1.36)),
        burnishedGoldMat
      );
      plinth.position.y = 0.08;
      modelGroup.add(plinth);

      const body = new THREE.Mesh(track(new THREE.BoxGeometry(1.18, 2.05, 1.18)), goldMat);
      body.position.y = 1.12;
      body.castShadow = true;
      modelGroup.add(body);

      const crown = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.34, 0.16, 1.34)),
        burnishedGoldMat
      );
      crown.position.y = 2.16;
      modelGroup.add(crown);

      // Four Corner Horns
      const hornGeo = track(new THREE.ConeGeometry(0.09, 0.36, 10));
      for (const hx of [-0.56, 0.56]) {
        for (const hz of [-0.56, 0.56]) {
          const horn = new THREE.Mesh(hornGeo, goldMat);
          horn.position.set(hx, 2.38, hz);
          horn.rotation.z = -Math.sign(hx) * 0.2;
          horn.rotation.x = Math.sign(hz) * 0.2;
          modelGroup.add(horn);
        }
      }

      // Rings & Carrying Poles
      const ringGeo = track(new THREE.TorusGeometry(0.11, 0.025, 8, 16));
      const poleGeo = track(new THREE.CylinderGeometry(0.045, 0.045, 2.9, 12));
      for (const pz of [-0.66, 0.66]) {
        const pole = new THREE.Mesh(poleGeo, goldMat);
        pole.rotation.z = Math.PI / 2;
        pole.position.set(0, 1.55, pz);
        modelGroup.add(pole);

        for (const rx of [-0.45, 0.45]) {
          const ring = new THREE.Mesh(ringGeo, burnishedGoldMat);
          ring.position.set(rx, 1.55, pz);
          modelGroup.add(ring);
        }
      }

      // Golden Censer Bowl & Ascending Incense Smoke
      const censer = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.32, 0.22, 0.16, 16)),
        burnishedGoldMat
      );
      censer.position.y = 2.28;
      modelGroup.add(censer);

      const coals = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 14)),
        track(new THREE.MeshBasicMaterial({ color: '#ff6611' }))
      );
      coals.position.y = 2.35;
      modelGroup.add(coals);

      const smokeMat = track(
        new THREE.SpriteMaterial({
          map: glowSpriteTex,
          color: '#fff6e5',
          blending: THREE.AdditiveBlending,
          transparent: true,
          opacity: 0.36,
        })
      );
      for (let i = 0; i < 10; i++) {
        const sp = new THREE.Sprite(smokeMat);
        sp.position.set(0, 2.5 + i * 0.26, 0);
        sp.scale.set(0.45 + i * 0.12, 0.55 + i * 0.14, 1);
        modelGroup.add(sp);
        flameSprites.push({ sprite: sp, basePos: sp.position.clone(), phase: i * 0.7 });
      }
    } else if (selectedStudioItem === 'altar') {
      // High-Detail Altar of Burnt Offering
      const baseStep = new THREE.Mesh(
        track(new THREE.BoxGeometry(3.4, 0.22, 3.4)),
        darkBronzeMat
      );
      baseStep.position.y = 0.11;
      modelGroup.add(baseStep);

      const altarBox = new THREE.Mesh(track(new THREE.BoxGeometry(2.85, 2.15, 2.85)), bronzeMat);
      altarBox.position.y = 1.28;
      altarBox.castShadow = true;
      modelGroup.add(altarBox);

      // Midway Projecting Ledge & Exodus 27:4 Woven Bronze Latticework Grating
      const ledge = new THREE.Mesh(track(new THREE.BoxGeometry(3.25, 0.18, 3.25)), darkBronzeMat);
      ledge.position.y = 1.45;
      modelGroup.add(ledge);

      const grateBarX = track(new THREE.CylinderGeometry(0.022, 0.022, 2.36, 8));
      for (let g = -4; g <= 4; g++) {
        const bx = new THREE.Mesh(grateBarX, darkBronzeMat);
        bx.rotation.z = Math.PI / 2;
        bx.position.set(0, 2.39, g * 0.27);
        modelGroup.add(bx);
        const bz = new THREE.Mesh(grateBarX, darkBronzeMat);
        bz.rotation.x = Math.PI / 2;
        bz.position.set(g * 0.27, 2.41, 0);
        modelGroup.add(bz);
      }

      // Charred Acacia Firewood Logs & Bronze Ash-Pan Utensil (Exod 27:3)
      const logGeo = track(new THREE.CylinderGeometry(0.075, 0.085, 1.35, 10));
      for (let l = 0; l < 4; l++) {
        const log = new THREE.Mesh(logGeo, acaciaMat);
        log.rotation.z = Math.PI / 2;
        log.rotation.y = (l * Math.PI) / 4 + 0.3;
        log.position.set(0, 2.46 + (l % 2) * 0.07, 0);
        modelGroup.add(log);
      }
      const ashPan = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.18, 0.16, 14)), bronzeMat);
      ashPan.position.set(1.88, 0.19, 1.25);
      modelGroup.add(ashPan);

      // Four Bronze Horns
      const hornGeo = track(new THREE.ConeGeometry(0.18, 0.58, 10));
      for (const hx of [-1.32, 1.32]) {
        for (const hz of [-1.32, 1.32]) {
          const horn = new THREE.Mesh(hornGeo, bronzeMat);
          horn.position.set(hx, 2.58, hz);
          horn.rotation.z = -Math.sign(hx) * 0.22;
          horn.rotation.x = Math.sign(hz) * 0.22;
          modelGroup.add(horn);
        }
      }

      // Rings & Carrying Poles
      const ringGeo = track(new THREE.TorusGeometry(0.15, 0.035, 8, 16));
      const poleGeo = track(new THREE.CylinderGeometry(0.065, 0.065, 5.4, 12));
      for (const pz of [-1.68, 1.68]) {
        const pole = new THREE.Mesh(poleGeo, bronzeMat);
        pole.rotation.z = Math.PI / 2;
        pole.position.set(0, 1.45, pz);
        modelGroup.add(pole);

        for (const rx of [-1.1, 1.1]) {
          const ring = new THREE.Mesh(ringGeo, darkBronzeMat);
          ring.position.set(rx, 1.45, pz);
          modelGroup.add(ring);
        }
      }

      // Glowing Hearth & Animated Flames
      const hearth = new THREE.Mesh(
        track(new THREE.BoxGeometry(2.3, 0.14, 2.3)),
        track(new THREE.MeshBasicMaterial({ color: '#ff4d00' }))
      );
      hearth.position.y = 2.34;
      modelGroup.add(hearth);

      const fireMat = track(
        new THREE.SpriteMaterial({
          map: glowSpriteTex,
          color: '#ff9626',
          blending: THREE.AdditiveBlending,
        })
      );
      for (let i = 0; i < 10; i++) {
        const sp = new THREE.Sprite(fireMat);
        const angle = (i / 10) * Math.PI * 2;
        sp.position.set(Math.cos(angle) * 0.55, 2.55 + (i % 3) * 0.22, Math.sin(angle) * 0.55);
        sp.scale.set(0.85, 1.15, 1);
        modelGroup.add(sp);
        flameSprites.push({ sprite: sp, basePos: sp.position.clone(), phase: i * 0.9 });
      }

      const altarLight = new THREE.PointLight('#ff8822', 3.8, 12);
      altarLight.position.set(0, 3.1, 0);
      modelGroup.add(altarLight);
      animatedLights.push(altarLight);
    } else if (selectedStudioItem === 'laver') {
      // High-Detail Polished Bronze Laver (Lathe Profile)
      const laverProfile = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(1.15, 0),
        new THREE.Vector2(1.05, 0.22),
        new THREE.Vector2(0.75, 0.42),
        new THREE.Vector2(0.45, 0.85),
        new THREE.Vector2(0.55, 1.25),
        new THREE.Vector2(0.38, 1.48),
        new THREE.Vector2(1.25, 1.85),
        new THREE.Vector2(1.68, 2.35),
        new THREE.Vector2(1.75, 2.52),
        new THREE.Vector2(1.62, 2.52),
        new THREE.Vector2(1.18, 2.02),
        new THREE.Vector2(0, 1.92),
      ];
      const laverMesh = new THREE.Mesh(
        track(new THREE.LatheGeometry(laverProfile, 32)),
        bronzeMat
      );
      laverMesh.castShadow = true;
      modelGroup.add(laverMesh);

      const waterSurface = new THREE.Mesh(
        track(new THREE.CircleGeometry(1.58, 32)),
        track(
          new THREE.MeshStandardMaterial({
            color: '#4ea1bd',
            metalness: 0.35,
            roughness: 0.1,
          })
        )
      );
      waterSurface.rotation.x = -Math.PI / 2;
      waterSurface.position.y = 2.42;
      modelGroup.add(waterSurface);

      // Exodus 38:8 Polished Mirror-Bronze Medallions, Concentric Water Ripples & Twin Handles
      const mirrorBronzeMat = track(
        new THREE.MeshStandardMaterial({ color: '#f3c178', metalness: 0.96, roughness: 0.06, envMapIntensity: 1.9 })
      );
      const mirrorDiskGeo = track(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 20));
      for (let m = 0; m < 8; m++) {
        const ang = (m / 8) * Math.PI * 2;
        const disk = new THREE.Mesh(mirrorDiskGeo, mirrorBronzeMat);
        disk.position.set(Math.cos(ang) * 1.48, 2.18, Math.sin(ang) * 1.48);
        disk.lookAt(Math.cos(ang) * 3, 2.28, Math.sin(ang) * 3);
        disk.rotateX(Math.PI / 2);
        modelGroup.add(disk);
      }
      const handleGeo = track(new THREE.TorusGeometry(0.22, 0.04, 10, 22));
      for (const hx of [-1.74, 1.74]) {
        const hdl = new THREE.Mesh(handleGeo, darkBronzeMat);
        hdl.position.set(hx, 2.32, 0);
        hdl.rotation.y = Math.PI / 2;
        modelGroup.add(hdl);
      }
      const rippleMat = track(
        new THREE.MeshBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.35 })
      );
      for (const rr of [0.42, 0.86, 1.28]) {
        const ring = new THREE.Mesh(track(new THREE.RingGeometry(rr - 0.025, rr, 36)), rippleMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 2.428;
        modelGroup.add(ring);
      }
    }

    // ========================================================================
    // STUDIO ORBIT / ZOOM CONTROLS & ANIMATION LOOP
    // ========================================================================
    const target = new THREE.Vector3(0, 1.35, 0);
    const spherical = new THREE.Spherical().setFromVector3(camera.position.clone().sub(target));

    let isDragging = false;
    let prevPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      prevPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - prevPos.x;
      const dy = e.clientY - prevPos.y;
      prevPos = { x: e.clientX, y: e.clientY };

      spherical.theta -= dx * 0.008;
      spherical.phi = THREE.MathUtils.clamp(spherical.phi - dy * 0.008, 0.18, Math.PI / 2 - 0.05);
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      spherical.radius = THREE.MathUtils.clamp(spherical.radius * (1 + e.deltaY * 0.001), 2.4, 11);
    };

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };

    const domElem = renderer.domElement;
    domElem.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    domElem.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', onResize);

    let animId = 0;
    let lastStudioMs = 0;
    let lastPinSig = '';
    const clock = new THREE.Clock();

    const animateStudio = (nowMs = 0) => {
      animId = requestAnimationFrame(animateStudio);
      if (document.hidden) return;
      const perf = document.documentElement.dataset.perfMode || 'balanced';
      const minInterval = perf === 'eco' ? 66 : perf === 'ultra' ? 16 : 33;
      if (nowMs && !isDragging && nowMs - lastStudioMs < minInterval) return;
      lastStudioMs = nowMs;
      const elapsed = clock.getElapsedTime();

      if (studioAutoRotate && !isDragging) {
        spherical.theta += 0.0035;
      }

      const offset = new THREE.Vector3().setFromSpherical(spherical);
      camera.position.copy(target).add(offset);
      camera.lookAt(target);

      animatedLights.forEach((lt) => {
        lt.intensity = 3.4 + Math.sin(elapsed * 9) * 0.45;
      });

      flameSprites.forEach((fs) => {
        fs.sprite.position.y = fs.basePos.y + Math.sin(elapsed * 4 + fs.phase) * 0.04;
      });

      // Project 3D Callout Pins
      if (container) {
        const w = container.clientWidth;
        const h = container.clientHeight;
        const projected = currentSpec.callouts.map((c) => {
          const v = c.pos.clone().project(camera);
          const inFront = v.z < 1;
          const x = (v.x * 0.5 + 0.5) * w;
          const y = (-v.y * 0.5 + 0.5) * h;
          return {
            id: c.id,
            label: c.label,
            x,
            y,
            visible: inFront && x > 24 && x < w - 24 && y > 24 && y < h - 24,
          };
        });
        const sig = projected.map((p) => `${p.visible ? 1 : 0}:${Math.round(p.x / 2)}:${Math.round(p.y / 2)}`).join('|');
        if (sig !== lastPinSig) {
          lastPinSig = sig;
          setStudioCalloutPins(projected);
        }
      }

      renderer.render(scene, camera);
    };

    animateStudio();

    return () => {
      cancelAnimationFrame(animId);
      domElem.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      domElem.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      scene.traverse((obj: any) => {
        obj.geometry?.dispose?.();
        if (Array.isArray(obj.material)) obj.material.forEach((m: any) => m?.dispose?.());
        else obj.material?.dispose?.();
      });
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (container.contains(domElem)) {
        container.removeChild(domElem);
      }
    };
  }, [viewMode, themeMode, selectedStudioItem, studioAutoRotate]);

  const activeStudioSpec =
    STUDIO_ARTIFACTS.find((s) => s.id === selectedStudioItem) || STUDIO_ARTIFACTS[0];

  return (
    <div
      className={`relative w-full h-full min-h-[540px] overflow-hidden select-none font-sans transition-colors duration-300 ${
        themeMode === 'night' ? 'bg-stone-950' : 'bg-amber-50'
      }`}
    >
      {/* ====================================================================
          VIEW 1: FULL TABERNACLE COMPOUND EXPLORER
      ==================================================================== */}
      {viewMode === 'tabernacle' && (
        <>
          {/* 3D WebGL Canvas Mount */}
          <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

          {/* Interactive 3D Floating Hotspot Pins */}
          {showHotspots &&
            hotspotPositions.map((pin) => {
              if (!pin.visible) return null;
              const isSelected = selectedArtifact?.id === pin.id;
              return (
                <button
                  key={pin.id}
                  onClick={() => {
                    const found = SACRED_ARTIFACTS.find((a) => a.id === pin.id);
                    if (found) handleSelectArtifact(found);
                  }}
                  style={{
                    transform: `translate3d(${pin.x}px, ${pin.y}px, 0) translate(-50%, -50%)`,
                  }}
                  className={`absolute top-0 left-0 z-10 group flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all duration-200 shadow-lg backdrop-blur-md border ${
                    isSelected
                      ? 'bg-amber-500 text-stone-950 border-amber-200 scale-110'
                      : themeMode === 'night'
                      ? 'bg-stone-950/80 text-amber-100 border-amber-400/50 hover:bg-amber-500 hover:text-stone-950 hover:scale-105'
                      : 'bg-amber-50/90 text-stone-900 border-amber-700/40 hover:bg-amber-500 hover:text-stone-950 hover:scale-105'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isSelected ? 'bg-stone-950' : 'bg-amber-500 animate-pulse'
                    }`}
                  />
                  <span className="whitespace-nowrap">{pin.name}</span>
                </button>
              );
            })}

          {/* Top Header Bar */}
          <header className="absolute top-0 left-0 right-0 z-20 p-4 pointer-events-none flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3">
            <div
              className={`pointer-events-auto backdrop-blur-md border rounded-2xl px-4 py-3 shadow-2xl max-w-md transition-colors ${
                themeMode === 'night'
                  ? 'bg-stone-950/85 border-amber-500/30 text-amber-50'
                  : 'bg-amber-50/90 border-amber-800/25 text-stone-900'
              }`}
            >
              <div
                className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-wider ${
                  themeMode === 'night' ? 'text-amber-400' : 'text-amber-800'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Exodus 25–40 • Wilderness of Sinai</span>
              </div>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight mt-0.5">
                The Tabernacle (Mishkan) 3D
              </h1>
              <p
                className={`text-xs mt-0.5 ${
                  themeMode === 'night' ? 'text-stone-300' : 'text-stone-600'
                }`}
              >
                Drag to orbit • Shift+Drag to pan • Scroll to zoom • Click pins to inspect
              </p>
            </div>

            {/* Right Quick Controls + Section Switcher */}
            <div
              className={`pointer-events-auto flex flex-wrap items-center gap-2 backdrop-blur-md border rounded-2xl p-2 shadow-2xl transition-colors ${
                themeMode === 'night'
                  ? 'bg-stone-950/85 border-amber-500/30'
                  : 'bg-amber-50/90 border-amber-800/25'
              }`}
            >
              {/* Primary Section Switcher */}
              <div
                className={`flex items-center rounded-xl p-1 border ${
                  themeMode === 'night'
                    ? 'bg-stone-900 border-stone-700/80'
                    : 'bg-amber-100/80 border-amber-800/20'
                }`}
              >
                <button
                  onClick={() => setViewMode('tabernacle')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 text-stone-950 shadow"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>{t3d.full}</span>
                </button>
                <button
                  onClick={() => {
                    setSelectedStudioItem('ark');
                    setActiveCallout(null);
                    setViewMode('studio');
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                    themeMode === 'night'
                      ? 'text-amber-200 hover:text-white'
                      : 'text-stone-800 hover:text-stone-950'
                  }`}
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>{t3d.objects}</span>
                </button>
              </div>

              {/* Day / Night Study Mode Toggle */}
              <button
                onClick={() => setThemeMode((prev) => (prev === 'day' ? 'night' : 'day'))}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition border ${
                  themeMode === 'night'
                    ? 'bg-indigo-950/90 text-amber-300 border-indigo-400/40 hover:bg-indigo-900'
                    : 'bg-amber-200/80 text-stone-900 border-amber-700/30 hover:bg-amber-300'
                }`}
                title="Switch between Daylight and Night Study (Pillar of Fire)"
              >
                {themeMode === 'night' ? (
                  <>
                    <Moon className="w-3.5 h-3.5 text-amber-300" />
                    <span>{t3d.night}</span>
                  </>
                ) : (
                  <>
                    <Sun className="w-3.5 h-3.5 text-amber-700" />
                    <span>{t3d.day}</span>
                  </>
                )}
              </button>

              <button
                onClick={() => setShowSanctuaryRoof((prev) => !prev)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition ${
                  showSanctuaryRoof
                    ? 'bg-amber-500 text-stone-950'
                    : themeMode === 'night'
                    ? 'bg-stone-800/90 text-amber-100 hover:bg-stone-700'
                    : 'bg-amber-100 text-stone-800 hover:bg-amber-200'
                }`}
                title="Toggle the 4-layer Sanctuary tent coverings"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{showSanctuaryRoof ? t3d.hideRoof : t3d.showRoof}</span>
              </button>

              <button
                onClick={() => setShowHotspots((prev) => !prev)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition ${
                  showHotspots
                    ? themeMode === 'night'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'bg-amber-500/25 text-amber-950 border border-amber-700/30'
                    : themeMode === 'night'
                    ? 'bg-stone-800/90 text-stone-300 hover:bg-stone-700'
                    : 'bg-amber-100 text-stone-600 hover:bg-amber-200'
                }`}
              >
                {showHotspots ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>{t3d.pins}</span>
              </button>

              <button
                onClick={() => setAutoOrbit((prev) => !prev)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition ${
                  autoOrbit
                    ? 'bg-amber-500 text-stone-950'
                    : themeMode === 'night'
                    ? 'bg-stone-800/90 text-stone-300 hover:bg-stone-700'
                    : 'bg-amber-100 text-stone-700 hover:bg-amber-200'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t3d.orbit}</span>
              </button>

              {/* Sun Elevation Control (Daylight mode) */}
              {themeMode === 'day' && (
                <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 bg-amber-100/80 rounded-xl border border-amber-800/20">
                  <Sun className="w-3.5 h-3.5 text-amber-700" />
                  <input
                    type="range"
                    min={10}
                    max={68}
                    value={sunElevation}
                    onChange={(e) => setSunElevation(Number(e.target.value))}
                    aria-label="Sun Elevation"
                    className="w-20 accent-amber-600 cursor-pointer"
                  />
                </div>
              )}
            </div>
          </header>

          {/* Selected Sacred Artifact Detail Drawer */}
          {selectedArtifact && (
            <aside
              className={`absolute right-4 top-24 bottom-24 z-30 w-[calc(100%-2rem)] sm:w-96 backdrop-blur-xl border rounded-2xl p-5 shadow-2xl flex flex-col justify-between overflow-y-auto transition-colors ${
                themeMode === 'night'
                  ? 'bg-stone-950/92 border-amber-500/40 text-stone-100'
                  : 'bg-amber-50/95 border-amber-800/30 text-stone-900'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                        themeMode === 'night'
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                          : 'bg-amber-500/20 text-amber-900 border-amber-700/30'
                      }`}
                    >
                      <Flame className="w-3 h-3" />
                      {selectedArtifact.zone}
                    </span>
                    <h2 className="text-xl font-bold mt-2">{selectedArtifact.name}</h2>
                    <p
                      className={`text-xs italic ${
                        themeMode === 'night' ? 'text-amber-300/90' : 'text-amber-800'
                      }`}
                    >
                      {selectedArtifact.hebrewName}
                    </p>
                  </div>
                  <button
                    onClick={() => setSelectedArtifact(null)}
                    className={`p-1.5 rounded-lg transition ${
                      themeMode === 'night'
                        ? 'bg-stone-800/80 text-stone-300 hover:text-white hover:bg-stone-700'
                        : 'bg-amber-200/70 text-stone-700 hover:bg-amber-300'
                    }`}
                    aria-label="Close details"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="mt-4 space-y-3 text-sm">
                  <div
                    className={`p-3 rounded-xl border ${
                      themeMode === 'night'
                        ? 'bg-stone-900/90 border-stone-800'
                        : 'bg-white/80 border-amber-800/15'
                    }`}
                  >
                    <div
                      className={`text-[11px] uppercase tracking-wider font-semibold ${
                        themeMode === 'night' ? 'text-amber-400' : 'text-amber-800'
                      }`}
                    >
                      Scripture Reference
                    </div>
                    <div className="font-medium mt-0.5">{selectedArtifact.scriptureRef}</div>
                  </div>

                  <div
                    className={`p-3 rounded-xl border ${
                      themeMode === 'night'
                        ? 'bg-stone-900/90 border-stone-800'
                        : 'bg-white/80 border-amber-800/15'
                    }`}
                  >
                    <div
                      className={`text-[11px] uppercase tracking-wider font-semibold ${
                        themeMode === 'night' ? 'text-amber-400' : 'text-amber-800'
                      }`}
                    >
                      Biblical Dimensions
                    </div>
                    <div className="mt-0.5">{selectedArtifact.dimensions}</div>
                  </div>

                  <div
                    className={`p-3 rounded-xl border ${
                      themeMode === 'night'
                        ? 'bg-stone-900/90 border-stone-800'
                        : 'bg-white/80 border-amber-800/15'
                    }`}
                  >
                    <div
                      className={`text-[11px] uppercase tracking-wider font-semibold ${
                        themeMode === 'night' ? 'text-amber-400' : 'text-amber-800'
                      }`}
                    >
                      Sacred Materials
                    </div>
                    <div className="mt-0.5">{selectedArtifact.materials}</div>
                  </div>

                  <p
                    className={`leading-relaxed text-xs sm:text-sm pt-1 ${
                      themeMode === 'night' ? 'text-stone-300' : 'text-stone-700'
                    }`}
                  >
                    {selectedArtifact.description}
                  </p>
                </div>
              </div>

              <div
                className={`pt-4 mt-4 border-t flex flex-col gap-2 ${
                  themeMode === 'night' ? 'border-stone-800' : 'border-amber-800/20'
                }`}
              >
                {STUDIO_ARTIFACTS.some((s) => s.id === selectedArtifact.id) && (
                  <button
                    onClick={() => {
                      setSelectedStudioItem(selectedArtifact.id as StudioArtifactKey);
                      setActiveCallout(null);
                      setViewMode('studio');
                    }}
                    className={`w-full py-2 px-3 rounded-xl border text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                      themeMode === 'night'
                        ? 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-400/50 text-amber-200'
                        : 'bg-amber-500/25 hover:bg-amber-500/35 border-amber-700/40 text-amber-950'
                    }`}
                  >
                    <Box className="w-3.5 h-3.5" />
                    <span>Open High-Detail 3D Model</span>
                  </button>
                )}
                <div className="flex items-center justify-between gap-2">
                  <button
                    onClick={() => {
                      const idx = SACRED_ARTIFACTS.findIndex((a) => a.id === selectedArtifact.id);
                      const prev =
                        SACRED_ARTIFACTS[
                          (idx - 1 + SACRED_ARTIFACTS.length) % SACRED_ARTIFACTS.length
                        ];
                      handleSelectArtifact(prev);
                    }}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs font-medium transition ${
                      themeMode === 'night'
                        ? 'bg-stone-800 hover:bg-stone-700 text-amber-100'
                        : 'bg-amber-200/80 hover:bg-amber-300 text-stone-900'
                    }`}
                  >
                    ← Previous Item
                  </button>
                  <button
                    onClick={() => {
                      const idx = SACRED_ARTIFACTS.findIndex((a) => a.id === selectedArtifact.id);
                      const next = SACRED_ARTIFACTS[(idx + 1) % SACRED_ARTIFACTS.length];
                      handleSelectArtifact(next);
                    }}
                    className="flex-1 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-xs font-semibold text-stone-950 transition"
                  >
                    Next Item →
                  </button>
                </div>
              </div>
            </aside>
          )}

          {/* Bottom Camera Tour Bar */}
          <footer className="absolute bottom-4 left-4 right-4 z-20 flex flex-col items-center pointer-events-none">
            <div
              className={`pointer-events-auto flex items-center gap-1.5 sm:gap-2 backdrop-blur-md border p-2 rounded-2xl shadow-2xl max-w-full overflow-x-auto transition-colors ${
                themeMode === 'night'
                  ? 'bg-stone-950/85 border-amber-500/35'
                  : 'bg-amber-50/90 border-amber-800/25'
              }`}
            >
              <div
                className={`hidden sm:flex items-center gap-1.5 px-2.5 text-xs font-semibold ${
                  themeMode === 'night' ? 'text-amber-400' : 'text-amber-800'
                }`}
              >
                <Compass className="w-4 h-4" />
                <span>Guided Tour:</span>
              </div>
              {CAMERA_PRESETS.map((preset) => {
                const active = activePreset === preset.id && !selectedArtifact;
                return (
                  <button
                    key={preset.id}
                    onClick={() => handleSelectPreset(preset)}
                    className={`px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all ${
                      active
                        ? 'bg-amber-500 text-stone-950 font-semibold shadow-md'
                        : themeMode === 'night'
                        ? 'bg-stone-900/90 text-stone-200 hover:bg-stone-800 hover:text-amber-200'
                        : 'bg-white/80 text-stone-800 hover:bg-amber-200/70'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
              <button
                onClick={() => handleSelectArtifact(SACRED_ARTIFACTS[0])}
                className={`flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium border whitespace-nowrap transition ${
                  themeMode === 'night'
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30 hover:bg-amber-500/25'
                    : 'bg-amber-500/20 text-amber-950 border-amber-700/30 hover:bg-amber-500/30'
                }`}
              >
                <Info className="w-3.5 h-3.5" />
                <span>Inspect Furnishings</span>
              </button>
            </div>
          </footer>
        </>
      )}

      {/* ====================================================================
          VIEW 2: HIGH-DETAIL SACRED ARTIFACTS STUDIO
      ==================================================================== */}
      {viewMode === 'studio' && (
        <>
          <div ref={studioMountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

          {/* Anatomical Callout Pins on the High-Detail 3D Object */}
          {showStudioLabels &&
            studioCalloutPins.map((pin) => {
              if (!pin.visible) return null;
              const isSelected = activeCallout?.id === pin.id;
              return (
                <button
                  key={pin.id}
                  onClick={() => {
                    const found = activeStudioSpec.callouts.find((c) => c.id === pin.id) || null;
                    setActiveCallout(found);
                  }}
                  style={{
                    transform: `translate3d(${pin.x}px, ${pin.y}px, 0) translate(-50%, -50%)`,
                  }}
                  className={`absolute top-0 left-0 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all shadow-xl backdrop-blur-md border ${
                    isSelected
                      ? 'bg-amber-500 text-stone-950 border-white scale-110 font-semibold'
                      : themeMode === 'night'
                      ? 'bg-stone-950/85 text-amber-100 border-amber-400/60 hover:bg-amber-500 hover:text-stone-950'
                      : 'bg-amber-50/95 text-stone-900 border-amber-800/40 hover:bg-amber-500 hover:text-stone-950'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span className="whitespace-nowrap">{pin.label}</span>
                </button>
              );
            })}

          {/* Studio Top Bar */}
          <header className="absolute top-0 left-0 right-0 z-20 p-4 pointer-events-none flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3">
            <div
              className={`pointer-events-auto backdrop-blur-md border rounded-2xl px-4 py-3 shadow-2xl max-w-md transition-colors ${
                themeMode === 'night'
                  ? 'bg-stone-950/85 border-amber-500/35 text-amber-50'
                  : 'bg-amber-50/92 border-amber-800/25 text-stone-900'
              }`}
            >
              <div
                className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-wider ${
                  themeMode === 'night' ? 'text-amber-400' : 'text-amber-800'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Sacred Furnishings • High-Detail Studio</span>
              </div>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight mt-0.5">
                {activeStudioSpec.name}
              </h1>
              <p
                className={`text-xs italic ${
                  themeMode === 'night' ? 'text-amber-300/90' : 'text-amber-800'
                }`}
              >
                {activeStudioSpec.hebrewName}
              </p>
            </div>

            <div
              className={`pointer-events-auto flex flex-wrap items-center gap-2 backdrop-blur-md border rounded-2xl p-2 shadow-2xl transition-colors ${
                themeMode === 'night'
                  ? 'bg-stone-950/85 border-amber-500/35'
                  : 'bg-amber-50/92 border-amber-800/25'
              }`}
            >
              {/* Section Switcher */}
              <div
                className={`flex items-center rounded-xl p-1 border ${
                  themeMode === 'night'
                    ? 'bg-stone-900 border-stone-700/80'
                    : 'bg-amber-100/80 border-amber-800/20'
                }`}
              >
                <button
                  onClick={() => setViewMode('tabernacle')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                    themeMode === 'night'
                      ? 'text-amber-200 hover:text-white'
                      : 'text-stone-800 hover:text-stone-950'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Full Tabernacle</span>
                </button>
                <button
                  onClick={() => setViewMode('studio')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 text-stone-950 shadow"
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>Sacred Objects (Detailed)</span>
                </button>
              </div>

              {/* Day / Night Study Mode Toggle */}
              <button
                onClick={() => setThemeMode((prev) => (prev === 'day' ? 'night' : 'day'))}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition border ${
                  themeMode === 'night'
                    ? 'bg-indigo-950/90 text-amber-300 border-indigo-400/40 hover:bg-indigo-900'
                    : 'bg-amber-200/80 text-stone-900 border-amber-700/30 hover:bg-amber-300'
                }`}
              >
                {themeMode === 'night' ? (
                  <>
                    <Moon className="w-3.5 h-3.5 text-amber-300" />
                    <span>Night Study</span>
                  </>
                ) : (
                  <>
                    <Sun className="w-3.5 h-3.5 text-amber-700" />
                    <span>Daylight</span>
                  </>
                )}
              </button>

              <button
                onClick={() => setShowStudioLabels((prev) => !prev)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition ${
                  showStudioLabels
                    ? themeMode === 'night'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'bg-amber-500/25 text-amber-950 border border-amber-700/30'
                    : themeMode === 'night'
                    ? 'bg-stone-800 text-stone-300'
                    : 'bg-amber-100 text-stone-600'
                }`}
              >
                {showStudioLabels ? (
                  <Eye className="w-3.5 h-3.5" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5" />
                )}
                <span>Callout Pins</span>
              </button>

              <button
                onClick={() => setStudioAutoRotate((prev) => !prev)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition ${
                  studioAutoRotate
                    ? 'bg-amber-500 text-stone-950'
                    : themeMode === 'night'
                    ? 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                    : 'bg-amber-100 text-stone-700 hover:bg-amber-200'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Turntable</span>
              </button>
            </div>
          </header>

          {/* Studio Side Inspector Card */}
          <aside
            className={`hidden md:flex flex-col justify-between absolute right-4 top-24 bottom-24 z-20 w-88 max-w-sm backdrop-blur-xl border rounded-2xl p-5 shadow-2xl overflow-y-auto transition-colors ${
              themeMode === 'night'
                ? 'bg-stone-950/90 border-amber-500/35 text-stone-100'
                : 'bg-amber-50/95 border-amber-800/25 text-stone-900'
            }`}
          >
            <div>
              <span
                className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                  themeMode === 'night'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                    : 'bg-amber-500/20 text-amber-950 border-amber-700/30'
                }`}
              >
                {activeStudioSpec.scriptureRef}
              </span>
              <p
                className={`text-xs font-medium mt-2 ${
                  themeMode === 'night' ? 'text-amber-200/80' : 'text-amber-800'
                }`}
              >
                {activeStudioSpec.subtitle}
              </p>
              <p
                className={`text-xs leading-relaxed mt-2 ${
                  themeMode === 'night' ? 'text-stone-300' : 'text-stone-700'
                }`}
              >
                {activeStudioSpec.summary}
              </p>

              <div className="mt-4">
                <div
                  className={`text-[11px] uppercase tracking-wider font-semibold mb-2 ${
                    themeMode === 'night' ? 'text-amber-400' : 'text-amber-800'
                  }`}
                >
                  Architectural & Sacred Details
                </div>
                <div className="space-y-2">
                  {activeStudioSpec.callouts.map((c) => {
                    const selected = activeCallout?.id === c.id;
                    return (
                      <button
                        key={c.id}
                        onClick={() => setActiveCallout(c)}
                        className={`w-full text-left p-2.5 rounded-xl border transition ${
                          selected
                            ? themeMode === 'night'
                              ? 'bg-amber-500/20 border-amber-400 text-amber-50'
                              : 'bg-amber-500/25 border-amber-700 text-stone-950'
                            : themeMode === 'night'
                            ? 'bg-stone-900/90 border-stone-800 text-stone-300 hover:border-stone-700'
                            : 'bg-white/80 border-amber-800/15 text-stone-700 hover:border-amber-700/35'
                        }`}
                      >
                        <div
                          className={`text-xs font-semibold ${
                            themeMode === 'night' ? 'text-amber-300' : 'text-amber-900'
                          }`}
                        >
                          {c.label}
                        </div>
                        <div
                          className={`text-[11px] mt-0.5 leading-snug ${
                            themeMode === 'night' ? 'text-stone-300' : 'text-stone-600'
                          }`}
                        >
                          {c.detail}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </aside>

          {/* Mobile Callout Toast when a Pin is Tapped */}
          {activeCallout && (
            <div
              className={`md:hidden absolute left-4 right-4 bottom-24 z-30 border rounded-2xl p-3.5 shadow-2xl ${
                themeMode === 'night'
                  ? 'bg-stone-950/95 border-amber-400/50 text-stone-100'
                  : 'bg-amber-50/95 border-amber-800/30 text-stone-900'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs font-bold ${
                    themeMode === 'night' ? 'text-amber-300' : 'text-amber-900'
                  }`}
                >
                  {activeCallout.label}
                </span>
                <button
                  onClick={() => setActiveCallout(null)}
                  className="text-stone-400 hover:text-stone-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p
                className={`text-xs mt-1 ${
                  themeMode === 'night' ? 'text-stone-300' : 'text-stone-700'
                }`}
              >
                {activeCallout.detail}
              </p>
            </div>
          )}

          {/* Bottom Studio Artifact Selector Bar + Spot the Artifact Quiz */}
          <footer className="absolute bottom-4 left-4 right-4 z-20 flex flex-col items-center gap-2 pointer-events-none">
            {spotQuizId && (
              <div className="pointer-events-auto px-4 py-1.5 rounded-full bg-amber-500 text-stone-950 text-xs font-bold shadow-lg flex items-center gap-3">
                <span>
                  Spot the Artifact: Find "{STUDIO_ARTIFACTS.find((x) => x.id === spotQuizId)?.name.replace(' (Cutaway)', '')}" · Score: {spotScore}
                </span>
                <button onClick={() => setSpotQuizId(null)} className="underline opacity-80 hover:opacity-100">Exit</button>
              </div>
            )}
            <div
              className={`pointer-events-auto flex items-center gap-1.5 sm:gap-2 backdrop-blur-md border p-2 rounded-2xl shadow-2xl max-w-full overflow-x-auto transition-colors ${
                themeMode === 'night'
                  ? 'bg-stone-950/90 border-amber-500/40'
                  : 'bg-amber-50/92 border-amber-800/25'
              }`}
            >
              <button
                onClick={() => {
                  const pick = STUDIO_ARTIFACTS[Math.floor(Math.random() * STUDIO_ARTIFACTS.length)].id;
                  setSpotQuizId(pick);
                }}
                className="px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap bg-emerald-600 text-white hover:bg-emerald-500"
              >
                Spot Quiz
              </button>
              {STUDIO_ARTIFACTS.map((item) => {
                const active = selectedStudioItem === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setSelectedStudioItem(item.id);
                      setActiveCallout(null);
                      if (spotQuizId === item.id) {
                        setSpotScore((s) => s + 1);
                        const nextPick = STUDIO_ARTIFACTS[Math.floor(Math.random() * STUDIO_ARTIFACTS.length)].id;
                        setSpotQuizId(nextPick);
                      }
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all ${
                      active
                        ? 'bg-amber-500 text-stone-950 font-semibold shadow-md'
                        : themeMode === 'night'
                        ? 'bg-stone-900 text-stone-200 hover:bg-stone-800 hover:text-amber-200'
                        : 'bg-white/80 text-stone-800 hover:bg-amber-200/70'
                    }`}
                  >
                    {item.name.replace(' (Cutaway)', '')}
                  </button>
                );
              })}
            </div>
          </footer>
        </>
      )}
    </div>
  );
}