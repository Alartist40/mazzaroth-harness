// MAZZAROTH Sections: Constellations, Sovereign Vector Cartography Map, Librarian AI, and Sky Deck
import { askStream, saveVaultNote, warmModel, getPacks, getCustomLlmEndpoint, getStatus, getMaps, startMapFetch, getMapFetchStatus, deleteMapRegion, getSkyProjection, getModels, getKidsProgress, saveKidsProgress, getTtsVoices, synthesizeTts, getDocument, getAcademySources, importAcademySource, getAcademyPack, saveAcademyPack } from './api.js';
import { setGalaxyEcoMode, setBrainCognitiveState } from './galaxy.js';
import { librarianOffice, officeAudio, OFFICE_WORKERS, OFFICE_ROOMS, PLACEABLE_PROPS } from './office.js';
import { PixelStudioModal } from './sprite_studio.js';
import { I18N, getActiveLang, setActiveLang } from './i18n.js';
import {
    HEX_LAYERS,
    EMPIRE_META,
    RELIGION_META,
    SURVIVAL_META,
    PLAGUE_META,
    SCRIPTURE_ISO_MAP,
    TRADE_ROUTES,
    getEmpireForHex,
    getReligionForHex,
    getSurvivalForHex,
    getPlagueForHex
} from './hex_layers.js';

/**
 * Sovereign Glass-Pill Modal Dialog replacing native browser alert/confirm/prompt.
 * mode: 'confirm' | 'prompt' | 'alert'
 */
function showMazzarothDialog({ title = 'MAZZAROTH', message = '', mode = 'confirm', defaultValue = '', confirmLabel = 'CONFIRM', danger = false } = {}) {
    return new Promise((resolve) => {
        const overlay = document.createElement('div');
        overlay.className = 'fixed inset-0 z-[120] flex items-center justify-center p-4 backdrop-blur-md transition-opacity duration-150';
        overlay.style.backgroundColor = 'rgba(2, 6, 23, 0.72)';

        const card = document.createElement('div');
        card.className = 'w-full max-w-sm rounded-2xl border p-5 shadow-2xl font-mono';
        card.style.backgroundColor = 'var(--panel-bg)';
        card.style.borderColor = danger ? '#fb7185' : 'var(--border-subtle)';
        card.style.color = 'var(--text-primary)';

        card.innerHTML = `
            <div class="flex items-center justify-between mb-2">
                <span class="text-[10px] tracking-widest uppercase font-semibold" style="color:${danger ? '#fb7185' : 'var(--accent-primary)'};">◆ ${escapeHtml(title)}</span>
                <button type="button" data-dlg-close class="text-xs px-1.5 py-0.5 rounded opacity-60 hover:opacity-100">✕</button>
            </div>
            <p class="text-[11px] leading-relaxed mb-3" style="color:var(--text-secondary);">${escapeHtml(message)}</p>
            ${mode === 'prompt' ? `<input type="text" data-dlg-input class="w-full px-3 py-2 rounded-lg border text-[11px] mb-4 outline-none" style="background:rgba(15,23,42,0.45); border-color:var(--border-subtle); color:var(--text-primary);" />` : ''}
            <div class="flex items-center justify-end gap-2 mt-2">
                ${mode !== 'alert' ? `<button type="button" data-dlg-cancel class="px-3 py-1.5 rounded-lg border text-[10px] tracking-wider uppercase opacity-80 hover:opacity-100" style="border-color:var(--border-subtle); color:var(--text-secondary);">Cancel</button>` : ''}
                <button type="button" data-dlg-ok class="px-3.5 py-1.5 rounded-lg text-[10px] font-semibold tracking-wider uppercase transition-all" style="background-color:${danger ? '#fb7185' : 'var(--accent-primary)'}; color:#090d16;">${escapeHtml(confirmLabel)}</button>
            </div>
        `;

        overlay.appendChild(card);
        document.body.appendChild(overlay);

        const input = card.querySelector('[data-dlg-input]');
        if (input) {
            input.value = defaultValue || '';
            setTimeout(() => { input.focus(); input.select(); }, 10);
        } else {
            setTimeout(() => card.querySelector('[data-dlg-ok]')?.focus(), 10);
        }

        const close = (val) => {
            window.removeEventListener('keydown', onKey);
            overlay.remove();
            resolve(val);
        };
        const submit = () => close(mode === 'prompt' ? (input ? input.value : '') : true);
        const cancel = () => close(mode === 'prompt' ? null : false);

        const onKey = (e) => {
            if (e.key === 'Escape') { e.preventDefault(); cancel(); }
            else if (e.key === 'Enter') { e.preventDefault(); submit(); }
        };
        window.addEventListener('keydown', onKey);

        overlay.addEventListener('click', (e) => { if (e.target === overlay) cancel(); });
        card.querySelector('[data-dlg-close]')?.addEventListener('click', cancel);
        card.querySelector('[data-dlg-cancel]')?.addEventListener('click', cancel);
        card.querySelector('[data-dlg-ok]')?.addEventListener('click', submit);
    });
}


/* ========================================================================= */
/* 1. AUTHORITATIVE CONSTELLATIONS DATASET (Copy-Exact from Reference)       */
/* ========================================================================= */
export const CONSTELLATIONS_CATALOG = [
    // Zodiac Constellations
    {
        id: "CONST-01",
        name: "AQUARIUS",
        category: "ZODIAC",
        season: "AUTUMN",
        direction: "SOUTH",
        desc: "The Water Bearer. Represents Ganymede carrying the celestial cup, with delicate streams of stars cascading across the southern sky.",
        stars: [
            { x: -30, y: -20, name: "Sadalsuud", bright: true },
            { x: -10, y: -35, name: "Sadalmelik", bright: true },
            { x: 20, y: -25, name: "Sadachbia" },
            { x: 40, y: -10, name: "Skat" },
            { x: 15, y: 10, name: "Ancha" },
            { x: 30, y: 30, name: "Lambda Aqr" },
            { x: -10, y: 25, name: "Psi Aqr" },
            { x: -25, y: 45, name: "Omega Aqr" }
        ],
        lines: [[0, 1], [1, 2], [2, 3], [2, 4], [4, 5], [4, 6], [6, 7]]
    },
    {
        id: "CONST-02",
        name: "CAPRICORN",
        category: "ZODIAC",
        season: "AUTUMN",
        direction: "SOUTH",
        desc: "The Sea Goat. Ancient horned creature with the tail of a fish, prominent in southern autumn quadrant registers.",
        stars: [
            { x: -40, y: -20, name: "Deneb Algedi", bright: true },
            { x: -10, y: -30, name: "Dabih" },
            { x: 25, y: -20, name: "Algedi", bright: true },
            { x: 40, y: 10, name: "Nashira" },
            { x: 10, y: 30, name: "Theta Cap" },
            { x: -25, y: 20, name: "Omega Cap" }
        ],
        lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [1, 5]]
    },
    {
        id: "CONST-03",
        name: "SAGITTARIUS",
        category: "ZODIAC",
        season: "SUMMER",
        direction: "SOUTH",
        desc: "The Archer / Centaur. Features the iconic 'Teapot' asterism pointing directly toward the supermassive black hole at the galactic center.",
        stars: [
            { x: -30, y: 20, name: "Kaus Media" },
            { x: -10, y: 25, name: "Kaus Australis", bright: true },
            { x: 15, y: 20, name: "Ascella" },
            { x: 35, y: 10, name: "Nunki", bright: true },
            { x: 15, y: -10, name: "Kaus Borealis" },
            { x: -10, y: -15, name: "Alnasl" },
            { x: 0, y: -35, name: "Tau Sgr" },
            { x: 30, y: -25, name: "Sigma Sgr" }
        ],
        lines: [[0, 1], [1, 2], [2, 3], [2, 4], [4, 5], [5, 1], [4, 6], [6, 7]]
    },
    {
        id: "CONST-04",
        name: "SCORPIO",
        category: "ZODIAC",
        season: "SUMMER",
        direction: "SOUTH",
        desc: "The Scorpion. Centered upon the radiant red supergiant Antares (Heart of the Scorpion) and sweeping down into the hooked stinger of Shaula.",
        stars: [
            { x: -35, y: -25, name: "Graffias" },
            { x: -20, y: -30, name: "Dschubba" },
            { x: -5, y: -15, name: "Antares", bright: true },
            { x: 5, y: 0, name: "Larawag" },
            { x: 10, y: 20, name: "Sargas", bright: true },
            { x: 25, y: 35, name: "Shaula", bright: true },
            { x: 40, y: 30, name: "Lesath" }
        ],
        lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]]
    },
    {
        id: "CONST-05",
        name: "LIBRA",
        category: "ZODIAC",
        season: "SUMMER",
        direction: "SOUTH",
        desc: "The Scales of Justice. Symmetrical diamond asterism positioned between Virgo and Scorpio.",
        stars: [
            { x: 0, y: -30, name: "Zubeneschamali", bright: true },
            { x: -30, y: 0, name: "Zubenelgenubi", bright: true },
            { x: 30, y: 0, name: "Zubenelhakrabi" },
            { x: -15, y: 30, name: "Brachium" },
            { x: 15, y: 30, name: "Upsilon Lib" }
        ],
        lines: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4]]
    },
    {
        id: "CONST-06",
        name: "VIRGO",
        category: "ZODIAC",
        season: "SPRING",
        direction: "SOUTH",
        desc: "The Maiden. Anchored by the brilliant blue-white luminary Spica, this sprawling constellation contains the vast Virgo Galaxy Cluster.",
        stars: [
            { x: 0, y: -40, name: "Vindemiatrix" },
            { x: -20, y: -20, name: "Porrima", bright: true },
            { x: 15, y: -15, name: "Auva" },
            { x: -30, y: 10, name: "Zaniah" },
            { x: 0, y: 15, name: "Spica", bright: true },
            { x: 25, y: 30, name: "Heze" },
            { x: -10, y: 40, name: "Syrma" }
        ],
        lines: [[0, 1], [0, 2], [1, 3], [1, 4], [2, 4], [4, 5], [4, 6]]
    },
    {
        id: "CONST-07",
        name: "LEO",
        category: "ZODIAC",
        season: "SPRING",
        direction: "EAST",
        desc: "The Lion. Famous for its sickle asterism resembling a backwards question mark, marked by the royal blue-white star Regulus.",
        stars: [
            { x: 25, y: -30, name: "Rasalas" },
            { x: 40, y: -15, name: "Adhafera" },
            { x: 30, y: 0, name: "Algieba", bright: true },
            { x: 10, y: 0, name: "Regulus", bright: true },
            { x: 0, y: 20, name: "Chertan" },
            { x: -35, y: 20, name: "Denebola", bright: true },
            { x: -45, y: 5, name: "Zosma" },
            { x: -25, y: -10, name: "Al Jabhah" }
        ],
        lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 4]]
    },
    {
        id: "CONST-08",
        name: "CANCER",
        category: "ZODIAC",
        season: "SPRING",
        direction: "NORTH",
        desc: "The Crab. Faintest of the zodiac constellations, holding the radiant Beehive open cluster (Praesepe).",
        stars: [
            { x: -20, y: -25, name: "Tegmine" },
            { x: 0, y: 0, name: "Asellus Borealis", bright: true },
            { x: 25, y: -20, name: "Acubens" },
            { x: 5, y: 30, name: "Asellus Australis" }
        ],
        lines: [[0, 1], [1, 2], [1, 3]]
    },
    {
        id: "CONST-09",
        name: "GEMINI",
        category: "ZODIAC",
        season: "WINTER",
        direction: "EAST",
        desc: "The Celestial Twins. Two parallel stick figures anchored by the twin heads Castor (sextuple star) and Pollux (giant orange).",
        stars: [
            { x: -35, y: -30, name: "Castor", bright: true },
            { x: 35, y: -30, name: "Pollux", bright: true },
            { x: -30, y: 0, name: "Mebsuta" },
            { x: 30, y: 0, name: "Wasat" },
            { x: -25, y: 30, name: "Tejat" },
            { x: 25, y: 30, name: "Alhena", bright: true }
        ],
        lines: [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [2, 3], [4, 5]]
    },
    {
        id: "CONST-10",
        name: "TAURUS",
        category: "ZODIAC",
        season: "WINTER",
        direction: "EAST",
        desc: "The Bull. Features the V-shaped Hyades cluster ending at the blood-orange giant Aldebaran, plus the Pleiades (Seven Sisters).",
        stars: [
            { x: -35, y: -25, name: "Pleiades", bright: true },
            { x: 10, y: -10, name: "Aldebaran", bright: true },
            { x: 35, y: -25, name: "Elnath", bright: true },
            { x: 0, y: 15, name: "Tianguan" },
            { x: -20, y: 30, name: "Ain" }
        ],
        lines: [[0, 1], [2, 1], [1, 3], [3, 4]]
    },
    {
        id: "CONST-11",
        name: "ARIES",
        category: "ZODIAC",
        season: "AUTUMN",
        direction: "EAST",
        desc: "The Ram. Historic first sign of the zodiac, marked by Hamal, Sheratan, and Mesarthim in the autumn sky.",
        stars: [
            { x: -25, y: 0, name: "Mesarthim" },
            { x: 0, y: -10, name: "Sheratan", bright: true },
            { x: 25, y: 5, name: "Hamal", bright: true }
        ],
        lines: [[0, 1], [1, 2]]
    },
    {
        id: "CONST-12",
        name: "PISCES",
        category: "ZODIAC",
        season: "AUTUMN",
        direction: "WEST",
        desc: "The Fishes. Two fish swimming outward connected by a long knotted cord converging at Alrescha.",
        stars: [
            { x: -40, y: -20, name: "Gamma Psc" },
            { x: -20, y: -15, name: "Theta Psc" },
            { x: 0, y: 0, name: "Alrescha", bright: true },
            { x: 20, y: -10, name: "Eta Psc" },
            { x: 35, y: -25, name: "Kullat Nunu", bright: true },
            { x: -10, y: 25, name: "Omega Psc" },
            { x: 10, y: 25, name: "Delta Psc" }
        ],
        lines: [[0, 1], [1, 2], [2, 3], [3, 4], [1, 5], [5, 6], [6, 3]]
    },

    // Major Deep Sky Asterisms
    {
        id: "CONST-13",
        name: "URSA MAJOR",
        category: "OTHER",
        season: "SPRING",
        direction: "NORTH",
        desc: "The Great Bear. Contains the Big Dipper pointer stars (Merak and Dubhe) that lead directly to Polaris.",
        stars: [
            { x: -45, y: -25, name: "Dubhe", bright: true },
            { x: -15, y: -28, name: "Merak", bright: true },
            { x: 0, y: -5, name: "Phecda" },
            { x: -30, y: -5, name: "Megrez" },
            { x: 15, y: 10, name: "Alioth", bright: true },
            { x: 35, y: 20, name: "Mizar" },
            { x: 50, y: 35, name: "Alkaid", bright: true }
        ],
        lines: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [4, 5], [5, 6]]
    },
    {
        id: "CONST-14",
        name: "ORION",
        category: "OTHER",
        season: "WINTER",
        direction: "SOUTH",
        desc: "The Hunter. The crown jewel of the winter sky. Belt of three stars flanked by red Betelgeuse and blue Rigel.",
        stars: [
            { x: -25, y: -35, name: "Betelgeuse", bright: true },
            { x: 25, y: -35, name: "Bellatrix", bright: true },
            { x: -8, y: 0, name: "Alnitak", bright: true },
            { x: 0, y: 0, name: "Alnilam", bright: true },
            { x: 8, y: 0, name: "Mintaka", bright: true },
            { x: -25, y: 35, name: "Saiph" },
            { x: 25, y: 35, name: "Rigel", bright: true }
        ],
        lines: [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [0, 1], [5, 6]]
    },
    {
        id: "CONST-15",
        name: "CASSIOPEIA",
        category: "OTHER",
        season: "AUTUMN",
        direction: "NORTH",
        desc: "The Queen. Distinctive W-shaped crown asterism positioned opposite Ursa Major across the North Celestial Pole.",
        stars: [
            { x: -45, y: 10, name: "Caph", bright: true },
            { x: -20, y: -20, name: "Schedar", bright: true },
            { x: 0, y: 5, name: "Gamma Cas", bright: true },
            { x: 25, y: -15, name: "Ruchbah" },
            { x: 45, y: 15, name: "Segin" }
        ],
        lines: [[0, 1], [1, 2], [2, 3], [3, 4]]
    },
    {
        id: "CONST-16",
        name: "CYGNUS",
        category: "OTHER",
        season: "SUMMER",
        direction: "NORTH",
        desc: "The Swan (Northern Cross). Flying along the Milky Way with Deneb marking the tail and vibrant Albireo at the beak.",
        stars: [
            { x: 0, y: -35, name: "Deneb", bright: true },
            { x: 0, y: -10, name: "Sadr", bright: true },
            { x: 0, y: 20, name: "Albireo" },
            { x: -35, y: -10, name: "Delta Cyg" },
            { x: 35, y: -10, name: "Gienah" }
        ],
        lines: [[0, 1], [1, 2], [3, 1], [1, 4]]
    },
    {
        id: "CONST-17",
        name: "HERCULES",
        category: "OTHER",
        season: "SUMMER",
        direction: "NORTH",
        desc: "The Hero. Anchored by the central 'Keystone' quadrilateral, home to the Great Globular Cluster M13.",
        stars: [
            { x: -20, y: -25, name: "Pi Her" },
            { x: 20, y: -25, name: "Eta Her" },
            { x: -15, y: 5, name: "Zeta Her", bright: true },
            { x: 15, y: 5, name: "Epsilon Her" },
            { x: -35, y: -35, name: "Rasalgethi", bright: true },
            { x: 35, y: -35, name: "Kornephoros" },
            { x: -25, y: 30, name: "Sarin" },
            { x: 25, y: 30, name: "Marfik" }
        ],
        lines: [[0, 1], [1, 3], [3, 2], [2, 0], [0, 4], [1, 5], [2, 6], [3, 7]]
    },
    {
        id: "CONST-18",
        name: "PEGASUS",
        category: "OTHER",
        season: "AUTUMN",
        direction: "WEST",
        desc: "The Winged Horse. Dominated by the Great Square of Pegasus connecting seamlessly with the chain of Andromeda.",
        stars: [
            { x: -30, y: -30, name: "Markab", bright: true },
            { x: 30, y: -30, name: "Scheat", bright: true },
            { x: 30, y: 30, name: "Alpheratz", bright: true },
            { x: -30, y: 30, name: "Algenib" }
        ],
        lines: [[0, 1], [1, 2], [2, 3], [3, 0]]
    },
    {
        id: "CONST-19",
        name: "CRUX",
        category: "OTHER",
        season: "SPRING",
        direction: "SOUTH",
        desc: "The Southern Cross. The most famous navigational marker of the southern hemisphere, pointing directly to the South Pole.",
        stars: [
            { x: 0, y: -35, name: "Gacrux", bright: true },
            { x: 0, y: 35, name: "Acrux", bright: true },
            { x: -25, y: 0, name: "Mimosa", bright: true },
            { x: 25, y: 0, name: "Imai" }
        ],
        lines: [[0, 1], [2, 3]]
    },
    {
        id: "CONST-20",
        name: "URSA MINOR",
        category: "OTHER",
        season: "ALL",
        direction: "NORTH",
        desc: "The Little Bear. Terminates at Polaris (the North Star), the pivotal rotational axis of the northern sky.",
        stars: [
            { x: -35, y: 25, name: "Kochab", bright: true },
            { x: -10, y: 28, name: "Pherkad" },
            { x: 0, y: 10, name: "Anwar" },
            { x: -25, y: 10, name: "Urodelus" },
            { x: 15, y: -5, name: "Yildun" },
            { x: 30, y: -15, name: "Polaris", bright: true }
        ],
        lines: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [4, 5]]
    }
];

/* ========================================================================= */
/* 2. OFFLINE GEOCACHES & CARTOGRAPHIC DATASET                               */
/* ========================================================================= */
export const GEOCACHES = [
    { id: "GEO-01", name: "Alexandria Knowledge Archive", lat: 31.2, lon: 29.9, desc: "Sovereign backup site 01. Holds historical mathematical commentaries, scriptural codices, and astronomical records." },
    { id: "GEO-02", name: "Svalbard Seedbank Vault", lat: 78.2, lon: 15.6, desc: "Arctic cold-storage cryogenic genetic vaults, resilient flora index, and agricultural registers." },
    { id: "GEO-03", name: "Atacama Celestial Sensor", lat: -23.0, lon: -67.7, desc: "High-altitude millimeter-wave interferometry ground station with direct stellar alignment." },
    { id: "GEO-04", name: "Mauna Kea Astrometry Array", lat: 19.8, lon: -155.4, desc: "Optical zenith tracking facility operating with zero external network linkages." },
    { id: "GEO-05", name: "Greenwich Prime Meridian Station", lat: 51.48, lon: 0.0, desc: "Historic 0° longitude temporal observatory and geodetic reference standard." },
    { id: "GEO-06", name: "Cape Town Southern Geodetic Hub", lat: -33.9, lon: 18.4, desc: "Southern hemisphere celestial navigation reference node and maritime log vault." },
    { id: "GEO-07", name: "Tokyo Astronomical Node", lat: 35.7, lon: 139.7, desc: "Eastern Pacific telemetry receiver and sovereign lunar cycle registry." }
];

// High-fidelity vector continent polygon paths [lon, lat]
const WORLD_CONTINENTS = [
    // North America & Central America
    [
        [-168, 65], [-160, 71], [-140, 70], [-120, 70], [-90, 70], [-80, 62], [-65, 58], [-55, 48],
        [-65, 44], [-75, 38], [-80, 26], [-82, 24], [-97, 26], [-105, 20], [-90, 16], [-84, 9],
        [-78, 8], [-85, 14], [-98, 16], [-105, 22], [-115, 30], [-120, 34], [-124, 48], [-130, 54],
        [-140, 60], [-150, 60], [-165, 60], [-168, 65]
    ],
    // South America
    [
        [-78, 8], [-72, 11], [-60, 8], [-50, 0], [-35, -5], [-35, -12], [-40, -22], [-50, -30],
        [-58, -38], [-65, -54], [-72, -55], [-75, -45], [-72, -35], [-76, -15], [-80, -2], [-78, 8]
    ],
    // Europe & Scandinavia
    [
        [-9, 36], [-9, 43], [-1, 46], [-5, 48], [2, 51], [8, 54], [10, 58], [5, 62], [14, 68],
        [28, 71], [32, 65], [24, 60], [18, 56], [28, 45], [26, 40], [23, 38], [15, 38], [15, 42],
        [8, 44], [3, 42], [-5, 36], [-9, 36]
    ],
    // Africa
    [
        [-9, 36], [10, 37], [25, 32], [33, 31], [35, 28], [43, 12], [51, 11], [42, -2], [40, -12],
        [35, -25], [28, -33], [18, -34], [12, -18], [9, -4], [3, 5], [-12, 5], [-17, 14], [-13, 28],
        [-9, 36]
    ],
    // Asia & Siberia
    [
        [32, 65], [60, 70], [80, 73], [100, 76], [140, 72], [170, 68], [180, 65], [170, 60],
        [160, 52], [142, 50], [130, 42], [122, 38], [120, 30], [110, 20], [105, 10], [100, 2],
        [98, 10], [90, 22], [80, 16], [78, 8], [72, 20], [62, 25], [55, 25], [48, 30], [35, 35],
        [35, 42], [40, 46], [50, 50], [60, 55], [60, 60], [32, 65]
    ],
    // Australia
    [
        [114, -22], [120, -14], [135, -12], [142, -11], [146, -18], [153, -28], [150, -36],
        [140, -38], [130, -32], [116, -34], [113, -26], [114, -22]
    ],
    // Great Britain & Ireland
    [
        [-5, 50], [1.5, 52], [0, 58], [-4, 58], [-5, 55], [-5, 50]
    ],
    // Greenland
    [
        [-45, 60], [-35, 66], [-20, 75], [-30, 82], [-55, 82], [-55, 70], [-45, 60]
    ],
    // Japan
    [
        [130, 31], [133, 34], [140, 36], [142, 44], [140, 44], [136, 36], [130, 31]
    ],
    // Madagascar
    [
        [44, -12], [50, -15], [47, -25], [44, -25], [44, -12]
    ],
    // Antarctica
    [
        [-180, -78], [-120, -74], [-60, -64], [-30, -72], [30, -68], [90, -66], [140, -66], [180, -78]
    ]
];

/* ========================================================================= */
/* 3. CONSTELLATIONS STATE & ENGINE                                          */
/* ========================================================================= */
/* ========================================================================= */
/* 3. UNIFIED CONSTELLATIONS & CELESTIAL DOME STATE & ENGINE                 */
/* ========================================================================= */
let cCanvas = null;
let cCtx = null;
let constLayoutMode = 'DOME'; // Default to DOME per user request!
let filterSeason = 'ALL';
let filterPosition = 'ALL';
let showConstLines = true;
let constZoom = 1.0;
let constPanX = 0;
let constPanY = 0;
let isDraggingConst = false;
let constDragStartX = 0;
let constDragStartY = 0;
let selectedConstellation = null;
let onSelectConstCallback = null;
let constEventsBound = false;

// Real-Time Astrometry & Sky Projection State
let skyProjection = null;
let skyLat = 35.6762; // Tokyo default (35.7°N, 139.7°E)
let skyLon = 139.6503;
let skyDateTime = new Date();
let hoveredSkyStar = null;
let skyDomeRadius = 260;

export function initConstellations(canvas, onSelect) {
    if (!canvas) return;
    cCanvas = canvas;
    cCtx = cCanvas.getContext('2d');
    onSelectConstCallback = onSelect;

    setupConstInteractions();
    setupConstControls();
    resizeConstellations();
    refreshSkyData();
}

function formatDateTimeLocal(d) {
    const pad = (n) => String(n).padStart(2, '0');
    const YYYY = d.getFullYear();
    const MM = pad(d.getMonth() + 1);
    const DD = pad(d.getDate());
    const hh = pad(d.getHours());
    const mm = pad(d.getMinutes());
    return `${YYYY}-${MM}-${DD}T${hh}:${mm}`;
}

export function setConstMode(mode) {
    constLayoutMode = mode;
    
    const modeSelect = document.getElementById('const-mode-select');
    if (modeSelect) modeSelect.value = mode;

    const modeBtn = document.getElementById('btn-const-mode');
    if (modeBtn) {
        modeBtn.innerText = mode === 'DOME' ? 'DOME' : (mode === 'SPHERE' ? 'SPHERE' : 'POSTER');
    }

    const domeControls = document.getElementById('const-dome-controls');
    const timeGroup = document.getElementById('tool-const-time-group');
    if (domeControls) {
        if (mode === 'DOME') {
            domeControls.classList.remove('hidden');
            domeControls.classList.add('grid');
        } else {
            domeControls.classList.add('hidden');
            domeControls.classList.remove('grid');
        }
    }
    if (timeGroup) {
        if (mode === 'DOME') {
            timeGroup.classList.remove('hidden');
            timeGroup.classList.add('flex');
        } else {
            timeGroup.classList.add('hidden');
            timeGroup.classList.remove('flex');
        }
    }

    if (cCanvas) {
        if (mode === 'DOME') {
            constPanX = 0;
            constPanY = 0;
            constZoom = 1.0;
        } else if (mode === 'POSTER') {
            constPanX = 0;
            constPanY = 100;
            constZoom = 1.0;
        } else {
            constPanX = 0;
            constPanY = 0;
            constZoom = 1.0;
        }
    }

    updateConstStatusHUD();
    if (mode === 'DOME' && !skyProjection) {
        refreshSkyData();
    } else {
        renderConstellations();
    }
}

export function cycleConstMode() {
    const modes = ['DOME', 'SPHERE', 'POSTER'];
    const idx = modes.indexOf(constLayoutMode);
    const next = modes[(idx + 1) % modes.length];
    setConstMode(next);
    return next;
}

export function cycleConstSeason() {
    const seasons = ['ALL', 'WINTER', 'SPRING', 'SUMMER', 'AUTUMN'];
    const idx = seasons.indexOf(filterSeason);
    filterSeason = seasons[(idx + 1) % seasons.length];
    const badge = document.getElementById('badge-active-season');
    if (badge) badge.innerText = filterSeason;
    const btn = document.getElementById('btn-season-cycle');
    if (btn) btn.innerText = filterSeason;
    renderConstellations();
    return filterSeason;
}

export function cycleConstPosition() {
    const positions = ['ALL', 'NORTH', 'SOUTH', 'EAST', 'WEST'];
    const idx = positions.indexOf(filterPosition);
    filterPosition = positions[(idx + 1) % positions.length];
    const badge = document.getElementById('badge-active-position');
    if (badge) badge.innerText = filterPosition;
    const btn = document.getElementById('btn-position-cycle');
    if (btn) btn.innerText = filterPosition;
    renderConstellations();
    return filterPosition;
}

export function resetConstFilter() {
    filterSeason = 'ALL';
    filterPosition = 'ALL';
    const sBadge = document.getElementById('badge-active-season');
    const pBadge = document.getElementById('badge-active-position');
    if (sBadge) sBadge.innerText = 'ALL';
    if (pBadge) pBadge.innerText = 'ALL';
    const sBtn = document.getElementById('btn-season-cycle');
    const pBtn = document.getElementById('btn-position-cycle');
    if (sBtn) sBtn.innerText = 'ALL';
    if (pBtn) pBtn.innerText = 'ALL';
    renderConstellations();
}

export function toggleConstLines() {
    showConstLines = !showConstLines;
    renderConstellations();
    return showConstLines;
}

export function zoomConstIn() {
    constZoom = Math.min(4.0, constZoom * 1.25);
    renderConstellations();
}

export function zoomConstOut() {
    constZoom = Math.max(0.4, constZoom * 0.8);
    renderConstellations();
}

export function recenterConstellations() {
    constZoom = 1.0;
    if (constLayoutMode === 'POSTER') {
        constPanX = 0;
        constPanY = 100;
    } else {
        constPanX = 0;
        constPanY = 0;
    }
    renderConstellations();
}

export function stepSkyHour(delta) {
    skyDateTime = new Date(skyDateTime.getTime() + delta * 3600 * 1000);
    const dtInput = document.getElementById('const-datetime-input');
    if (dtInput) dtInput.value = formatDateTimeLocal(skyDateTime);
    refreshSkyData();
}

export function setSkyDateTimeAndLocation(dateObj, lat = null, lon = null) {
    if (dateObj instanceof Date && !isNaN(dateObj)) {
        skyDateTime = dateObj;
        const dtInput = document.getElementById('const-datetime-input');
        if (dtInput) dtInput.value = formatDateTimeLocal(skyDateTime);
    }
    if (lat !== null && lon !== null) {
        skyLat = lat;
        skyLon = lon;
    }
    refreshSkyData();
}

let skyRefreshSequenceId = 0;

export async function refreshSkyData() {
    const seqId = ++skyRefreshSequenceId;
    try {
        const timeIso = skyDateTime.toISOString();
        const data = await getSkyProjection({
            lat: skyLat,
            lon: skyLon,
            time: timeIso,
            radius: skyDomeRadius
        });
        if (seqId !== skyRefreshSequenceId) return;
        skyProjection = data;

        const lstEl = document.getElementById('const-lst-display');
        if (lstEl && data.lst_deg !== undefined) {
            const lstHours = (data.lst_deg / 15).toFixed(2);
            lstEl.innerText = `LST: ${lstHours}h (${data.lst_deg.toFixed(1)}°)`;
        }

        updateConstStatusHUD();
        renderConstellations();
    } catch (err) {
        console.error('Failed to load sky projection:', err);
    }
}

function updateConstStatusHUD() {
    const countEl = document.getElementById('const-status-count');
    if (!countEl) return;
    if (constLayoutMode === 'DOME') {
        if (skyProjection && skyProjection.visible_stars) {
            const above = skyProjection.visible_stars.filter(s => s.alt_deg >= 0).length;
            countEl.innerText = `VISIBLE: ${above} STARS`;
        } else {
            countEl.innerText = 'CALCULATING ASTROMETRY...';
        }
    } else if (constLayoutMode === 'POSTER') {
        countEl.innerText = `${CONSTELLATIONS_CATALOG.length} CONSTELLATIONS (GRID)`;
    } else {
        countEl.innerText = `${CONSTELLATIONS_CATALOG.length} ASTERISMS (SPHERE)`;
    }
}

function setupConstControls() {
    const modeSelect = document.getElementById('const-mode-select');
    const modeBtn = document.getElementById('btn-const-mode');
    const presetSelect = document.getElementById('const-preset-select');
    const dtInput = document.getElementById('const-datetime-input');
    const prevHourBtn = document.getElementById('tool-sky-prev-hour');
    const nextHourBtn = document.getElementById('tool-sky-next-hour');
    const nowBtn = document.getElementById('tool-sky-now');
    const seasonBtn = document.getElementById('btn-season-cycle');
    const posBtn = document.getElementById('btn-position-cycle');
    const resetBtn = document.getElementById('btn-reset-const-filter');
    const linesBtn = document.getElementById('tool-const-lines');
    const zoomInBtn = document.getElementById('tool-const-zoom-in');
    const zoomOutBtn = document.getElementById('tool-const-zoom-out');
    const recenterBtn = document.getElementById('tool-const-recenter');

    if (modeSelect) {
        modeSelect.value = constLayoutMode;
        modeSelect.addEventListener('change', (e) => {
            setConstMode(e.target.value);
        });
    }

    if (modeBtn) {
        modeBtn.addEventListener('click', () => {
            cycleConstMode();
        });
    }

    if (dtInput) {
        dtInput.value = formatDateTimeLocal(skyDateTime);
        dtInput.addEventListener('change', (e) => {
            if (e.target.value) {
                skyDateTime = new Date(e.target.value);
                refreshSkyData();
            }
        });
    }

    if (presetSelect) {
        presetSelect.addEventListener('change', (e) => {
            const [latStr, lonStr] = e.target.value.split(',');
            skyLat = parseFloat(latStr);
            skyLon = parseFloat(lonStr);
            refreshSkyData();
        });
    }

    if (prevHourBtn) prevHourBtn.addEventListener('click', () => stepSkyHour(-1));
    if (nextHourBtn) nextHourBtn.addEventListener('click', () => stepSkyHour(1));
    if (nowBtn) {
        nowBtn.addEventListener('click', () => {
            skyDateTime = new Date();
            if (dtInput) dtInput.value = formatDateTimeLocal(skyDateTime);
            refreshSkyData();
        });
    }

    if (seasonBtn) seasonBtn.addEventListener('click', () => cycleConstSeason());
    if (posBtn) posBtn.addEventListener('click', () => cycleConstPosition());
    if (resetBtn) resetBtn.addEventListener('click', () => resetConstFilter());
    if (linesBtn) linesBtn.addEventListener('click', () => toggleConstLines());
    if (zoomInBtn) zoomInBtn.addEventListener('click', () => zoomConstIn());
    if (zoomOutBtn) zoomOutBtn.addEventListener('click', () => zoomConstOut());
    if (recenterBtn) recenterBtn.addEventListener('click', () => recenterConstellations());
}

export function resizeConstellations() {
    if (!cCanvas) return;
    const redZone = document.getElementById('zone-red');
    if (!redZone) return;

    const dpr = window.devicePixelRatio || 1;
    const w = redZone.clientWidth || 800;
    const h = redZone.clientHeight || 600;

    cCanvas.width = w * dpr;
    cCanvas.height = h * dpr;
    cCanvas.style.width = `${w}px`;
    cCanvas.style.height = `${h}px`;

    skyDomeRadius = Math.min(w, h) * 0.42;
    renderConstellations();
}

export function renderConstellations() {
    if (!cCanvas || !cCtx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = cCanvas.width / dpr;
    const h = cCanvas.height / dpr;

    cCtx.save();
    cCtx.scale(dpr, dpr);
    cCtx.clearRect(0, 0, w, h);

    const rootStyle = getComputedStyle(document.documentElement);
    const bg = rootStyle.getPropertyValue('--bg-canvas').trim() || '#0b0d11';
    const strokeColor = rootStyle.getPropertyValue('--contrast-ink').trim() || '#ffffff';
    const textMain = rootStyle.getPropertyValue('--text-main').trim() || '#ffffff';
    const textMuted = rootStyle.getPropertyValue('--text-muted').trim() || '#71717a';
    const theme = document.documentElement.getAttribute('data-theme') || 'midnight-gold';
    const isLight = theme === 'technical-paper' || theme === 'light';
    const isDark = !isLight;

    cCtx.fillStyle = bg;
    cCtx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;

    cCtx.save();
    cCtx.translate(cx + constPanX, cy + constPanY);
    cCtx.scale(constZoom, constZoom);

    if (constLayoutMode === 'DOME') {
        const r = skyDomeRadius;

        // 1. Sky Dome Outer Disc & Technical Gradient
        cCtx.beginPath();
        cCtx.arc(0, 0, r, 0, Math.PI * 2);
        if (isLight) {
            const grad = cCtx.createRadialGradient(0, 0, 10, 0, 0, r);
            grad.addColorStop(0, '#f8fafc');
            grad.addColorStop(0.7, '#edf2f7');
            grad.addColorStop(1, '#e2e8f0');
            cCtx.fillStyle = grad;
        } else if (theme === 'synth-magenta') {
            const grad = cCtx.createRadialGradient(0, 0, 10, 0, 0, r);
            grad.addColorStop(0, '#0f1224');
            grad.addColorStop(0.7, '#090b17');
            grad.addColorStop(1, '#04050a');
            cCtx.fillStyle = grad;
        } else if (theme === 'obsidian-mono') {
            const grad = cCtx.createRadialGradient(0, 0, 10, 0, 0, r);
            grad.addColorStop(0, '#141822');
            grad.addColorStop(0.7, '#0d1017');
            grad.addColorStop(1, '#06070a');
            cCtx.fillStyle = grad;
        } else {
            // default midnight-gold
            const grad = cCtx.createRadialGradient(0, 0, 10, 0, 0, r);
            grad.addColorStop(0, '#0c1a2f');
            grad.addColorStop(0.7, '#071324');
            grad.addColorStop(1, '#030a14');
            cCtx.fillStyle = grad;
        }
        cCtx.fill();
        cCtx.strokeStyle = isLight 
            ? '#0b0d11' 
            : (theme === 'synth-magenta' ? 'rgba(0, 240, 255, 0.45)' : (theme === 'midnight-gold' ? 'rgba(245, 158, 11, 0.45)' : 'rgba(255, 255, 255, 0.35)'));
        cCtx.lineWidth = 1.5;
        cCtx.stroke();

        // 2. Altitude Rings (30°, 60°) and Cardinal Coordinate Grid
        cCtx.lineWidth = 0.75;
        cCtx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.1)';

        // 30° Alt Ring (r * 60/90)
        cCtx.beginPath();
        cCtx.arc(0, 0, r * (60 / 90), 0, Math.PI * 2);
        cCtx.stroke();

        // 60° Alt Ring (r * 30/90)
        cCtx.beginPath();
        cCtx.arc(0, 0, r * (30 / 90), 0, Math.PI * 2);
        cCtx.stroke();

        // Altitude Labels
        cCtx.font = "8px 'JetBrains Mono', monospace";
        cCtx.fillStyle = textMuted;
        cCtx.textAlign = 'left';
        cCtx.fillText("60°", 4, -r * (30 / 90) + 9);
        cCtx.fillText("30°", 4, -r * (60 / 90) + 9);
        cCtx.fillText("0° HORIZON", 4, -r + 11);

        // Zenith Crosshair (90°)
        cCtx.beginPath();
        cCtx.moveTo(-8, 0); cCtx.lineTo(8, 0);
        cCtx.moveTo(0, -8); cCtx.lineTo(0, 8);
        cCtx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.35)' : 'rgba(0, 0, 0, 0.4)';
        cCtx.stroke();

        // Cardinal Axes
        cCtx.beginPath();
        cCtx.moveTo(0, -r); cCtx.lineTo(0, r);
        cCtx.moveTo(-r, 0); cCtx.lineTo(r, 0);
        cCtx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.07)';
        cCtx.stroke();

        // 3. Dense Background Starfield (800+ Stars)
        if (skyProjection && skyProjection.background_stars) {
            for (const bgStar of skyProjection.background_stars) {
                const distFromCenter = Math.sqrt(bgStar.x * bgStar.x + bgStar.y * bgStar.y);
                if (distFromCenter > r) continue;

                const bgRadius = Math.max(0.6, (6.5 - bgStar.magnitude) * 0.4);
                const alpha = Math.max(0.15, (6.5 - bgStar.magnitude) / 4.0);

                cCtx.beginPath();
                cCtx.arc(bgStar.x, bgStar.y, bgRadius, 0, Math.PI * 2);
                cCtx.fillStyle = isDark 
                    ? `rgba(220, 230, 255, ${alpha.toFixed(2)})` 
                    : `rgba(20, 30, 50, ${(alpha * 0.7).toFixed(2)})`;
                cCtx.fill();
            }
        }

        // 4. Constellation Vector Lines (Dashed styling)
        if (showConstLines && skyProjection && skyProjection.lines) {
            cCtx.lineWidth = 1.0;
            cCtx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.45)' : 'rgba(0, 0, 0, 0.45)';
            cCtx.setLineDash([3, 3]);

            for (const [start, end, _cName] of skyProjection.lines) {
                cCtx.beginPath();
                cCtx.moveTo(start[0], start[1]);
                cCtx.lineTo(end[0], end[1]);
                cCtx.stroke();
            }
            cCtx.setLineDash([]);
        }

        // 5. Constellation Centroid Labels
        if (showConstLines && skyProjection && skyProjection.constellation_labels) {
            cCtx.font = "bold 8.5px 'JetBrains Mono', monospace";
            cCtx.textAlign = 'center';
            cCtx.fillStyle = isDark ? 'rgba(157, 166, 181, 0.75)' : 'rgba(88, 96, 111, 0.85)';

            for (const lbl of skyProjection.constellation_labels) {
                const dist = Math.sqrt(lbl.x * lbl.x + lbl.y * lbl.y);
                if (dist < r - 15) {
                    cCtx.fillText(lbl.name.toUpperCase(), lbl.x, lbl.y);
                }
            }
        }

        // 6. Visible Primary Navigation & Asterism Stars
        if (skyProjection && skyProjection.visible_stars) {
            for (const star of skyProjection.visible_stars) {
                if (!star.is_visible && star.alt_deg < 0) continue;
                const distFromCenter = Math.sqrt(star.x * star.x + star.y * star.y);
                if (distFromCenter > r + 4) continue;

                const isHovered = hoveredSkyStar && hoveredSkyStar.name === star.name;
                const isBright = star.magnitude <= 1.8;
                const starRadius = Math.max(1.8, (4.5 - star.magnitude * 0.75) * (isHovered ? 1.5 : 1.0));

                // Star Glow
                const glow = cCtx.createRadialGradient(star.x, star.y, 0, star.x, star.y, starRadius * 2.8);
                glow.addColorStop(0, star.color || '#ffffff');
                glow.addColorStop(1, 'transparent');
                cCtx.fillStyle = glow;
                cCtx.beginPath();
                cCtx.arc(star.x, star.y, starRadius * 2.8, 0, Math.PI * 2);
                cCtx.fill();

                // Star Core
                cCtx.fillStyle = star.color || (isDark ? '#ffffff' : '#0b0d11');
                cCtx.beginPath();
                cCtx.arc(star.x, star.y, starRadius, 0, Math.PI * 2);
                cCtx.fill();

                // Halo Ring around bright stars
                if (isBright || isHovered) {
                    cCtx.beginPath();
                    cCtx.arc(star.x, star.y, starRadius + 3.5, 0, Math.PI * 2);
                    cCtx.strokeStyle = isHovered 
                        ? (isDark ? '#38bdf8' : '#0284c7') 
                        : (isDark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.55)');
                    cCtx.lineWidth = 0.6;
                    cCtx.stroke();
                }

                // Hover Reticle
                if (isHovered) {
                    cCtx.beginPath();
                    cCtx.strokeStyle = isDark ? '#38bdf8' : '#0284c7';
                    cCtx.lineWidth = 1;
                    cCtx.strokeRect(star.x - 9, star.y - 9, 18, 18);
                }

                // Star Name Labels (for prominent stars or hovered star)
                if (star.magnitude <= 2.1 || isHovered) {
                    cCtx.font = `${isHovered ? 'bold 9.5px' : '8.5px'} 'JetBrains Mono', monospace`;
                    cCtx.fillStyle = isHovered 
                        ? (isDark ? '#38bdf8' : '#0284c7') 
                        : textMain;
                    cCtx.textAlign = 'left';
                    cCtx.fillText(star.name, star.x + starRadius + 4, star.y + 3);
                }
            }
        }

        // 7. Cardinal Compass Bearings on the Horizon Rim
        if (skyProjection && skyProjection.cardinal_bearings) {
            cCtx.font = "bold 10.5px 'JetBrains Mono', monospace";
            cCtx.textAlign = 'center';
            cCtx.textBaseline = 'middle';

            for (const c of skyProjection.cardinal_bearings) {
                const rad = c.az_deg * Math.PI / 180;
                const lx = -(r + 14) * Math.sin(rad);
                const ly = -(r + 14) * Math.cos(rad);

                cCtx.fillStyle = c.label === 'N' 
                    ? (isDark ? '#f87171' : '#dc2626') 
                    : textMuted;
                cCtx.fillText(c.label, lx, ly);
            }
        }

    } else if (constLayoutMode === 'POSTER') {
        // POSTER GRID CATALOG
        cCtx.font = 'bold 12px "JetBrains Mono", monospace';
        cCtx.fillStyle = strokeColor;
        cCtx.textAlign = 'center';
        cCtx.fillText("CONSTELLATIONS", 0, -320);

        cCtx.font = '8px "JetBrains Mono", monospace';
        cCtx.fillStyle = textMuted;
        cCtx.fillText("SOVEREIGN CELESTIAL VECTOR SET", 0, -305);

        cCtx.beginPath();
        cCtx.strokeStyle = isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)';
        cCtx.lineWidth = 1;
        cCtx.moveTo(-200, -295);
        cCtx.lineTo(200, -295);
        cCtx.stroke();

        cCtx.font = 'bold 9px "JetBrains Mono", monospace';
        cCtx.fillStyle = textMuted;
        cCtx.fillText("ZODIAC CONSTELLATIONS", 0, -280);

        const cols = 4;
        const colSpacing = 160;
        const rowSpacing = 140;

        CONSTELLATIONS_CATALOG.forEach((constell, index) => {
            let gridX, gridY;

            if (index < 12) {
                const c = index % cols;
                const r = Math.floor(index / cols);
                gridX = (c - 1.5) * colSpacing;
                gridY = -200 + r * rowSpacing;
            } else {
                const oIndex = index - 12;
                const c = oIndex % cols;
                const r = Math.floor(oIndex / cols);
                gridX = (c - 1.5) * colSpacing;
                gridY = 240 + r * rowSpacing;

                if (oIndex === 0) {
                    cCtx.font = 'bold 9px "JetBrains Mono", monospace';
                    cCtx.fillStyle = textMuted;
                    cCtx.textAlign = 'center';
                    cCtx.fillText("OTHER CONSTELLATIONS", 0, 160);

                    cCtx.beginPath();
                    cCtx.strokeStyle = isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)';
                    cCtx.moveTo(-200, 145);
                    cCtx.lineTo(200, 145);
                    cCtx.stroke();
                }
            }

            constell._renderX = gridX;
            constell._renderY = gridY;

            const matchSeason = (filterSeason === 'ALL' || constell.season === filterSeason);
            const matchPosition = (filterPosition === 'ALL' || constell.direction === filterPosition);
            const isMatch = matchSeason && matchPosition;
            const isSelected = selectedConstellation === constell;

            cCtx.save();
            cCtx.translate(gridX, gridY);

            cCtx.globalAlpha = isMatch ? (isSelected ? 1.0 : 0.88) : 0.12;

            if (isSelected) {
                cCtx.beginPath();
                cCtx.strokeStyle = strokeColor;
                cCtx.lineWidth = 1;
                cCtx.strokeRect(-65, -55, 130, 110);
            }

            if (showConstLines && constell.lines) {
                cCtx.strokeStyle = strokeColor;
                cCtx.lineWidth = isSelected ? 1.5 : 1.0;
                cCtx.setLineDash([3, 3]);

                constell.lines.forEach(([iA, iB]) => {
                    const sA = constell.stars[iA];
                    const sB = constell.stars[iB];
                    if (sA && sB) {
                        cCtx.beginPath();
                        cCtx.moveTo(sA.x, sA.y);
                        cCtx.lineTo(sB.x, sB.y);
                        cCtx.stroke();
                    }
                });
                cCtx.setLineDash([]);
            }

            constell.stars.forEach(st => {
                cCtx.beginPath();
                cCtx.arc(st.x, st.y, st.bright ? 3.5 : 2.0, 0, Math.PI * 2);
                cCtx.fillStyle = strokeColor;
                cCtx.fill();

                if (st.bright) {
                    cCtx.beginPath();
                    cCtx.arc(st.x, st.y, 6, 0, Math.PI * 2);
                    cCtx.strokeStyle = strokeColor;
                    cCtx.lineWidth = 0.6;
                    cCtx.stroke();
                }
            });

            cCtx.font = 'bold 9px "JetBrains Mono", monospace';
            cCtx.fillStyle = textMain;
            cCtx.textAlign = 'center';
            cCtx.fillText(constell.name, 0, 48);

            cCtx.restore();
        });

    } else {
        // CELESTIAL SPHERE DOME MODE
        cCtx.strokeStyle = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
        cCtx.lineWidth = 1;
        [100, 200, 300, 400].forEach(r => {
            cCtx.beginPath();
            cCtx.arc(0, 0, r, 0, Math.PI * 2);
            cCtx.stroke();
        });

        cCtx.beginPath();
        cCtx.moveTo(-450, 0); cCtx.lineTo(450, 0);
        cCtx.moveTo(0, -450); cCtx.lineTo(0, 450);
        cCtx.stroke();

        CONSTELLATIONS_CATALOG.forEach((constell, index) => {
            const angle = (index / CONSTELLATIONS_CATALOG.length) * Math.PI * 2;
            const dist = 180 + (index % 3) * 80;
            const sphereX = Math.cos(angle) * dist;
            const sphereY = Math.sin(angle) * dist;

            constell._renderX = sphereX;
            constell._renderY = sphereY;

            const matchSeason = (filterSeason === 'ALL' || constell.season === filterSeason);
            const matchPosition = (filterPosition === 'ALL' || constell.direction === filterPosition);
            const isMatch = matchSeason && matchPosition;
            const isSelected = selectedConstellation === constell;

            cCtx.save();
            cCtx.translate(sphereX, sphereY);
            cCtx.globalAlpha = isMatch ? (isSelected ? 1.0 : 0.85) : 0.12;

            if (showConstLines && constell.lines) {
                cCtx.strokeStyle = strokeColor;
                cCtx.lineWidth = 1.0;
                cCtx.setLineDash([2, 3]);
                constell.lines.forEach(([iA, iB]) => {
                    const sA = constell.stars[iA];
                    const sB = constell.stars[iB];
                    if (sA && sB) {
                        cCtx.beginPath();
                        cCtx.moveTo(sA.x, sA.y);
                        cCtx.lineTo(sB.x, sB.y);
                        cCtx.stroke();
                    }
                });
                cCtx.setLineDash([]);
            }

            constell.stars.forEach(st => {
                cCtx.beginPath();
                cCtx.arc(st.x, st.y, st.bright ? 3.0 : 1.8, 0, Math.PI * 2);
                cCtx.fillStyle = strokeColor;
                cCtx.fill();
            });

            cCtx.font = 'bold 8.5px "JetBrains Mono", monospace';
            cCtx.fillStyle = textMain;
            cCtx.textAlign = 'center';
            cCtx.fillText(constell.name, 0, 44);

            cCtx.restore();
        });
    }

    cCtx.restore();
    cCtx.restore();
}

function performConstHover(e) {
    const tooltip = document.getElementById('galaxy-tooltip');
    if (!cCanvas || cCanvas.offsetParent === null) {
        if (tooltip && !tooltip.classList.contains('hidden')) {
            tooltip.classList.add('hidden');
        }
        return;
    }

    const constView = document.getElementById('view-constellations');
    if (constView && constView.classList.contains('hidden')) {
        if (tooltip && !tooltip.classList.contains('hidden')) {
            tooltip.classList.add('hidden');
        }
        return;
    }

    if (constLayoutMode !== 'DOME') {
        if (tooltip && !tooltip.classList.contains('hidden')) {
            tooltip.classList.add('hidden');
        }
        return;
    }

    if (!skyProjection || !skyProjection.visible_stars) return;

    const rect = cCanvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    if (mx < 0 || mx > rect.width || my < 0 || my > rect.height) {
        if (tooltip && !tooltip.classList.contains('hidden')) {
            tooltip.classList.add('hidden');
        }
        if (hoveredSkyStar) {
            hoveredSkyStar = null;
            renderConstellations();
        }
        return;
    }

    const dpr = window.devicePixelRatio || 1;
    const cx = cCanvas.width / (2 * dpr);
    const cy = cCanvas.height / (2 * dpr);

    const invX = (mx - cx - constPanX) / constZoom;
    const invY = (my - cy - constPanY) / constZoom;

    let closest = null;
    let minDist = 18;

    for (const star of skyProjection.visible_stars) {
        if (!star.is_visible && star.alt_deg < 0) continue;
        const dx = star.x - invX;
        const dy = star.y - invY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < minDist) {
            minDist = dist;
            closest = star;
        }
    }

    const prevStar = hoveredSkyStar;
    hoveredSkyStar = closest;

    if (closest && tooltip) {
        tooltip.classList.remove('hidden');
        tooltip.style.left = `${e.clientX + 14}px`;
        tooltip.style.top = `${e.clientY - 10}px`;
        tooltip.innerHTML = `
            <div class="font-bold">${escapeHtml(closest.name)}</div>
            <div class="text-[9px] opacity-80">${escapeHtml(closest.constellation)} • Mag ${(closest.magnitude || 0).toFixed(2)}</div>
            <div class="text-[8px] opacity-75">Alt: ${(closest.alt_deg || 0).toFixed(1)}° • Az: ${(closest.az_deg || 0).toFixed(1)}°</div>
        `;
    } else if (tooltip && !tooltip.classList.contains('hidden')) {
        tooltip.classList.add('hidden');
    }

    if (prevStar !== closest) {
        renderConstellations();
    }
}

let constHoverRafId = null;
function handleConstHover(e) {
    if (constHoverRafId) return;
    constHoverRafId = requestAnimationFrame(() => {
        constHoverRafId = null;
        performConstHover(e);
    });
}

function setupConstInteractions() {
    if (constEventsBound || !cCanvas) return;
    constEventsBound = true;

    let constPointerDown = { x: 0, y: 0 };

    cCanvas.addEventListener('mouseleave', () => {
        hoveredSkyStar = null;
        const tooltip = document.getElementById('galaxy-tooltip');
        if (tooltip) tooltip.classList.add('hidden');
        renderConstellations();
    });

    cCanvas.addEventListener('mousedown', (e) => {
        if (e.button === 0) {
            constPointerDown = { x: e.clientX, y: e.clientY };
            isDraggingConst = true;
            constDragStartX = e.clientX - constPanX;
            constDragStartY = e.clientY - constPanY;
        }
    });

    cCanvas.addEventListener('click', (e) => {
        const dragDist = Math.hypot(e.clientX - constPointerDown.x, e.clientY - constPointerDown.y);
        if (dragDist > 6) return;

        const rect = cCanvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        const cx = cCanvas.width / (2 * dpr);
        const cy = cCanvas.height / (2 * dpr);

        if (constLayoutMode === 'DOME') {
            if (hoveredSkyStar && onSelectConstCallback) {
                const starDoc = {
                    id: `STAR-${hoveredSkyStar.name.toUpperCase().replace(/\s+/g, '-')}`,
                    doc_id: 'star-navigation-handbook',
                    name: `${hoveredSkyStar.name} (${hoveredSkyStar.constellation})`,
                    category: 'ASTRONOMY',
                    tags: ['CELESTIAL', 'NAV-STAR', hoveredSkyStar.constellation.toUpperCase()],
                    chapters: [
                        `Celestial Navigational Star: ${hoveredSkyStar.name}\nConstellation: ${hoveredSkyStar.constellation}\nApparent Magnitude: ${(hoveredSkyStar.magnitude || 0).toFixed(2)}\nAltitude: ${(hoveredSkyStar.alt_deg || 0).toFixed(1)}°\nAzimuth: ${(hoveredSkyStar.az_deg || 0).toFixed(1)}°\n\nPart of the sovereign Star Navigation & Celestial Lore Handbook. This bright beacon provides azimuth alignment and celestial wayfinding across navigational corridors.`,
                        `Astrometry & Equatorial Coordinates:\nRight Ascension / Declination converted via local sidereal time (LST) and terrestrial latitude.\nObserved from Lat ${skyLat.toFixed(2)}°, Lon ${skyLon.toFixed(2)}°.`
                    ],
                    provenance: {
                        source: "Mazzaroth Astrometry Engine",
                        publisher: "Public Domain Astronomy Collective",
                        license: "public-domain",
                        retrieved_date: "2026-09-30"
                    }
                };
                onSelectConstCallback(starDoc);
            }
        } else {
            const mx = (e.clientX - rect.left - cx - constPanX) / constZoom;
            const my = (e.clientY - rect.top - cy - constPanY) / constZoom;

            let hit = null;
            for (let c of CONSTELLATIONS_CATALOG) {
                const rx = c._renderX || 0;
                const ry = c._renderY || 0;
                if (Math.abs(mx - rx) < 60 && Math.abs(my - ry) < 50) {
                    hit = c;
                    break;
                }
            }

            if (hit) {
                selectedConstellation = hit;
                if (onSelectConstCallback) {
                    onSelectConstCallback({
                        id: hit.id,
                        name: `${hit.name} (${hit.category})`,
                        tags: [hit.season, hit.direction, "CONSTELLATION"],
                        chapters: [
                            hit.desc,
                            `Chapter 2: Celestial Astrometry catalog registers ${hit.stars.length} principal stars anchored in celestial quadrant ${hit.direction}. Optimal observation zenith aligns with the ${hit.season} sky.`,
                            `Chapter 3: Star catalog identifiers: ${hit.stars.map(s => s.name).join(', ')}.`
                        ],
                        connections: ["NEXUS-0"]
                    });
                }
                renderConstellations();
            }
        }
    });

    window.addEventListener('mousemove', (e) => {
        if (isDraggingConst) {
            constPanX = e.clientX - constDragStartX;
            constPanY = e.clientY - constDragStartY;
            renderConstellations();
        } else {
            handleConstHover(e);
        }
    });

    window.addEventListener('mouseup', () => {
        isDraggingConst = false;
    });

    cCanvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.12 : 0.89;
        constZoom = Math.max(0.3, Math.min(4.0, constZoom * factor));
        renderConstellations();
    }, { passive: false });
}

/* ========================================================================= */
/* 4. SOVEREIGN CARTOGRAPHY MAP MODULE                                       */
/* ========================================================================= */
let mCanvas = null;
let mCtx = null;
let mapZoom = 1.0;
let mapPanX = 0;
let mapPanY = 0;
let isDraggingMap = false;
let mapDragStartX = 0;
let mapDragStartY = 0;
let showGraticule = true;
let onSelectGeocacheCallback = null;
let mapEventsBound = false;

// Dual-Mode Map Operating State
let mapOperatingMode = 'HEXAGON'; // 'HEXAGON' | 'OFFLINE'
let activeMapDatasetKey = 'TOTAL';
let hoveredHex = null;
let hoveredCountry = null;
let selectedMapRegion = null;
let selectedCountry = null;
let hexWorldGrid = [];

export const MAP_DATASETS = {
    "TOTAL": {
        id: "TOTAL",
        title: "TOTAL CHRISTIAN POPULATION (~2.42B)",
        metricLabel: "Adherents Worldwide",
        regions: {
            "NA": { name: "North America", count: "260,000,000", pct: "70.2%", intensity: 0.78, chapters: ["North America contains approximately 260M Christian adherents across the United States and Canada, representing an influential history of Protestant, Evangelical, and Catholic settlement.", "Chapter 2: Major manuscript holding centers include the Smithsonian collections, Princeton Theological Seminary archives, and Harvard Houghton codices."] },
            "LA": { name: "Latin America", count: "592,000,000", pct: "83.4%", intensity: 0.95, chapters: ["Latin America holds the largest contiguous concentration of Christian believers on Earth, exceeding 592M adherents across Brazil, Mexico, Colombia, and Argentina.", "Chapter 2: Primarily Roman Catholic (approx 70%) with a surging Evangelical and Pentecostal demographic expanding across urban coastal corridors."] },
            "EU": { name: "Europe", count: "540,000,000", pct: "72.1%", intensity: 0.82, chapters: ["Europe represents the historic cradle of both Western Catholic and Eastern Orthodox traditions, accounting for approximately 540M adherents.", "Chapter 2: Contains foundational archival centers: the Vatican Apostolic Library (Rome), Mt. Athos monasteries (Greece), and the British Library (London)."] },
            "AF": { name: "Sub-Saharan Africa", count: "685,000,000", pct: "62.8%", intensity: 0.98, chapters: ["Sub-Saharan Africa is currently the global epicentre of numerical Christian growth, with over 685M believers across Nigeria, DRC, Ethiopia, Kenya, and South Africa.", "Chapter 2: Features ancient continuous Christian heritage in the Ethiopian Orthodox Tewahedo Church dating back to the 4th century Axumite Kingdom."] },
            "ME": { name: "Middle East & Levant", count: "18,500,000", pct: "3.2%", intensity: 0.40, chapters: ["The geographic birthplace of the faith, retaining ancient Apostolic communities: Syriac, Coptic, Armenian, Maronite, and Melkite churches.", "Chapter 2: Anchors of early Christian literature: St. Catherine's Monastery (Sinai Codex Sinaiticus), the Patriarchate of Jerusalem, and Antioch."] },
            "AP": { name: "Asia-Pacific", count: "380,000,000", pct: "8.9%", intensity: 0.55, chapters: ["Asia-Pacific hosts approximately 380M Christians, with massive concentrations in the Philippines (~90M, 85%), China (est. 60-80M), South Korea (~14M, 28%), and India (~32M).", "Chapter 2: Dynamic diversity between ancient St. Thomas Christian communities in Kerala and vibrant house church networks across East Asia."] }
        }
    },
    "CATHOLIC": {
        id: "CATHOLIC",
        title: "ROMAN CATHOLIC CHURCH (~1.38B)",
        metricLabel: "Catholic Baptized Population",
        regions: {
            "NA": { name: "North America", count: "82,000,000", pct: "22.1%", intensity: 0.60, chapters: ["North American Catholicism comprises approximately 72M in the US and 10M in Canada, concentrated in historic urban dioceses and Hispanic populations."] },
            "LA": { name: "Latin America", count: "480,000,000", pct: "67.5%", intensity: 0.96, chapters: ["Home to nearly 39% of the world's Catholic population. Brazil is the largest single Catholic nation with over 120M baptized adherents."] },
            "EU": { name: "Europe", count: "260,000,000", pct: "34.8%", intensity: 0.85, chapters: ["Centered at the Holy See in Vatican City, with high historical density in Italy, Spain, France, Poland, Portugal, and Ireland."] },
            "AF": { name: "Sub-Saharan Africa", count: "240,000,000", pct: "22.0%", intensity: 0.88, chapters: ["Rapidly expanding dioceses across the Democratic Republic of Congo, Nigeria, Uganda, and Tanzania, supplying global missionary vocations."] },
            "ME": { name: "Middle East & Levant", count: "3,800,000", pct: "0.8%", intensity: 0.35, chapters: ["Eastern Rite Catholic jurisdictions including the Maronite Church of Lebanon, the Melkite Greek Catholic Church, and the Chaldean Catholic Church."] },
            "AP": { name: "Asia-Pacific", count: "145,000,000", pct: "3.4%", intensity: 0.65, chapters: ["Predominant in the Philippines (85M, third largest in world), Timor-Leste (98%), with significant communities in Vietnam and South Korea."] }
        }
    },
    "PROTESTANT": {
        id: "PROTESTANT",
        title: "PROTESTANT & EVANGELICAL (~900M)",
        metricLabel: "Protestant & Independent Adherents",
        regions: {
            "NA": { name: "North America", count: "165,000,000", pct: "44.6%", intensity: 0.90, chapters: ["Broad historic spectrum of Reformed, Baptist, Methodist, Lutheran, and modern non-denominational evangelical movements."] },
            "LA": { name: "Latin America", count: "105,000,000", pct: "14.8%", intensity: 0.70, chapters: ["Remarkable demographic expansion over the last four decades, particularly strong in Brazil, Guatemala, and urban hubs."] },
            "EU": { name: "Europe", count: "95,000,000", pct: "12.7%", intensity: 0.65, chapters: ["Historic cradle of the Protestant Reformation: Lutheran Nordic nations, Anglican British Isles, and Reformed Germanic cantons."] },
            "AF": { name: "Sub-Saharan Africa", count: "390,000,000", pct: "35.7%", intensity: 0.98, chapters: ["The largest continental population of Protestants globally, characterized by dynamic Anglican, Methodist, and Pentecostal assemblies."] },
            "ME": { name: "Middle East & Levant", count: "1,200,000", pct: "0.2%", intensity: 0.20, chapters: ["Small historical missionary communities and modern expatriate fellowships in the Persian Gulf."] },
            "AP": { name: "Asia-Pacific", count: "144,000,000", pct: "3.4%", intensity: 0.60, chapters: ["Prominent Presbyterian and Methodist heritages in South Korea, alongside massive independent and house church networks in mainland China."] }
        }
    },
    "ORTHODOX": {
        id: "ORTHODOX",
        title: "EASTERN & ORIENTAL ORTHODOXY (~300M)",
        metricLabel: "Orthodox Communion Adherents",
        regions: {
            "NA": { name: "North America", count: "6,500,000", pct: "1.7%", intensity: 0.35, chapters: ["Immigrant diaspora dioceses (Greek, Russian, Antiochian, Coptic) preserving ancient Byzantine and Oriental liturgies."] },
            "LA": { name: "Latin America", count: "1,500,000", pct: "0.2%", intensity: 0.20, chapters: ["Orthodox parish communities established primarily in São Paulo, Buenos Aires, and Mexico City."] },
            "EU": { name: "Europe", count: "185,000,000", pct: "24.7%", intensity: 0.95, chapters: ["Heartland of Eastern Orthodoxy: Russia, Greece, Romania, Serbia, Bulgaria, Ukraine, and Georgia. Governed by autocephalous synods."] },
            "AF": { name: "Sub-Saharan Africa", count: "55,000,000", pct: "5.0%", intensity: 0.85, chapters: ["Dominated by the ancient Ethiopian Orthodox Tewahedo Church (approx 45M) and Eritrean Church, preserving Ge'ez liturgical manuscripts."] },
            "ME": { name: "Middle East & Levant", count: "13,500,000", pct: "2.3%", intensity: 0.75, chapters: ["The historic Coptic Orthodox Church of Egypt (approx 10M), the Greek Orthodox Patriarchate of Antioch, and the Armenian Apostolic Church."] },
            "AP": { name: "Asia-Pacific", count: "38,500,000", pct: "0.9%", intensity: 0.40, chapters: ["The ancient St. Thomas Christians of the Malankara Orthodox Syrian Church in Kerala, India (dating traditionally to 52 AD)."] }
        }
    },
    "MANUSCRIPTS": {
        id: "MANUSCRIPTS",
        title: "ANCIENT BIBLICAL CODICES & REPOSITORIES",
        metricLabel: "Primary Manuscript Hubs",
        regions: {
            "ME": { name: "Sinai & Levant Hubs", count: "St. Catherine's & Jerusalem", pct: "4th-10th Cent.", intensity: 1.0, chapters: ["Sinai holds Codex Sinaiticus (c. 330-360 AD), the Syriac Sinaiticus, and thousands of intact uncial fragments. The Dead Sea Scrolls are preserved in Jerusalem."] },
            "EU": { name: "Vatican, London & Athos", count: "Codex Vaticanus & Alexandrinus", pct: "Primary Uncials", intensity: 0.98, chapters: ["The Vatican Apostolic Library houses Codex Vaticanus B (c. 325 AD). The British Library preserves Codex Alexandrinus and Sinaiticus leaves."] },
            "AF": { name: "Alexandria & Lake Tana", count: "Coptic & Ge'ez Codices", pct: "3rd-14th Cent.", intensity: 0.90, chapters: ["The Coptic Museum and monastery archives of Wadi El Natrun preserve Sahidic and Bohairic papyri. Lake Tana island monasteries house illuminated Ge'ez Gospels."] },
            "NA": { name: "Smithsonian & Chester Beatty", count: "Papyrus 45, 46, 47", pct: "2nd-3rd Cent.", intensity: 0.70, chapters: ["North American and Dublin collections host the earliest known Pauline epistles and Gospel papyri fragments, demonstrating extraordinary textual reliability."] },
            "LA": { name: "Colonial Cathedrals", count: "Polyglot Bibles", pct: "16th Cent.", intensity: 0.40, chapters: ["Puebla and Lima archives maintain Antwerp and London Polyglot editions utilized for missionary translation work."] },
            "AP": { name: "Kerala Nasrani Archives", count: "Peshitta Papyri", pct: "Early Syriac", intensity: 0.55, chapters: ["Palm-leaf manuscripts and copper plate charters preserving the East Syriac Peshitta tradition in south India."] }
        }
    }
};

export const COUNTRY_DATA = {
    "US": { id: "US", name: "United States", flag: "🇺🇸", region: "NA", lon: -95, lat: 38, count: "230,000,000", pct: "70.6%", centers: "Smithsonian, Princeton Seminary, Houghton Library", chapters: ["The United States holds one of the most diverse concentrations of Christian traditions globally, spanning Protestant, Evangelical, Roman Catholic, and Eastern Orthodox communities.", "Chapter 2: Major archival collections include the Chester Beatty papyri facsimiles, the Morgan Library Gutenberg Bibles, and Princeton Theological Seminary cuneiform and uncial archives."] },
    "CA": { id: "CA", name: "Canada", flag: "🇨🇦", region: "NA", lon: -105, lat: 55, count: "22,000,000", pct: "57.5%", centers: "Toronto Pontifical Institute, McGill, Laval", chapters: ["Canada retains historic Catholic foundations in Quebec dating to 1608 alongside Anglican and Presbyterian settlements in Ontario and Maritime provinces.", "Chapter 2: Contains prominent rare book holdings at the Pontifical Institute of Mediaeval Studies (Toronto) and McGill University Rare Books."] },
    "MX": { id: "MX", name: "Mexico", flag: "🇲🇽", region: "NA", lon: -102, lat: 23, count: "115,000,000", pct: "89.3%", centers: "Basilica of Guadalupe, Puebla Cathedral Library", chapters: ["Mexico has the second-largest Catholic population worldwide, anchored historically in 16th-century Franciscan and Dominican missionary foundations.", "Chapter 2: Houses the historic Biblioteca Palafoxiana in Puebla (founded 1646), the first public library in the Americas preserving polyglot scripture codices."] },
    "BR": { id: "BR", name: "Brazil", flag: "🇧🇷", region: "LA", lon: -52, lat: -14, count: "180,000,000", pct: "86.8%", centers: "Aparecida National Sanctuary, São Paulo Archdiocesan Archives", chapters: ["Brazil is home to the largest total Roman Catholic community on Earth (approx 120M) alongside a dynamic Evangelical and Pentecostal demographic exceeding 50M.", "Chapter 2: Major centers include the National Sanctuary of Aparecida and Rio de Janeiro Benedictine Monastery collections."] },
    "CO": { id: "CO", name: "Colombia", flag: "🇨🇴", region: "LA", lon: -73, lat: 4, count: "45,000,000", pct: "92.1%", centers: "Bogotá Archdiocesan Archive, Las Lajas Sanctuary", chapters: ["Colombia has maintained a continuous Catholic cultural heritage since the 16th century, preserving early missionary catechetical manuscripts."] },
    "AR": { id: "AR", name: "Argentina", flag: "🇦🇷", region: "LA", lon: -64, lat: -34, count: "36,000,000", pct: "80.0%", centers: "Buenos Aires Metropolitan Cathedral, Jesuit Reductions", chapters: ["Argentina features deep Jesuit historical roots across the Rio de la Plata, with historic archival repositories in Córdoba and Buenos Aires."] },
    "GB": { id: "GB", name: "United Kingdom", flag: "🇬🇧", region: "EU", lon: -2, lat: 54, count: "33,000,000", pct: "48.0%", centers: "British Library, Oxford Bodleian, Cambridge", chapters: ["The United Kingdom preserves some of the world's most critical biblical codices: Codex Alexandrinus (5th c.) and major leaves of Codex Sinaiticus (4th c.) at the British Library.", "Chapter 2: The Bodleian Library at Oxford houses extensive Greek, Latin, and Ge'ez scripture manuscripts."] },
    "DE": { id: "DE", name: "Germany", flag: "🇩🇪", region: "EU", lon: 10, lat: 51, count: "43,000,000", pct: "52.0%", centers: "Wittenberg Luther House, Gutenberg Museum Mainz", chapters: ["Germany is the historic cradle of the Protestant Reformation (1517). Mainz produced the Gutenberg 42-Line Bible (1455), the first major book printed using movable metal type."] },
    "FR": { id: "FR", name: "France", flag: "🇫🇷", region: "EU", lon: 2, lat: 47, count: "36,000,000", pct: "54.0%", centers: "Bibliothèque Nationale de France, Cluny, Avignon", chapters: ["The Bibliothèque Nationale de France in Paris preserves Codex Ephraemi Rescriptus (5th c.) and irreplaceable Carolingian illuminated Gospel books."] },
    "IT": { id: "IT", name: "Italy & Vatican", flag: "🇮🇹", region: "EU", lon: 12.5, lat: 42, count: "48,000,000", pct: "80.5%", centers: "Vatican Apostolic Library, St. Peter's, Roman Catacombs", chapters: ["The Vatican Apostolic Library houses Codex Vaticanus Graecus 1209 (c. 325 AD), one of the oldest and most authoritative Greek manuscripts of the Bible."] },
    "ES": { id: "ES", name: "Spain", flag: "🇪🇸", region: "EU", lon: -4, lat: 40, count: "34,000,000", pct: "72.0%", centers: "El Escorial Royal Library, Complutensian Polyglot", chapters: ["Spain was the birthplace of the Complutensian Polyglot Bible (1514-1517), the first printed multi-language edition of the entire Bible (Hebrew, Greek, Aramaic, Latin)."] },
    "PL": { id: "PL", name: "Poland", flag: "🇵🇱", region: "EU", lon: 19, lat: 52, count: "33,000,000", pct: "88.0%", centers: "Jasna Góra Monastery, Jagiellonian Library", chapters: ["Poland has one of the highest densities of Catholic adherence in Europe, preserving historic Latin and Polish scripture translations from the 15th century."] },
    "GR": { id: "GR", name: "Greece", flag: "🇬🇷", region: "EU", lon: 22, lat: 39, count: "10,000,000", pct: "93.0%", centers: "Mt. Athos Monasteries, Patmos Apocalypse Grotto", chapters: ["Mt. Athos (Holy Mountain) autonomous monastic republic preserves over 15,000 Byzantine and post-Byzantine Greek biblical manuscripts."] },
    "UA": { id: "UA", name: "Ukraine", flag: "🇺🇦", region: "EU", lon: 31, lat: 49, count: "30,000,000", pct: "78.0%", centers: "Kyiv Pechersk Lavra, Ostrog Bible Archives", chapters: ["Home to the Ostrog Bible (1581), the first complete printed edition of the Old and New Testaments in Church Slavonic."] },
    "NG": { id: "NG", name: "Nigeria", flag: "🇳🇬", region: "AF", lon: 8, lat: 9, count: "95,000,000", pct: "46.5%", centers: "Lagos Theological Hubs, Jos Archival Center", chapters: ["Nigeria possesses the largest Christian population on the African continent, featuring massive Anglican, Catholic, and Pentecostal assemblies."] },
    "CD": { id: "CD", name: "DR Congo", flag: "🇨🇩", region: "AF", lon: 23, lat: -2, count: "85,000,000", pct: "92.0%", centers: "Kinshasa Archdiocesan Archive, Kisangani", chapters: ["The Democratic Republic of the Congo has the largest Catholic population in Africa and a rapidly growing theological faculty network."] },
    "ET": { id: "ET", name: "Ethiopia", flag: "🇪🇹", region: "AF", lon: 39, lat: 9, count: "65,000,000", pct: "62.0%", centers: "Axum St. Mary of Zion, Lake Tana Monasteries, Lalibela", chapters: ["The Ethiopian Orthodox Tewahedo Church preserves an ancient continuous tradition dating back to King Ezana of Axum (c. 330 AD), with thousands of illuminated Ge'ez Gospel codices."] },
    "KE": { id: "KE", name: "Kenya", flag: "🇰🇪", region: "AF", lon: 37, lat: 0, count: "43,000,000", pct: "85.0%", centers: "Nairobi Theological Colleges", chapters: ["Kenya serves as a central publishing and translation crossroads for over 60 East African languages."] },
    "ZA": { id: "ZA", name: "South Africa", flag: "🇿🇦", region: "AF", lon: 25, lat: -29, count: "44,000,000", pct: "78.0%", centers: "Cape Town Archives, Genadendal Mission", chapters: ["South Africa maintains deep archival collections from early Dutch Reformed, Anglican, and Moravian missionary translation initiatives."] },
    "EG": { id: "EG", name: "Egypt", flag: "🇪🇬", region: "ME", lon: 30, lat: 27, count: "11,000,000", pct: "10.0%", centers: "Coptic Orthodox Patriarchate, Wadi El Natrun, St. Catherine (Sinai)", chapters: ["Egypt is home to the ancient Coptic Orthodox Church founded by St. Mark the Evangelist. The desert monasteries of Wadi El Natrun and Sinai preserve 3rd-century Sahidic and Bohairic papyri."] },
    "IL": { id: "IL", name: "Israel & Palestine", flag: "🇮🇱", region: "ME", lon: 35.2, lat: 31.8, count: "300,000", pct: "2.5%", centers: "Jerusalem Holy Sepulchre, Shrine of the Book (Dead Sea Scrolls)", chapters: ["The historic geographic ground zero of both the Old and New Testaments. Jerusalem holds the Dead Sea Scrolls (dating from 3rd c. BC to 1st c. AD)."] },
    "LB": { id: "LB", name: "Lebanon & Syria", flag: "🇱🇧", region: "ME", lon: 35.8, lat: 33.8, count: "2,500,000", pct: "36.0%", centers: "Maronite Bkerké Patriarchate, Antiochian Patriarchate", chapters: ["Preserves ancient Eastern Rite Catholic and Orthodox heritage in Syriac, Aramaic, and Arabic liturgical traditions."] },
    "TR": { id: "TR", name: "Turkey", flag: "🇹🇷", region: "ME", lon: 35, lat: 39, count: "300,000", pct: "0.4%", centers: "Ecumenical Patriarchate of Constantinople, Seven Churches of Asia", chapters: ["Asia Minor was the setting for the missionary journeys of Paul and the Seven Churches of Revelation (Ephesus, Smyrna, Pergamum, etc.)."] },
    "SA": { id: "SA", name: "Saudi Arabia & Gulf", flag: "🇸🇦", region: "ME", lon: 45, lat: 24, count: "2,200,000", pct: "4.0%", centers: "Historic Najran Inscriptions, Expatriate Fellowships", chapters: ["Features pre-Islamic Christian inscriptions in Najran alongside international expatriate church communities."] },
    "PH": { id: "PH", name: "Philippines", flag: "🇵🇭", region: "AP", lon: 122, lat: 13, count: "92,000,000", pct: "85.0%", centers: "San Agustin Church Manila, Santo Niño de Cebu", chapters: ["The Philippines is the largest Christian nation in Asia (approx 85M Catholics, 10M Protestants), rooted in 1521 Spanish foundations."] },
    "CN": { id: "CN", name: "China", flag: "🇨🇳", region: "AP", lon: 104, lat: 35, count: "70,000,000", pct: "5.0%", centers: "Amity Printing Company Nanjing, Xi'an Nestorian Stele", chapters: ["China hosts the Amity Printing Company in Nanjing (over 200 million Bibles printed in 100+ languages). The Xi'an Stele records Christian presence dating back to 635 AD (Tang Dynasty)."] },
    "IN": { id: "IN", name: "India", flag: "🇮🇳", region: "AP", lon: 79, lat: 21, count: "32,000,000", pct: "2.4%", centers: "St. Thomas Mount (Chennai), Malankara Archives (Kerala)", chapters: ["The St. Thomas Christians of Kerala trace their tradition directly to the Apostle Thomas arriving in Muziris (52 AD), preserving ancient East Syriac and Malayalam manuscripts."] },
    "KR": { id: "KR", name: "South Korea", flag: "🇰🇷", region: "AP", lon: 128, lat: 36, count: "14,000,000", pct: "28.0%", centers: "Seoul Theological Centers, Yanghwajin Martyr Archives", chapters: ["South Korea has an extraordinary history of self-initiated Christian learning in the late 18th century, becoming one of the largest missionary-sending nations in the world."] },
    "JP": { id: "JP", name: "Japan", flag: "🇯🇵", region: "AP", lon: 138, lat: 37, count: "2,000,000", pct: "1.5%", centers: "Nagasaki Kakure Kirishitan Sites, Oura Cathedral", chapters: ["Features the remarkable history of the Hidden Christians (Kakure Kirishitan) who preserved their faith and Latin/Portuguese prayers underground for over 250 years."] },
    "RU": { id: "RU", name: "Russia & Siberia", flag: "🇷🇺", region: "AP", lon: 95, lat: 60, count: "105,000,000", pct: "71.0%", centers: "Moscow Patriarchate, Trinity Lavra of St. Sergius, St. Petersburg", chapters: ["Houses ancient Slavic uncial manuscripts and historic Eastern Orthodox liturgical traditions spanning Eurasia.", "Chapter 2: The National Library of Russia in St. Petersburg preserves leaves of Codex Sinaiticus, Codex Petropolitanus Purpureus (6th c.), and the Ostromir Gospels (1056 AD)."] },
    "ID": { id: "ID", name: "Indonesia", flag: "🇮🇩", region: "AP", lon: 118, lat: -2, count: "29,000,000", pct: "10.5%", centers: "North Sumatra Batak Church (HKBP), Moluccas Dioceses", chapters: ["Indonesia has a vibrant Christian population exceeding 29 million, with major concentrations in North Sumatra, North Sulawesi, and Papua."] },
    "AU": { id: "AU", name: "Australia", flag: "🇦🇺", region: "AP", lon: 134, lat: -25, count: "11,000,000", pct: "44.0%", centers: "St. Mary's Cathedral Sydney, Australian Bible Society", chapters: ["Australia maintains extensive Pacific Bible translation archives and historical missionary records across Indigenous and diaspora communities."] },
    "CU": { id: "CU", name: "Cuba & Caribbean", flag: "🇨🇺", region: "NA", lon: -79, lat: 22, count: "6,800,000", pct: "60.0%", centers: "Havana Cathedral Archives, Santiago de Cuba", chapters: ["Cuba preserves early 16th-century Spanish colonial missions and diocesan registries dating back to the bishopric of Baracoa (1518)."] },
    "GT": { id: "GT", name: "Central America", flag: "🇬🇹", region: "NA", lon: -89, lat: 14.5, count: "42,000,000", pct: "86.0%", centers: "Antigua Guatemala, San Salvador Cathedral", chapters: ["Central America spans historic missionary hubs across Guatemala, Honduras, El Salvador, Nicaragua, Costa Rica, and Panama, retaining extensive colonial manuscripts."] }
};

export const COUNTRY_BOUNDS = {
    "JP": { minLon: 128.0, maxLon: 146.0, minLat: 30.5, maxLat: 45.6 },
    "KR": { minLon: 124.3, maxLon: 130.9, minLat: 33.1, maxLat: 38.7 },
    "CN": { minLon: 73.4, maxLon: 135.1, minLat: 18.0, maxLat: 49.0 },
    "RU": { minLon: 28.0, maxLon: 180.0, minLat: 50.0, maxLat: 77.7 },
    "PH": { minLon: 116.9, maxLon: 126.6, minLat: 4.6, maxLat: 21.2 },
    "ID": { minLon: 95.0, maxLon: 141.1, minLat: -11.1, maxLat: 6.0 },
    "IN": { minLon: 68.1, maxLon: 97.4, minLat: 6.7, maxLat: 35.5 },
    "AU": { minLon: 112.9, maxLon: 153.7, minLat: -43.7, maxLat: -10.0 },
    "GB": { minLon: -8.8, maxLon: 1.8, minLat: 49.9, maxLat: 60.9 },
    "FR": { minLon: -5.0, maxLon: 8.5, minLat: 42.3, maxLat: 51.1 },
    "DE": { minLon: 5.8, maxLon: 15.1, minLat: 47.2, maxLat: 55.1 },
    "IT": { minLon: 6.6, maxLon: 18.6, minLat: 36.6, maxLat: 47.1 },
    "ES": { minLon: -9.5, maxLon: 3.4, minLat: 36.0, maxLat: 43.8 },
    "PL": { minLon: 14.1, maxLon: 24.2, minLat: 49.0, maxLat: 54.9 },
    "GR": { minLon: 19.3, maxLon: 28.5, minLat: 34.7, maxLat: 41.8 },
    "UA": { minLon: 22.1, maxLon: 40.3, minLat: 44.3, maxLat: 52.4 },
    "US": { minLon: -125.0, maxLon: -66.9, minLat: 24.5, maxLat: 49.4 },
    "CA": { minLon: -141.0, maxLon: -52.6, minLat: 49.5, maxLat: 72.0 },
    "MX": { minLon: -117.5, maxLon: -86.7, minLat: 14.5, maxLat: 32.7 },
    "GT": { minLon: -92.3, maxLon: -77.2, minLat: 7.2, maxLat: 18.0 },
    "CU": { minLon: -85.0, maxLon: -74.1, minLat: 19.8, maxLat: 23.4 },
    "BR": { minLon: -74.0, maxLon: -34.7, minLat: -33.8, maxLat: 5.3 },
    "CO": { minLon: -79.1, maxLon: -66.9, minLat: -4.3, maxLat: 13.4 },
    "AR": { minLon: -73.6, maxLon: -53.6, minLat: -55.1, maxLat: -21.8 },
    "EG": { minLon: 24.7, maxLon: 36.9, minLat: 22.0, maxLat: 31.7 },
    "NG": { minLon: 2.6, maxLon: 14.7, minLat: 4.2, maxLat: 13.9 },
    "CD": { minLon: 12.2, maxLon: 31.3, minLat: -13.5, maxLat: 5.4 },
    "ET": { minLon: 33.0, maxLon: 48.0, minLat: 3.4, maxLat: 14.9 },
    "KE": { minLon: 33.9, maxLon: 41.9, minLat: -4.7, maxLat: 5.1 },
    "ZA": { minLon: 16.4, maxLon: 32.9, minLat: -34.9, maxLat: -22.1 },
    "IL": { minLon: 34.2, maxLon: 35.9, minLat: 29.4, maxLat: 33.3 },
    "LB": { minLon: 35.1, maxLon: 42.4, minLat: 32.5, maxLat: 37.3 },
    "TR": { minLon: 25.6, maxLon: 44.9, minLat: 35.8, maxLat: 42.2 },
    "SA": { minLon: 34.5, maxLon: 55.7, minLat: 16.3, maxLat: 32.2 }
};

export const MAP_HOTSPOTS = {
    "TOTAL": [
        { lon: -95.0, lat: 38.0, code: "US", weight: 1.0 },
        { lon: -105.0, lat: 55.0, code: "CA", weight: 0.85 },
        { lon: -102.0, lat: 23.0, code: "MX", weight: 0.90 },
        { lon: -52.0, lat: -14.0, code: "BR", weight: 1.0 },
        { lon: -73.0, lat: 4.0, code: "CO", weight: 0.88 },
        { lon: -64.0, lat: -34.0, code: "AR", weight: 0.88 },
        { lon: 12.5, lat: 42.0, code: "IT", weight: 1.0 },
        { lon: 10.0, lat: 51.0, code: "DE", weight: 0.95 },
        { lon: -2.0, lat: 54.0, code: "GB", weight: 0.92 },
        { lon: 2.0, lat: 47.0, code: "FR", weight: 0.90 },
        { lon: 8.0, lat: 9.0, code: "NG", weight: 1.0 },
        { lon: 23.0, lat: -2.0, code: "CD", weight: 0.98 },
        { lon: 39.0, lat: 9.0, code: "ET", weight: 0.95 },
        { lon: 30.0, lat: 27.0, code: "EG", weight: 0.92 },
        { lon: 35.2, lat: 31.8, code: "IL", weight: 1.0 },
        { lon: 122.0, lat: 13.0, code: "PH", weight: 1.0 },
        { lon: 104.0, lat: 35.0, code: "CN", weight: 0.90 },
        { lon: 95.0, lat: 60.0, code: "RU", weight: 0.92 },
        { lon: 79.0, lat: 21.0, code: "IN", weight: 0.88 },
        { lon: 128.0, lat: 36.0, code: "KR", weight: 0.92 },
        { lon: 138.0, lat: 37.0, code: "JP", weight: 0.80 },
        { lon: 134.0, lat: -25.0, code: "AU", weight: 0.85 }
    ],
    "CATHOLIC": [
        { lon: 12.5, lat: 42.0, code: "IT", weight: 1.0 },
        { lon: -4.0, lat: 40.0, code: "ES", weight: 0.95 },
        { lon: -52.0, lat: -14.0, code: "BR", weight: 1.0 },
        { lon: -102.0, lat: 23.0, code: "MX", weight: 0.98 },
        { lon: 122.0, lat: 13.0, code: "PH", weight: 1.0 },
        { lon: 23.0, lat: -2.0, code: "CD", weight: 0.95 },
        { lon: 19.0, lat: 52.0, code: "PL", weight: 0.92 }
    ],
    "PROTESTANT": [
        { lon: -95.0, lat: 38.0, code: "US", weight: 1.0 },
        { lon: 10.0, lat: 51.0, code: "DE", weight: 0.95 },
        { lon: -2.0, lat: 54.0, code: "GB", weight: 0.92 },
        { lon: 8.0, lat: 9.0, code: "NG", weight: 1.0 },
        { lon: 37.0, lat: 0.0, code: "KE", weight: 0.92 },
        { lon: 128.0, lat: 36.0, code: "KR", weight: 0.95 }
    ],
    "ORTHODOX": [
        { lon: 22.0, lat: 39.0, code: "GR", weight: 1.0 },
        { lon: 95.0, lat: 60.0, code: "RU", weight: 0.98 },
        { lon: 39.0, lat: 9.0, code: "ET", weight: 1.0 },
        { lon: 30.0, lat: 27.0, code: "EG", weight: 0.95 },
        { lon: 31.0, lat: 49.0, code: "UA", weight: 0.92 },
        { lon: 35.8, lat: 33.8, code: "LB", weight: 0.90 }
    ],
    "MANUSCRIPTS": [
        { lon: 30.0, lat: 27.0, code: "EG", weight: 1.0 },
        { lon: 35.2, lat: 31.8, code: "IL", weight: 1.0 },
        { lon: 12.5, lat: 42.0, code: "IT", weight: 1.0 },
        { lon: -2.0, lat: 54.0, code: "GB", weight: 0.95 },
        { lon: 22.0, lat: 39.0, code: "GR", weight: 0.95 },
        { lon: 39.0, lat: 9.0, code: "ET", weight: 0.92 }
    ]
};

export function registerMapDataset(key, data) {
    if (!key || !data) return;
    MAP_DATASETS[key] = data;
}

export function getMapOperatingMode() {
    return mapOperatingMode;
}

export function getActiveMapDataset() {
    return MAP_DATASETS[activeMapDatasetKey];
}

const REGION_POLYGONS = {
    "NA": [
        // North America Main (USA, Canada, Alaska, Northern Mexico)
        [[-168, 65], [-160, 71], [-140, 70], [-120, 70], [-90, 70], [-80, 62], [-65, 58], [-55, 48], [-65, 44], [-75, 38], [-80, 26], [-82, 24], [-97, 26], [-105, 20], [-90, 16], [-98, 16], [-105, 22], [-115, 30], [-120, 34], [-124, 48], [-130, 54], [-140, 60], [-150, 60], [-165, 60], [-168, 65]],
        // Central America isthmus
        [[-92, 16], [-88, 14], [-84, 10], [-77, 8], [-78, 7], [-83, 8], [-87, 13], [-92, 16]],
        // Cuba
        [[-85, 21.5], [-74, 20], [-74, 23.5], [-85, 23.5], [-85, 21.5]],
        // Hispaniola & Puerto Rico
        [[-74.5, 17.5], [-65, 17.5], [-65, 20.2], [-74.5, 20.2], [-74.5, 17.5]],
        // Greenland
        [[-55, 60], [-45, 60], [-35, 66], [-20, 75], [-20, 82], [-30, 83], [-55, 83], [-65, 78], [-55, 70], [-55, 60]],
        // Arctic Archipelago
        [[-125, 70], [-100, 70], [-80, 73], [-70, 78], [-85, 82], [-110, 78], [-125, 74], [-125, 70]]
    ],
    "LA": [
        // South America Main
        [[-78, 8], [-72, 11], [-60, 10], [-50, 0], [-35, -5], [-35, -10], [-38, -18], [-42, -23], [-48, -28], [-53, -33], [-58, -38], [-65, -54], [-70, -55], [-75, -52], [-75, -45], [-72, -35], [-76, -18], [-81, -5], [-80, 2], [-78, 8]],
        // Tierra del Fuego
        [[-70, -52], [-65, -52], [-65, -55], [-70, -55], [-70, -52]]
    ],
    "EU": [
        // Western / Central / Eastern Europe
        [[-9, 36], [-9, 43], [-1, 46], [-5, 48], [2, 51], [8, 54], [10, 55], [14, 54], [22, 55], [28, 55], [30, 46], [28, 41], [23, 38], [15, 38], [15, 42], [8, 44], [3, 42], [-5, 36], [-9, 36]],
        // Scandinavia & Finland
        [[5, 58], [10, 58], [14, 68], [28, 71], [34, 68], [30, 60], [24, 60], [18, 56], [10, 56], [5, 58]],
        // Great Britain & Ireland
        [[-10, 51], [-6, 51], [-5, 55], [1.5, 52], [0, 58], [-4, 59], [-6, 56], [-10, 54], [-10, 51]],
        // Iceland
        [[-24, 63], [-14, 63], [-14, 66], [-24, 66], [-24, 63]],
        // Italy & Sicily
        [[8, 45], [13, 46], [18, 41], [16, 38], [14, 37], [12, 38], [10, 44], [8, 45]],
        [[12, 36.5], [15.5, 36.5], [15.5, 38.5], [12, 38.5], [12, 36.5]],
        // Greece & Balkans
        [[19, 42], [28, 42], [28, 36], [23, 36], [20, 39], [19, 42]]
    ],
    "AF": [
        // Continental Africa
        [[-17, 15], [-12, 28], [-9, 36], [10, 37], [25, 32], [33, 31], [35, 28], [43, 12], [51, 11], [42, -2], [40, -12], [35, -25], [28, -34], [18, -34], [12, -18], [9, -4], [3, 5], [-12, 5], [-17, 15]],
        // Madagascar
        [[43, -12], [50.5, -12], [50.5, -25.5], [43, -25.5], [43, -12]]
    ],
    "ME": [
        // Arabian Peninsula & Levant
        [[26, 42], [42, 42], [48, 30], [56, 26], [60, 22], [55, 16], [45, 12], [36, 15], [34, 28], [35, 36], [26, 40], [26, 42]],
        // Persia & Anatolia / Caucasus
        [[45, 38], [60, 42], [75, 42], [75, 30], [60, 25], [50, 30], [45, 38]]
    ],
    "AP": [
        // Siberia & East Asia
        [[30, 60], [60, 70], [80, 73], [100, 76], [130, 74], [170, 68], [180, 65], [170, 60], [160, 52], [142, 50], [130, 42], [100, 50], [70, 52], [50, 55], [30, 60]],
        // India & subcontinent
        [[68, 24], [72, 32], [80, 32], [90, 25], [92, 21], [85, 16], [80, 8], [77, 8], [72, 18], [68, 24]],
        // Sri Lanka
        [[79.5, 6], [82, 6], [82, 10], [79.5, 10], [79.5, 6]],
        // China / Central & Eastern Asia
        [[75, 30], [90, 40], [105, 45], [122, 42], [122, 30], [118, 22], [108, 20], [98, 24], [85, 28], [75, 30]],
        // Korean Peninsula
        [[124, 34], [130, 35], [130, 42], [124, 40], [124, 34]],
        // Japan Archipelago (Honshu, Hokkaido, Kyushu, Shikoku)
        [[128, 31], [131, 33], [137, 34], [141, 40], [145.5, 44.5], [141, 45.5], [139, 41.5], [136, 36.5], [132, 34.5], [128, 31]],
        // Taiwan
        [[120, 21.8], [122.2, 21.8], [122.2, 25.4], [120, 25.4], [120, 21.8]],
        // Indochina & Southeast Asia
        [[93, 22], [108, 22], [109, 10], [104, 1], [100, 4], [98, 10], [93, 16], [93, 22]],
        // Indonesia (Sumatra, Java, Borneo, Sulawesi)
        [[95, 5.5], [106, -6], [116, -8.5], [125, -8.5], [141, -2], [150, -5], [141, -9], [120, -10], [100, 0], [95, 5.5]],
        [[108, 4], [119, 4], [119, -4.5], [108, -2], [108, 4]],
        // Philippines
        [[119, 18.5], [126.5, 18.5], [126.5, 5.5], [121, 5.5], [119, 12], [119, 18.5]],
        // Australia
        [[113, -22], [120, -14], [135, -12], [142, -11], [146, -18], [153, -28], [150, -38], [140, -38], [130, -32], [116, -35], [113, -26], [113, -22]],
        // Tasmania
        [[144, -41], [148, -41], [148, -44], [144, -44], [144, -41]],
        // New Zealand
        [[166, -46], [172, -41], [178, -37], [174, -35], [172, -40], [168, -45], [166, -46]]
    ]
};

function pointInPolygon(pt, poly) {
    const [x, y] = pt;
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i];
        const [xj, yj] = poly[j];
        const intersect = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
        if (intersect) inside = !inside;
    }
    return inside;
}

function generateHexWorldGrid() {
    hexWorldGrid = [];
    const scaleX = 2.4;
    const scaleY = 2.4;
    const dLon = 2.1;
    const dLat = 1.8;
    const hexRadius = 2.65;

    let rowIdx = 0;
    for (let lat = 78; lat >= -56; lat -= dLat) {
        rowIdx++;
        const offset = (rowIdx % 2) * (dLon / 2);
        for (let lon = -175 + offset; lon <= 180; lon += dLon) {
            let matchedRegion = null;
            for (let [regId, polys] of Object.entries(REGION_POLYGONS)) {
                for (let p of polys) {
                    if (pointInPolygon([lon, lat], p)) {
                        matchedRegion = regId;
                        break;
                    }
                }
                if (matchedRegion) break;
            }

            if (matchedRegion) {
                // Associate each cell with its strict bounding country (no cross-border continent spillover)
                let matchedCountry = null;
                let minCDist = 9999;
                for (const c of Object.values(COUNTRY_DATA)) {
                    if (c.region === matchedRegion) {
                        const bounds = COUNTRY_BOUNDS[c.id];
                        if (bounds && lon >= bounds.minLon && lon <= bounds.maxLon && lat >= bounds.minLat && lat <= bounds.maxLat) {
                            const d = Math.hypot(lon - c.lon, (lat - c.lat) * 1.15);
                            if (d < minCDist) {
                                minCDist = d;
                                matchedCountry = c;
                            }
                        }
                    }
                }

                const x = lon * scaleX;
                const y = -lat * scaleY;
                hexWorldGrid.push({
                    lon: lon,
                    lat: lat,
                    x: x,
                    y: y,
                    radius: hexRadius,
                    region: matchedRegion,
                    country: matchedCountry ? matchedCountry.id : null
                });
            }
        }
    }
    recomputeHexIntensities();
}

let currentHistoricalEra = 'MODERN'; // '100', '500', '1500', 'MODERN'

export function setHistoricalEra(era) {
    currentHistoricalEra = era;
    recomputeHexIntensities();
    renderHexLegend();
    renderMap();
}

function recomputeHexIntensities() {
    const currDataset = MAP_DATASETS[activeMapDatasetKey] || MAP_DATASETS["TOTAL"];
    const hotspots = MAP_HOTSPOTS[activeMapDatasetKey] || MAP_HOTSPOTS["TOTAL"] || [];

    // Historical epoch multipliers for regional distribution shifts
    // 100 AD: Levant/Middle East & Eastern Med dominant, Americas/S-Africa undeveloped
    // 500 AD: Mediterranean, Europe, Levant, Nile active
    // 1500 AD: Europe high, Reformation hubs, Americas early contact
    // MODERN: Globalized distribution
    const eraMultipliers = {
        '100': { 'ME': 1.6, 'EU': 0.7, 'AF': 0.5, 'NA': 0.05, 'LA': 0.05, 'AP': 0.15 },
        '500': { 'ME': 1.3, 'EU': 1.2, 'AF': 0.8, 'NA': 0.05, 'LA': 0.05, 'AP': 0.25 },
        '1500': { 'ME': 0.7, 'EU': 1.5, 'AF': 0.5, 'NA': 0.20, 'LA': 0.60, 'AP': 0.35 },
        'MODERN': { 'ME': 1.0, 'EU': 1.0, 'AF': 1.0, 'NA': 1.0, 'LA': 1.0, 'AP': 1.0 }
    };
    const multipliers = eraMultipliers[currentHistoricalEra] || eraMultipliers['MODERN'];

    for (let i = 0; i < hexWorldGrid.length; i++) {
        const hex = hexWorldGrid[i];
        const regData = currDataset.regions[hex.region];
        let minDist = 999;
        for (let j = 0; j < hotspots.length; j++) {
            const spot = hotspots[j];
            const d = Math.hypot(hex.lon - spot.lon, (hex.lat - spot.lat) * 1.15);
            if (d < minDist) minDist = d;
        }
        const proximityBoost = Math.max(0, 1 - minDist / 22);
        const baseIntensity = regData ? regData.intensity : 0.25;
        const eraFactor = multipliers[hex.region] || 1.0;
        hex.intensity = Math.min(1.0, (baseIntensity * 0.3 + proximityBoost * 0.7) * eraFactor);
    }
}

let activeHexLayer = 'empires'; // 'empires' | 'religions' | 'scripture' | 'survival' | 'vault'
let activeHexFilter = null;
let showTradeRoutes = true;

function getHexCategoryKey(hex) {
    const iso = hex.iso || hex.country || '';
    if (activeHexLayer === 'empires') return getEmpireForHex(iso, currentHistoricalEra);
    if (activeHexLayer === 'religions') return getReligionForHex(iso, hex.region, currentHistoricalEra);
    if (activeHexLayer === 'plagues') return getPlagueForHex(iso, hex.region, hex.lat, currentHistoricalEra);
    if (activeHexLayer === 'survival') return getSurvivalForHex(iso, hex.lat);
    if (activeHexLayer === 'scripture') return SCRIPTURE_ISO_MAP[iso] ? 'COVERED' : 'NONE';
    return null;
}

function describeHexLayer(hex) {
    const iso = hex.iso || hex.country || '';
    const emp = EMPIRE_META[getEmpireForHex(iso, currentHistoricalEra)]?.name || 'Sovereign';
    const rel = RELIGION_META[getReligionForHex(iso, hex.region, currentHistoricalEra)]?.name || 'Traditional';
    const plague = PLAGUE_META[getPlagueForHex(iso, hex.region, hex.lat, currentHistoricalEra)]?.name || 'Low Incidence';
    const surv = SURVIVAL_META[getSurvivalForHex(iso, hex.lat)]?.name || 'Temperate';
    const scr = SCRIPTURE_ISO_MAP[iso];
    let activeText = emp;
    if (activeHexLayer === 'religions') activeText = rel;
    else if (activeHexLayer === 'plagues') activeText = plague;
    else if (activeHexLayer === 'survival') activeText = surv;
    else if (activeHexLayer === 'scripture') activeText = scr ? scr.label : 'Not yet indexed';
    return { iso, emp, rel, plague, surv, scr, activeText };
}

function renderHexLayerBar() {
    const bar = document.getElementById('hex-layer-bar');
    if (!bar) return;
    bar.innerHTML = '';
    const lang = getActiveLang();
    HEX_LAYERS.forEach(l => {
        const btn = document.createElement('button');
        btn.className = 'px-2 py-0.5 rounded border text-[8.5px] font-bold transition-all';
        const isAct = l.id === activeHexLayer;
        btn.style.borderColor = isAct ? 'var(--accent-primary)' : 'var(--border-subtle)';
        btn.style.backgroundColor = isAct ? 'var(--panel-bg)' : 'var(--panel-bg-subtle)';
        btn.style.color = isAct ? 'var(--accent-primary)' : 'var(--text-secondary)';
        btn.innerText = lang === 'ja' ? l.ja : l.label;
        btn.addEventListener('click', () => {
            activeHexLayer = l.id;
            activeHexFilter = null;
            renderHexLayerBar();
            renderHexLegend();
            renderMap();
        });
        bar.appendChild(btn);
    });
    const rBtn = document.createElement('button');
    rBtn.className = 'px-2 py-0.5 rounded border text-[8.5px] font-bold transition-all';
    rBtn.style.borderColor = showTradeRoutes ? '#f59e0b' : 'var(--border-subtle)';
    rBtn.style.backgroundColor = 'var(--panel-bg-subtle)';
    rBtn.style.color = showTradeRoutes ? '#f59e0b' : 'var(--text-muted)';
    rBtn.innerText = lang === 'ja' ? '航路' : 'ROUTES';
    rBtn.title = 'Toggle Ancient Trade & Maritime Star-Navigation Routes';
    rBtn.addEventListener('click', () => {
        showTradeRoutes = !showTradeRoutes;
        renderHexLayerBar();
        renderMap();
    });
    bar.appendChild(rBtn);
}

function renderHexLegend() {
    const leg = document.getElementById('hex-layer-legend');
    if (!leg) return;
    if (mapOperatingMode !== 'HEXAGON') {
        leg.classList.add('hidden');
        return;
    }
    leg.classList.remove('hidden');

    let meta = {};
    if (activeHexLayer === 'empires') meta = EMPIRE_META;
    else if (activeHexLayer === 'religions') meta = RELIGION_META;
    else if (activeHexLayer === 'plagues') meta = PLAGUE_META;
    else if (activeHexLayer === 'survival') meta = SURVIVAL_META;
    else if (activeHexLayer === 'scripture') {
        meta = {
            COVERED: { name: 'Scripture in Vault (66 Langs)', color: '#f59e0b' },
            NONE: { name: 'Not Yet Indexed', color: '#334155' }
        };
    }

    const total = Math.max(1, hexWorldGrid.length);
    const counts = {};
    hexWorldGrid.forEach(h => {
        const k = getHexCategoryKey(h);
        counts[k] = (counts[k] || 0) + 1;
    });

    leg.innerHTML = `<div class="flex items-center justify-between pb-1 mb-1 border-b" style="border-color:var(--border-subtle);">
        <span class="font-bold uppercase">${escapeHtml(activeHexLayer)} (${escapeHtml(currentHistoricalEra)})</span>
        ${activeHexFilter ? `<button id="hex-legend-clear" class="text-[8px] underline" style="color:var(--accent-primary);">ALL</button>` : ''}
    </div><div class="space-y-1 max-h-48 overflow-y-auto"></div>`;
    const list = leg.querySelector('div.space-y-1');

    Object.entries(meta)
        .filter(([k]) => (counts[k] || 0) > 0)
        .sort((a, b) => (counts[b[0]] || 0) - (counts[a[0]] || 0))
        .forEach(([k, info]) => {
            const pct = (((counts[k] || 0) / total) * 100).toFixed(1);
            const isSel = activeHexFilter === k;
            const row = document.createElement('button');
            row.className = 'w-full flex items-center justify-between gap-1.5 px-1.5 py-0.5 rounded border text-left transition-all hover:opacity-90';
            row.style.borderColor = isSel ? info.color : 'transparent';
            row.style.backgroundColor = isSel ? 'var(--panel-bg-subtle)' : 'transparent';
            row.innerHTML = `<span class="flex items-center gap-1.5 truncate"><span class="w-2 h-2 rounded-sm shrink-0" style="background-color:${info.color}"></span><span class="truncate">${escapeHtml(info.name)}</span></span><span class="shrink-0 opacity-75">${pct}%</span>`;
            row.addEventListener('click', () => {
                activeHexFilter = (activeHexFilter === k) ? null : k;
                renderHexLegend();
                renderMap();
            });
            list.appendChild(row);
        });

    leg.querySelector('#hex-legend-clear')?.addEventListener('click', () => {
        activeHexFilter = null;
        renderHexLegend();
        renderMap();
    });
}

export function initMap(canvas, onSelectGeocache) {
    mCanvas = canvas;
    mCtx = mCanvas.getContext('2d', { alpha: false });
    onSelectGeocacheCallback = onSelectGeocache;

    loadSavedCustomDatasets();
    setupDataMatrixModal();
    generateHexWorldGrid();
    fetch('/assets/hex-world-land.json')
        .then(r => r.ok ? r.json() : null)
        .then(data => {
            if (data && Array.isArray(data.hexes) && data.hexes.length > 500) {
                hexWorldGrid = data.hexes.map(([lon, lat, iso, region, name]) => ({
                    lon,
                    lat,
                    x: lon * 2.4,
                    y: -lat * 2.4,
                    radius: 3.85,
                    iso,
                    region,
                    country: iso,
                    name,
                    intensity: 0.55
                }));
                recomputeHexIntensities();
                renderHexLegend();
                renderMap();
            }
        })
        .catch(() => {});

    renderHexLayerBar();
    renderHexLegend();
    setupVectorMapHudTools();
    setupTtsVoiceBar();
    setupMapInteractions();
    resizeMap();
    bootMapLibre();
    setMapMode('HEXAGON');
}

const OFFLINE_CITIES = [
    { name: 'Tokyo', lon: 139.69, lat: 35.69, z: 11 },
    { name: 'Kyoto', lon: 135.77, lat: 35.01, z: 11 },
    { name: 'Osaka', lon: 135.50, lat: 34.69, z: 11 },
    { name: 'London', lon: -0.12, lat: 51.51, z: 11 },
    { name: 'New York', lon: -74.01, lat: 40.71, z: 11 },
    { name: 'Paris', lon: 2.35, lat: 48.86, z: 11 },
    { name: 'Berlin', lon: 13.40, lat: 52.52, z: 11 },
    { name: 'Rome', lon: 12.50, lat: 41.90, z: 11 },
    { name: 'Madrid', lon: -3.70, lat: 40.42, z: 11 },
    { name: 'Luxembourg', lon: 6.13, lat: 49.61, z: 11 },
    { name: 'Cape Town', lon: 18.42, lat: -33.92, z: 11 },
    { name: 'Nairobi', lon: 36.82, lat: -1.29, z: 11 },
    { name: 'Cairo', lon: 31.24, lat: 30.04, z: 11 },
    { name: 'Jerusalem', lon: 35.21, lat: 31.77, z: 12 },
    { name: 'Istanbul', lon: 28.98, lat: 41.01, z: 11 },
    { name: 'Athens', lon: 23.73, lat: 37.98, z: 11 },
    { name: 'Seoul', lon: 126.98, lat: 37.57, z: 11 },
    { name: 'Taipei', lon: 121.56, lat: 25.03, z: 11 },
    { name: 'Beijing', lon: 116.40, lat: 39.90, z: 10 },
    { name: 'Singapore', lon: 103.82, lat: 1.35, z: 11 },
    { name: 'Manila', lon: 120.98, lat: 14.60, z: 11 },
    { name: 'Bangkok', lon: 100.50, lat: 13.76, z: 11 },
    { name: 'Mumbai', lon: 72.88, lat: 19.08, z: 11 },
    { name: 'Sydney', lon: 151.21, lat: -33.87, z: 11 },
    { name: 'Toronto', lon: -79.38, lat: 43.65, z: 11 },
    { name: 'Mexico City', lon: -99.13, lat: 19.43, z: 11 },
    { name: 'Sao Paulo', lon: -46.63, lat: -23.55, z: 10 },
    { name: 'Buenos Aires', lon: -58.38, lat: -34.60, z: 11 },
    { name: 'Honolulu', lon: -157.86, lat: 21.31, z: 11 },
    { name: 'Moscow', lon: 37.62, lat: 55.76, z: 10 }
];

let rulerActive = false;
let rulerPts = [];
let pinDropActive = false;
let boxDrawActive = false;
let boxDrawPts = [];
const MAP_PINS_KEY = 'mazzaroth_map_waypoints_v1';

function getSavedMapPins() {
    try { return JSON.parse(localStorage.getItem(MAP_PINS_KEY) || '[]'); } catch (e) { return []; }
}
function saveMapPins(pins) {
    try { localStorage.setItem(MAP_PINS_KEY, JSON.stringify(pins)); } catch (e) {}
}

function updateSavedPinsGeoJSON() {
    if (!maplibreInstance) return;
    const pins = getSavedMapPins();
    const fc = {
        type: 'FeatureCollection',
        features: pins.map(p => ({
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [p.lon, p.lat] },
            properties: { name: p.name }
        }))
    };
    const src = maplibreInstance.getSource('saved-pins-geo');
    if (src) {
        src.setData(fc);
    } else if (pins.length > 0) {
        maplibreInstance.addSource('saved-pins-geo', { type: 'geojson', data: fc });
        maplibreInstance.addLayer({
            id: 'saved-pins-circle', type: 'circle', source: 'saved-pins-geo',
            paint: { 'circle-radius': 6, 'circle-color': '#10b981', 'circle-stroke-width': 2, 'circle-stroke-color': '#ffffff' }
        });
        maplibreInstance.addLayer({
            id: 'saved-pins-label', type: 'symbol', source: 'saved-pins-geo',
            layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-offset': [0, -1.4] },
            paint: { 'text-color': '#f8fafc', 'text-halo-color': '#07111e', 'text-halo-width': 2 }
        });
    }
}

function updateBoxDrawGeoJSON() {
    if (!maplibreInstance) return;
    const features = [];
    if (boxDrawPts.length === 1) {
        features.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [boxDrawPts[0].lng, boxDrawPts[0].lat] } });
    } else if (boxDrawPts.length === 2) {
        const w = Math.min(boxDrawPts[0].lng, boxDrawPts[1].lng);
        const e = Math.max(boxDrawPts[0].lng, boxDrawPts[1].lng);
        const s = Math.min(boxDrawPts[0].lat, boxDrawPts[1].lat);
        const n = Math.max(boxDrawPts[0].lat, boxDrawPts[1].lat);
        features.push({
            type: 'Feature',
            geometry: { type: 'Polygon', coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]]] }
        });
    }
    const fc = { type: 'FeatureCollection', features };
    const src = maplibreInstance.getSource('boxdl-geo');
    if (src) {
        src.setData(fc);
    } else if (features.length > 0) {
        maplibreInstance.addSource('boxdl-geo', { type: 'geojson', data: fc });
        maplibreInstance.addLayer({
            id: 'boxdl-fill', type: 'fill', source: 'boxdl-geo',
            filter: ['==', ['geometry-type'], 'Polygon'],
            paint: { 'fill-color': '#f59e0b', 'fill-opacity': 0.18 }
        });
        maplibreInstance.addLayer({
            id: 'boxdl-line', type: 'line', source: 'boxdl-geo',
            filter: ['==', ['geometry-type'], 'Polygon'],
            paint: { 'line-color': '#f59e0b', 'line-width': 2.5, 'line-dasharray': [3, 2] }
        });
    }
}

function setupVectorMapHudTools() {
    document.getElementById('btn-map-hud-hex')?.addEventListener('click', () => setMapMode('HEXAGON'));
    document.getElementById('btn-map-hud-offline')?.addEventListener('click', () => setMapMode('OFFLINE'));
    document.getElementById('btn-map-hud-download')?.addEventListener('click', () => toggleDownloadPanel());
    document.getElementById('map-region-select')?.addEventListener('change', (e) => {
        if (e.target.value) switchMapRegion(e.target.value);
    });

    document.getElementById('map-download-custom')?.addEventListener('click', async () => {
        if (!maplibreInstance) {
            setDownloadUi('error', 'Switch to Offline Street Map first to frame an area.');
            return;
        }
        const b = maplibreInstance.getBounds();
        const w = Math.max(-180, b.getWest()).toFixed(3);
        const s = Math.max(-85, b.getSouth()).toFixed(3);
        const e = Math.min(180, b.getEast()).toFixed(3);
        const n = Math.min(85, b.getNorth()).toFixed(3);
        const defaultName = `area-${Math.round(parseFloat(s))}-${Math.round(parseFloat(w))}`;
        const rawName = await showMazzarothDialog({
            title: 'OFFLINE MAP CAPTURE',
            message: `Name this offline map area (${w},${s} → ${e},${n}):`,
            mode: 'prompt',
            defaultValue: defaultName,
            confirmLabel: 'DOWNLOAD'
        });
        if (!rawName) return;
        const name = slugifyRegion(rawName) || defaultName;
        lastFetchState = 'running';
        setDownloadUi('running', `● STARTING CUSTOM AREA ${name} (${w},${s},${e},${n})...`);
        try {
            await startMapFetch({ bbox: `${w},${s},${e},${n}`, name, maxzoom: 14 });
            startFetchPoll();
        } catch (err) {
            lastFetchState = 'error';
            setDownloadUi('error', `FAILED: ${err.message}`);
        }
    });

    const filterInput = document.getElementById('map-download-filter');
    if (filterInput) {
        filterInput.addEventListener('input', () => {
            const q = filterInput.value.trim().toLowerCase();
            const sel = document.getElementById('map-download-country');
            if (!sel) return;
            Array.from(sel.options).forEach(opt => {
                opt.hidden = q ? !opt.textContent.toLowerCase().includes(q) : false;
            });
            const firstVis = Array.from(sel.options).find(o => !o.hidden);
            if (firstVis) sel.value = firstVis.value;
        });
    }

    const cityInput = document.getElementById('map-city-search');
    if (cityInput) {
        cityInput.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter') return;
            const q = cityInput.value.trim().toLowerCase();
            if (!q) return;
            const match = OFFLINE_CITIES.find(c => c.name.toLowerCase().includes(q));
            if (match && maplibreInstance) {
                maplibreInstance.flyTo({ center: [match.lon, match.lat], zoom: Math.min(match.z, maplibreInstance.getMaxZoom() || 14), duration: 900 });
            }
        });
    }

    const rulerBtn = document.getElementById('btn-map-ruler');
    const rulerOut = document.getElementById('map-ruler-readout');
    if (rulerBtn) {
        rulerBtn.addEventListener('click', () => {
            rulerActive = !rulerActive;
            if (rulerActive) { pinDropActive = false; boxDrawActive = false; }
            rulerPts = [];
            updateRulerGeoJSON();
            rulerBtn.style.borderColor = rulerActive ? 'var(--accent-secondary)' : 'var(--border-subtle)';
            rulerBtn.style.color = rulerActive ? 'var(--accent-secondary)' : 'var(--text-secondary)';
            if (rulerOut) {
                rulerOut.classList.toggle('hidden', !rulerActive);
                rulerOut.textContent = rulerActive ? 'Click 2 points on map...' : '';
            }
        });
    }

    const pinBtn = document.getElementById('btn-map-drop-pin');
    if (pinBtn) {
        pinBtn.addEventListener('click', () => {
            pinDropActive = !pinDropActive;
            if (pinDropActive) { rulerActive = false; boxDrawActive = false; }
            pinBtn.style.borderColor = pinDropActive ? '#10b981' : 'var(--border-subtle)';
            pinBtn.style.color = pinDropActive ? '#10b981' : 'var(--text-secondary)';
            if (rulerOut) {
                rulerOut.classList.toggle('hidden', !pinDropActive);
                rulerOut.textContent = pinDropActive ? 'Click map to drop a waypoint pin...' : '';
            }
        });
    }

    const boxBtn = document.getElementById('btn-map-draw-box');
    if (boxBtn) {
        boxBtn.addEventListener('click', () => {
            boxDrawActive = !boxDrawActive;
            if (boxDrawActive) { rulerActive = false; pinDropActive = false; }
            boxDrawPts = [];
            updateBoxDrawGeoJSON();
            boxBtn.style.borderColor = boxDrawActive ? 'var(--accent-primary)' : 'var(--border-subtle)';
            boxBtn.style.color = boxDrawActive ? 'var(--accent-primary)' : 'var(--text-secondary)';
            if (rulerOut) {
                rulerOut.classList.toggle('hidden', !boxDrawActive);
                rulerOut.textContent = boxDrawActive ? 'Click Corner 1 on map to draw download box...' : '';
            }
        });
    }

    // Keyboard +/- zoom when viewing Map
    window.addEventListener('keydown', (e) => {
        const mapView = document.getElementById('view-map');
        if (!mapView || mapView.classList.contains('hidden')) return;
        const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (e.key === '+' || e.key === '=') {
            e.preventDefault();
            zoomMapIn();
        } else if (e.key === '-' || e.key === '_') {
            e.preventDefault();
            zoomMapOut();
        }
    });
}

function updateRulerGeoJSON() {
    if (!maplibreInstance) return;
    const features = [];
    rulerPts.forEach((pt, idx) => {
        features.push({
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [pt.lng, pt.lat] },
            properties: { label: idx === 0 ? 'A' : 'B' }
        });
    });
    if (rulerPts.length === 2) {
        const res = haversineAndBearing(rulerPts[0], rulerPts[1]);
        features.push({
            type: 'Feature',
            geometry: { type: 'LineString', coordinates: [[rulerPts[0].lng, rulerPts[0].lat], [rulerPts[1].lng, rulerPts[1].lat]] },
            properties: { dist: `${res.km.toFixed(1)} km · ${res.brg.toFixed(0)}°` }
        });
    }
    const fc = { type: 'FeatureCollection', features };
    const src = maplibreInstance.getSource('ruler-geo');
    if (src) {
        src.setData(fc);
    } else if (rulerPts.length > 0) {
        maplibreInstance.addSource('ruler-geo', { type: 'geojson', data: fc });
        maplibreInstance.addLayer({
            id: 'ruler-line', type: 'line', source: 'ruler-geo',
            filter: ['==', ['geometry-type'], 'LineString'],
            paint: { 'line-color': '#38bdf8', 'line-width': 2.5, 'line-dasharray': [3, 2] }
        });
        maplibreInstance.addLayer({
            id: 'ruler-pts', type: 'circle', source: 'ruler-geo',
            filter: ['==', ['geometry-type'], 'Point'],
            paint: { 'circle-radius': 6, 'circle-color': '#f59e0b', 'circle-stroke-width': 2, 'circle-stroke-color': '#ffffff' }
        });
        maplibreInstance.addLayer({
            id: 'ruler-labels', type: 'symbol', source: 'ruler-geo',
            filter: ['==', ['geometry-type'], 'Point'],
            layout: { 'text-field': ['get', 'label'], 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-offset': [0, -1.4] },
            paint: { 'text-color': '#ffffff', 'text-halo-color': '#07111e', 'text-halo-width': 2 }
        });
    }
}

function haversineAndBearing(p1, p2) {
    const toRad = d => (d * Math.PI) / 180;
    const toDeg = r => (r * 180) / Math.PI;
    const R = 6371;
    const dLat = toRad(p2.lat - p1.lat);
    const dLon = toRad(p2.lng - p1.lng);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(p1.lat)) * Math.cos(toRad(p2.lat)) * Math.sin(dLon / 2) ** 2;
    const km = 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const nmi = km * 0.539957;
    const y = Math.sin(dLon) * Math.cos(toRad(p2.lat));
    const x = Math.cos(toRad(p1.lat)) * Math.sin(toRad(p2.lat)) - Math.sin(toRad(p1.lat)) * Math.cos(toRad(p2.lat)) * Math.cos(dLon);
    const brg = (toDeg(Math.atan2(y, x)) + 360) % 360;
    return { km, nmi, brg };
}

let ttsEnVoices = [
    { id: 'fantine', label: 'Fantine (EN · pocket-tts)' },
    { id: 'alba', label: 'Alba (EN · pocket-tts)' },
    { id: 'marius', label: 'Marius (EN · pocket-tts)' },
    { id: 'cosette', label: 'Cosette (EN · pocket-tts)' },
    { id: 'jean', label: 'Jean (EN · pocket-tts)' },
    { id: 'jane', label: 'Jane (EN · pocket-tts)' },
    { id: 'michael', label: 'Michael (EN · pocket-tts)' },
    { id: 'vera', label: 'Vera (EN · pocket-tts)' }
];
let ttsActiveAudio = null;
let ttsSelectedVoice = '';
let ttsAutoSpeak = localStorage.getItem('mazzaroth_tts_auto') === '1';

export function populateTtsVoiceSelect() {
    const menu = document.getElementById('tts-voice-menu');
    const lbl = document.getElementById('tts-voice-label');
    if (!menu || !lbl) return;
    const lang = getActiveLang();
    const saved = localStorage.getItem(`mazzaroth_tts_voice_${lang}`) || '';
    menu.innerHTML = '';

    let options = [];
    if (lang === 'ja') {
        const sysVoices = (window.speechSynthesis ? window.speechSynthesis.getVoices() : [])
            .filter(v => v.lang && v.lang.toLowerCase().startsWith('ja'));
        options = sysVoices.length > 0
            ? sysVoices.map(v => ({ id: v.name, label: `${v.name.slice(0, 18)} (JA)` }))
            : [{ id: 'ja-JP', label: '日本語音声 (ja-JP)' }];
    } else {
        options = ttsEnVoices.map(v => ({ id: v.id, label: v.label || v.id }));
    }

    ttsSelectedVoice = options.some(o => o.id === saved) ? saved : (options[0]?.id || 'fantine');
    lbl.textContent = ttsSelectedVoice.slice(0, 12);

    options.forEach(opt => {
        const item = document.createElement('button');
        item.type = 'button';
        const isSel = opt.id === ttsSelectedVoice;
        item.className = 'w-full text-left px-2.5 py-1.5 rounded-xl text-[11px] font-mono flex items-center justify-between transition-all hover:opacity-90';
        item.style.backgroundColor = isSel ? 'var(--contrast-ink)' : 'transparent';
        item.style.color = isSel ? 'var(--contrast-paper)' : 'var(--text-main)';
        item.innerHTML = `<span class="truncate">${escapeHtml(opt.label)}</span>${isSel ? '<span>✓</span>' : ''}`;
        item.addEventListener('click', (e) => {
            e.stopPropagation();
            ttsSelectedVoice = opt.id;
            localStorage.setItem(`mazzaroth_tts_voice_${lang}`, opt.id);
            menu.classList.add('hidden');
            populateTtsVoiceSelect();
        });
        menu.appendChild(item);
    });
}

export async function speakOfflineText(text, voiceOverride = null) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return;
    if (ttsActiveAudio) {
        try { ttsActiveAudio.pause(); } catch (e) {}
        ttsActiveAudio = null;
    }
    if (window.speechSynthesis) {
        try { window.speechSynthesis.cancel(); } catch (e) {}
    }

    const lang = getActiveLang();
    const voice = voiceOverride || ttsSelectedVoice || (lang === 'ja' ? 'ja-JP' : 'fantine');

    if (lang !== 'ja') {
        try {
            const blob = await synthesizeTts(clean.slice(0, 600), voice, 'en');
            const url = URL.createObjectURL(blob);
            return await new Promise((resolve) => {
                ttsActiveAudio = new Audio(url);
                ttsActiveAudio.onended = () => { URL.revokeObjectURL(url); resolve(); };
                ttsActiveAudio.onerror = () => { URL.revokeObjectURL(url); resolve(); };
                ttsActiveAudio.play().catch(() => resolve());
            });
        } catch (e) {}
    }

    if (window.speechSynthesis && typeof SpeechSynthesisUtterance !== 'undefined') {
        return await new Promise((resolve) => {
            const utt = new SpeechSynthesisUtterance(clean.slice(0, 600));
            utt.lang = lang === 'ja' ? 'ja-JP' : 'en-US';
            const voices = window.speechSynthesis.getVoices();
            const match = voices.find(v => v.name === voice) || (lang === 'ja' ? voices.find(v => v.lang?.toLowerCase().startsWith('ja')) : null);
            if (match) utt.voice = match;
            utt.onend = () => resolve();
            utt.onerror = () => resolve();
            window.speechSynthesis.speak(utt);
        });
    }
}
window.__MAZZAROTH_SPEAK = speakOfflineText;
window.__MAZZAROTH_REFRESH_VOICES = populateTtsVoiceSelect;

async function setupTtsVoiceBar() {
    const pickerBtn = document.getElementById('btn-tts-voice-picker');
    const menu = document.getElementById('tts-voice-menu');
    const autoBtn = document.getElementById('btn-tts-auto');
    const btn = document.getElementById('btn-tts-speak');
    if (!pickerBtn || !menu || !btn) return;
    try {
        const meta = await getTtsVoices();
        if (meta && Array.isArray(meta.en_voices) && meta.en_voices.length > 0) {
            ttsEnVoices = meta.en_voices;
        }
    } catch (e) {}

    populateTtsVoiceSelect();
    if (window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = populateTtsVoiceSelect;
    }

    const syncAutoBtn = () => {
        if (!autoBtn) return;
        autoBtn.textContent = ttsAutoSpeak ? 'AUTO: ON' : 'AUTO: OFF';
        autoBtn.style.backgroundColor = ttsAutoSpeak ? 'var(--accent-secondary)' : 'var(--panel-bg)';
        autoBtn.style.color = ttsAutoSpeak ? '#03050a' : 'var(--text-muted)';
        autoBtn.style.borderColor = ttsAutoSpeak ? 'var(--accent-secondary)' : 'var(--border-subtle)';
    };
    syncAutoBtn();
    autoBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        ttsAutoSpeak = !ttsAutoSpeak;
        localStorage.setItem('mazzaroth_tts_auto', ttsAutoSpeak ? '1' : '0');
        syncAutoBtn();
    });

    pickerBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        menu.classList.toggle('hidden');
    });
    document.addEventListener('click', (e) => {
        if (!menu.contains(e.target) && e.target !== pickerBtn) {
            menu.classList.add('hidden');
        }
    });

    btn.addEventListener('click', () => {
        const kidsView = document.getElementById('view-kids');
        if (kidsView && !kidsView.classList.contains('hidden')) {
            const t = kidsTopics && kidsTopics.find(x => x.id === kidsSelectedId);
            if (t) {
                speakOfflineText(`${t.n}. ${t.desc}`);
                return;
            }
        }
        const libTokens = document.querySelectorAll('#librarian-chat-log [id^="ai-tokens-"]');
        const lastAi = libTokens.length ? libTokens[libTokens.length - 1].innerText : '';
        if (lastAi.trim()) {
            speakOfflineText(lastAi);
            return;
        }
        const readerTitle = document.getElementById('reader-title')?.innerText || '';
        const readerBody = document.getElementById('reader-body')?.innerText || '';
        speakOfflineText(`${readerTitle}. ${readerBody.slice(0, 450)}`);
    });
}

function buildInlineCalculatorCard(query) {
    const mathMatch = String(query || '').match(/^\s*([\d.\s+\-*/()^%]+)\s*\??\s*$/);
    if (!mathMatch || !/[+\-*/^%]/.test(mathMatch[1])) return null;
    let resultText = null;
    try {
        const expr = mathMatch[1].replace(/\^/g, '**').trim();
        const val = Function(`"use strict"; return (${expr});`)();
        if (typeof val === 'number' && Number.isFinite(val)) resultText = String(Math.round(val * 100000) / 100000);
    } catch (e) {}
    if (resultText === null) return null;
    const card = document.createElement('div');
    card.className = 'mt-2 p-3 rounded-xl border font-mono text-xs flex items-center justify-between gap-3';
    card.style.backgroundColor = 'var(--panel-bg)';
    card.style.borderColor = 'var(--accent-secondary)';
    card.innerHTML = `<span class="text-[10px] font-bold uppercase" style="color:var(--accent-secondary);">🧮 A2UI MATH SKILL</span>
        <span class="font-bold">${escapeHtml(mathMatch[1].trim())} = <strong style="color:#10b981;">${escapeHtml(resultText)}</strong></span>`;
    return card;
}

let maplibreActive = false;
let maplibreProtocolRegistered = false;
let maplibreInstance = null;
let mapRegionList = [];
let activeRegion = null;
let mapMarkers = [];

function mapThemeColors() {
    const rootStyle = getComputedStyle(document.documentElement);
    const theme = document.documentElement.getAttribute('data-theme') || 'midnight-gold';
    const light = theme === 'technical-paper' || theme === 'light';
    return {
        bg: rootStyle.getPropertyValue('--bg-canvas').trim() || (light ? '#f4f6f8' : '#07111e'),
        ink: rootStyle.getPropertyValue('--contrast-ink').trim() || (light ? '#0b0d17' : '#f59e0b'),
        land: light ? '#dfe3e8' : '#10243d',
        accentPrimary: rootStyle.getPropertyValue('--accent-primary').trim() || '#f59e0b',
        accentSecondary: rootStyle.getPropertyValue('--accent-secondary').trim() || '#38bdf8',
        hexBase: rootStyle.getPropertyValue('--hex-base').trim() || '#10243d',
        hexStroke: rootStyle.getPropertyValue('--hex-stroke').trim() || '#1a3960'
    };
}

function buildGraticuleGeoJSON() {
    const features = [];
    for (let lon = -180; lon <= 180; lon += 30) {
        const line = [];
        for (let lat = -85; lat <= 85; lat += 5) line.push([lon, lat]);
        features.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: line } });
    }
    for (let lat = -75; lat <= 75; lat += 15) {
        const line = [];
        for (let lon = -180; lon <= 180; lon += 5) line.push([lon, lat]);
        features.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: line } });
    }
    return { type: 'FeatureCollection', features };
}

function buildMapStyle(archiveUrl) {
    const colors = mapThemeColors();
    return {
        version: 8,
        glyphs: `${window.location.origin}/fonts/{fontstack}/{range}.pbf`,
        sources: {
            basemap: { type: 'vector', url: archiveUrl },
            graticule: { type: 'geojson', data: buildGraticuleGeoJSON() }
        },
        layers: [
            { id: 'bg', type: 'background', paint: { 'background-color': colors.bg } },
            {
                id: 'land-fill', type: 'fill', source: 'basemap', 'source-layer': 'countries',
                paint: { 'fill-color': colors.land, 'fill-opacity': 1 }
            },
            {
                id: 'land-line', type: 'line', source: 'basemap', 'source-layer': 'countries',
                paint: {
                    'line-color': colors.ink,
                    'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.4, 5, 0.8, 8, 1.1],
                    'line-opacity': 0.55
                }
            },
            {
                id: 'graticule', type: 'line', source: 'graticule',
                layout: { visibility: showGraticule ? 'visible' : 'none' },
                paint: { 'line-color': colors.ink, 'line-width': 0.5, 'line-opacity': 0.15 }
            },
            {
                id: 'country-labels', type: 'symbol', source: 'basemap', 'source-layer': 'labels',
                minzoom: 1.5,
                layout: {
                    'text-field': ['get', 'name'],
                    'text-font': ['Noto Sans Regular'],
                    'text-size': ['interpolate', ['linear'], ['zoom'], 2, 10, 5, 13, 8, 15],
                    'text-max-width': 9,
                    'text-padding': 14,
                    'text-letter-spacing': 0.06
                },
                paint: {
                    'text-color': colors.ink,
                    'text-halo-color': colors.bg,
                    'text-halo-width': 1.6,
                    'text-opacity': 0.92
                }
            }
        ]
    };
}

function buildStreetStyle(archiveUrl) {
    const colors = mapThemeColors();
    const ink = colors.ink;
    const theme = document.documentElement.getAttribute('data-theme') || 'midnight-gold';
    const isLight = theme === 'technical-paper' || theme === 'light';
    const roadColor = isLight ? '#475569' : ink;
    const placeLabelColor = isLight ? '#0f172a' : '#f8fafc';
    const roadLabelColor = isLight ? '#1e293b' : '#e2e8f0';
    const roadWidth = ['interpolate', ['linear'], ['zoom'],
        5, ['match', ['get', 'kind_detail'],
            ['motorway', 'motorway_link', 'trunk', 'trunk_link'], 1.1, 0.5],
        9, ['match', ['get', 'kind_detail'],
            ['motorway', 'motorway_link', 'trunk', 'trunk_link'], 1.9,
            ['primary', 'primary_link'], 1.5, 0.7],
        12, ['match', ['get', 'kind_detail'],
            ['motorway', 'motorway_link', 'trunk', 'trunk_link'], 2.9,
            ['primary', 'primary_link'], 2.3,
            ['secondary', 'secondary_link'], 1.7, 1.1],
        15, ['match', ['get', 'kind_detail'],
            ['motorway', 'motorway_link', 'trunk', 'trunk_link'], 5.5,
            ['primary', 'primary_link'], 4.2,
            ['secondary', 'secondary_link'], 3.2,
            ['tertiary', 'tertiary_link', 'living_street'], 2.5, 1.8]];
    const placeSize = ['interpolate', ['linear'], ['zoom'],
        4, ['match', ['get', 'kind_detail'], 'city', 12, 'town', 10, 9],
        9, ['match', ['get', 'kind_detail'], 'city', 16, 'town', 14, 'suburb', 12, 11],
        13, ['match', ['get', 'kind_detail'], 'city', 20, 'town', 17, 'suburb', 14, 12]];
    return {
        version: 8,
        glyphs: `${window.location.origin}/fonts/{fontstack}/{range}.pbf`,
        sources: {
            basemap: { type: 'vector', url: archiveUrl },
            graticule: { type: 'geojson', data: buildGraticuleGeoJSON() }
        },
        layers: [
            { id: 'bg', type: 'background', paint: { 'background-color': colors.bg } },
            {
                id: 'earth-fill', type: 'fill', source: 'basemap', 'source-layer': 'earth',
                paint: { 'fill-color': colors.land }
            },
            {
                id: 'water-fill', type: 'fill', source: 'basemap', 'source-layer': 'water',
                paint: { 'fill-color': ink, 'fill-opacity': 0.13 }
            },
            {
                id: 'water-line', type: 'line', source: 'basemap', 'source-layer': 'water',
                minzoom: 11,
                paint: {
                    'line-color': ink, 'line-opacity': 0.5,
                    'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.6, 14, 1.4, 15, 2]
                }
            },
            {
                id: 'landcover-fill', type: 'fill', source: 'basemap', 'source-layer': 'landcover',
                minzoom: 4,
                paint: { 'fill-color': ink, 'fill-opacity': 0.05 }
            },
            {
                id: 'landuse-fill', type: 'fill', source: 'basemap', 'source-layer': 'landuse',
                minzoom: 9,
                paint: { 'fill-color': ink, 'fill-opacity': 0.06 }
            },
            {
                id: 'buildings-fill', type: 'fill', source: 'basemap', 'source-layer': 'buildings',
                minzoom: 12,
                paint: { 'fill-color': ink, 'fill-opacity': 0.17 }
            },
            {
                id: 'boundaries-line', type: 'line', source: 'basemap', 'source-layer': 'boundaries',
                minzoom: 4,
                paint: {
                    'line-color': ink, 'line-width': 0.8, 'line-opacity': 0.4,
                    'line-dasharray': [2.5, 2.5]
                }
            },
            {
                id: 'roads-line', type: 'line', source: 'basemap', 'source-layer': 'roads',
                minzoom: 3,
                filter: ['in', ['get', 'kind'], ['literal', ['highway', 'major_road', 'minor_road', 'other', 'aeroway']]],
                layout: { 'line-cap': 'round', 'line-join': 'round' },
                paint: {
                    'line-color': roadColor,
                    'line-width': roadWidth,
                    'line-opacity': ['match', ['get', 'kind'], 'highway', 0.68, 'major_road', 0.54, 0.36]
                }
            },
            {
                id: 'roads-rail', type: 'line', source: 'basemap', 'source-layer': 'roads',
                minzoom: 9,
                filter: ['==', ['get', 'kind'], 'rail'],
                paint: {
                    'line-color': ink, 'line-opacity': 0.65,
                    'line-width': ['interpolate', ['linear'], ['zoom'], 9, 0.8, 14, 1.5],
                    'line-dasharray': [4, 3]
                }
            },
            {
                id: 'roads-ferry', type: 'line', source: 'basemap', 'source-layer': 'roads',
                minzoom: 6,
                filter: ['in', ['get', 'kind'], ['literal', ['ferry', 'aerialway']]],
                paint: {
                    'line-color': ink, 'line-opacity': 0.55, 'line-width': 1,
                    'line-dasharray': [2, 3]
                }
            },
            {
                id: 'roads-path', type: 'line', source: 'basemap', 'source-layer': 'roads',
                minzoom: 14,
                filter: ['==', ['get', 'kind'], 'path'],
                paint: {
                    'line-color': ink, 'line-opacity': 0.6, 'line-width': 0.8,
                    'line-dasharray': [2, 2]
                }
            },
            {
                id: 'road-labels', type: 'symbol', source: 'basemap', 'source-layer': 'roads',
                minzoom: 13,
                filter: ['any', ['has', 'name'], ['has', 'ref']],
                layout: {
                    'symbol-placement': 'line',
                    'text-field': ['coalesce', ['get', 'name'], ['get', 'ref']],
                    'text-font': ['Noto Sans Regular'],
                    'text-size': 11,
                    'text-padding': 4,
                    'text-max-angle': 30,
                    'text-letter-spacing': 0.02
                },
                paint: {
                    'text-color': roadLabelColor,
                    'text-halo-color': colors.bg,
                    'text-halo-width': 2.4,
                    'text-opacity': 0.96
                }
            },
            {
                id: 'place-labels', type: 'symbol', source: 'basemap', 'source-layer': 'places',
                minzoom: 4,
                filter: ['all',
                    ['==', ['get', 'kind'], 'locality'],
                    ['in', ['get', 'kind_detail'], ['literal', ['city', 'town', 'village', 'hamlet', 'suburb', 'locality', 'farm']]],
                ],
                layout: {
                    'text-field': ['coalesce', ['get', 'name'], ['get', 'name:en']],
                    'text-font': ['Noto Sans Regular'],
                    'text-size': placeSize,
                    'text-padding': 6,
                    'text-max-width': 8
                },
                paint: {
                    'text-color': placeLabelColor,
                    'text-halo-color': colors.bg,
                    'text-halo-width': 2.8,
                    'text-opacity': 0.98
                }
            },
            {
                id: 'hood-labels', type: 'symbol', source: 'basemap', 'source-layer': 'places',
                minzoom: 13,
                filter: ['==', ['get', 'kind'], 'neighbourhood'],
                layout: {
                    'text-field': ['coalesce', ['get', 'name'], ['get', 'name:en']],
                    'text-font': ['Noto Sans Regular'],
                    'text-size': ['interpolate', ['linear'], ['zoom'], 13, 11, 15, 13],
                    'text-padding': 4,
                    'text-max-width': 8,
                    'text-transform': 'uppercase',
                    'text-letter-spacing': 0.08
                },
                paint: {
                    'text-color': placeLabelColor,
                    'text-halo-color': colors.bg,
                    'text-halo-width': 2.4,
                    'text-opacity': 0.92
                }
            }
        ]
    };
}

async function detectRegionMeta(file) {
    const fallbackSchema = file.replace(/\.pmtiles$/, '') === 'world' ? 'overview' : 'street';
    try {
        const pm = new pmtiles.PMTiles(`${window.location.origin}/maps/${file}`);
        const header = await pm.getHeader();
        const meta = await pm.getMetadata().catch(() => null);
        let ids = [];
        if (meta) {
            if (Array.isArray(meta.vector_layers)) {
                ids = meta.vector_layers.map((l) => l.id);
            } else if (typeof meta.json === 'string') {
                try {
                    const parsed = JSON.parse(meta.json);
                    if (Array.isArray(parsed.vector_layers)) ids = parsed.vector_layers.map((l) => l.id);
                } catch (e) {}
            }
        }
        let schema;
        if (ids.length) schema = ids.includes('roads') ? 'street' : 'overview';
        else schema = fallbackSchema;
        const b = [header.minLon, header.minLat, header.maxLon, header.maxLat];
        const bounds = b.every((v) => typeof v === 'number' && isFinite(v)) ? b : null;
        return {
            schema,
            bounds,
            maxzoom: header.maxZoom || (schema === 'street' ? 15 : 8),
            center: (isFinite(header.centerLon) && isFinite(header.centerLat))
                ? [header.centerLon, header.centerLat] : null
        };
    } catch (e) {
        return { schema: fallbackSchema, bounds: null, maxzoom: fallbackSchema === 'street' ? 15 : 8, center: null };
    }
}

function formatRegionSize(bytes) {
    if (bytes >= 1073741824) return (bytes / 1073741824).toFixed(2) + ' GB';
    if (bytes >= 1048576) return (bytes / 1048576).toFixed(1) + ' MB';
    if (bytes >= 1024) return (bytes / 1024).toFixed(0) + ' KB';
    return bytes + ' B';
}

function renderRegionList() {
    const sel = document.getElementById('map-region-select');
    if (sel) {
        sel.innerHTML = '';
        mapRegionList.forEach(r => {
            const opt = document.createElement('option');
            opt.value = r.filename;
            opt.textContent = `📍 ${r.name.toUpperCase()} (${formatRegionSize(r.size_bytes)})`;
            if (activeRegion && activeRegion.filename === r.filename) opt.selected = true;
            sel.appendChild(opt);
        });
    }

    const host = document.getElementById('map-regions');
    if (!host) return;
    host.innerHTML = '';
    if (mapRegionList.length === 0) return;

    const cap = document.createElement('div');
    cap.className = 'pointer-events-none font-mono text-[9px] px-2 py-0.5 rounded border tracking-widest';
    cap.style.cssText = 'background-color: var(--panel-bg); border-color: var(--border-subtle); color: var(--text-muted);';
    cap.textContent = 'INSTALLED REGIONS';
    host.appendChild(cap);

    mapRegionList.forEach((r) => {
        const active = activeRegion && activeRegion.filename === r.filename;
        const row = document.createElement('div');
        row.className = 'flex items-center gap-1';

        const btn = document.createElement('button');
        btn.className = 'text-left px-2.5 py-1 rounded border transition-all';
        btn.style.cssText = active
            ? 'background-color: var(--panel-bg); border-color: var(--contrast-ink); color: var(--text-main);'
            : 'background-color: var(--panel-bg); border-color: var(--border-subtle); color: var(--text-secondary); opacity: 0.85;';
        btn.innerHTML = `<span style="font-weight:600">${escapeHtml(r.name)}</span> <span style="color:var(--text-muted)">${escapeHtml(formatRegionSize(r.size_bytes))}</span>`;
        btn.title = `Switch map to ${r.filename}`;
        btn.addEventListener('click', () => switchMapRegion(r.filename));
        row.appendChild(btn);

        if (r.name !== 'world') {
            const del = document.createElement('button');
            del.className = 'kiosk-hide px-1.5 py-1 rounded border transition-all opacity-70 hover:opacity-100';
            del.style.cssText = 'background-color: var(--panel-bg); border-color: var(--border-subtle); color: var(--text-muted);';
            del.textContent = '✕';
            del.title = `Delete the ${r.name} region pack`;
            del.addEventListener('click', () => deleteRegionPack(r.filename));
            row.appendChild(del);
        }
        host.appendChild(row);
    });

    const hint = document.createElement('div');
    hint.className = 'pointer-events-none font-mono text-[9px] px-2 py-0.5 rounded border';
    hint.style.cssText = 'background-color: var(--panel-bg); border-color: var(--border-subtle); color: var(--text-muted);';
    hint.textContent = '↓ TOOL → DOWNLOAD MORE REGIONS';
    host.appendChild(hint);
}

async function deleteRegionPack(filename) {
    const label = filename.replace(/\.pmtiles$/, '');
    const ok = await showMazzarothDialog({
        title: 'DELETE OFFLINE MAP',
        message: `Remove the "${label}" offline region pack from local storage?`,
        mode: 'confirm',
        confirmLabel: 'DELETE',
        danger: true
    });
    if (!ok) return;
    try {
        await deleteMapRegion(filename);
    } catch (e) {
        setMapStatus(`DELETE: ${e.message}`, true);
        return;
    }
    const wasActive = activeRegion && activeRegion.filename === filename;
    try { mapRegionList = (await getMaps()) || []; } catch (e) { mapRegionList = []; }
    renderRegionList();
    if (wasActive) {
        const fallback = mapRegionList.find((r) => r.name === 'world') || mapRegionList[0];
        if (fallback) {
            try { localStorage.setItem('mazzaroth:mapRegion', fallback.filename); } catch (e) {}
            await mountMapLibre(fallback.filename);
        } else {
            teardownMapLibre();
        }
    }
}

async function switchMapRegion(file) {
    if (typeof maplibregl === 'undefined') return;
    if (!mapRegionList.some((r) => r.filename === file)) return;
    if (activeRegion && activeRegion.filename === file && maplibreActive) return;
    setMapStatus(`MAPLIBRE: loading ${file}...`, false);
    teardownMapLibre();
    try { localStorage.setItem('mazzaroth:mapRegion', file); } catch (e) {}
    await mountMapLibre(file);
}

// ---------------------------------------------------------------------------
// Browser downloader: curated country packs + live fetch status (no-code UX)
// ---------------------------------------------------------------------------

const COUNTRY_PACKS = [
    // Asia
    { n: 'Japan', b: [122.9, 24.0, 145.9, 45.6], z: 14 },
    { n: 'South Korea', b: [126.0, 33.1, 131.9, 38.7], z: 14 },
    { n: 'North Korea', b: [124.3, 37.6, 130.7, 43.1], z: 12 },
    { n: 'China', b: [73.4, 18.0, 135.1, 53.6], z: 10 },
    { n: 'Taiwan', b: [119.9, 21.8, 122.1, 25.4], z: 14 },
    { n: 'Hong Kong', b: [113.8, 22.1, 114.5, 22.6], z: 15 },
    { n: 'Singapore', b: [103.6, 1.15, 104.1, 1.48], z: 15 },
    { n: 'Philippines', b: [116.9, 4.6, 126.6, 21.2], z: 12 },
    { n: 'Vietnam', b: [102.1, 8.4, 109.6, 23.4], z: 12 },
    { n: 'Thailand', b: [97.2, 5.6, 105.7, 20.5], z: 13 },
    { n: 'Malaysia', b: [99.6, 0.7, 119.5, 7.4], z: 13 },
    { n: 'Indonesia', b: [95.0, -11.1, 141.1, 6.0], z: 11 },
    { n: 'Myanmar', b: [92.2, 9.8, 101.2, 28.6], z: 12 },
    { n: 'India', b: [68.1, 6.7, 97.4, 35.5], z: 11 },
    { n: 'Nepal', b: [80.0, 26.3, 88.3, 30.5], z: 13 },
    { n: 'Sri Lanka', b: [79.7, 5.9, 81.9, 9.9], z: 14 },
    { n: 'Bangladesh', b: [88.0, 20.6, 92.7, 26.6], z: 13 },
    { n: 'Pakistan', b: [60.8, 23.7, 77.0, 36.9], z: 11 },
    { n: 'Mongolia', b: [87.7, 41.6, 119.9, 52.2], z: 11 },
    // Oceania
    { n: 'Australia', b: [112.9, -43.7, 153.7, -10.0], z: 11 },
    { n: 'New Zealand', b: [166.4, -47.3, 178.7, -34.4], z: 13 },
    { n: 'Fiji', b: [173.5, -20.7, 180.0, -12.4], z: 14 },
    // Americas
    { n: 'United States', b: [-125.0, 24.4, -66.9, 49.4], z: 10 },
    { n: 'Canada', b: [-141.0, 41.7, -52.6, 83.1], z: 10 },
    { n: 'Mexico', b: [-118.5, 14.5, -86.7, 32.7], z: 12 },
    { n: 'Guatemala', b: [-92.3, 13.7, -88.2, 17.9], z: 13 },
    { n: 'Cuba', b: [-85.0, 19.8, -74.1, 23.3], z: 13 },
    { n: 'Brazil', b: [-74.0, -33.8, -34.7, 5.3], z: 10 },
    { n: 'Argentina', b: [-73.6, -55.1, -53.6, -21.8], z: 11 },
    { n: 'Chile', b: [-75.7, -56.0, -66.4, -17.5], z: 11 },
    { n: 'Peru', b: [-81.4, -18.4, -68.6, -0.0], z: 11 },
    { n: 'Colombia', b: [-79.1, -4.3, -66.9, 13.4], z: 11 },
    // Europe
    { n: 'United Kingdom', b: [-8.8, 49.9, 1.8, 60.9], z: 13 },
    { n: 'Ireland', b: [-10.6, 51.4, -5.9, 55.4], z: 14 },
    { n: 'France', b: [-5.5, 41.3, 9.7, 51.2], z: 12 },
    { n: 'Spain', b: [-9.5, 36.0, 3.4, 43.9], z: 13 },
    { n: 'Portugal', b: [-9.6, 36.9, -6.1, 42.2], z: 13 },
    { n: 'Germany', b: [5.8, 47.2, 15.1, 55.1], z: 12 },
    { n: 'Italy', b: [6.6, 36.6, 18.6, 47.1], z: 13 },
    { n: 'Netherlands', b: [3.3, 50.7, 7.3, 53.6], z: 14 },
    { n: 'Belgium', b: [2.5, 49.5, 6.4, 51.6], z: 14 },
    { n: 'Switzerland', b: [5.9, 45.8, 10.5, 47.9], z: 14 },
    { n: 'Austria', b: [9.5, 46.3, 17.2, 49.1], z: 13 },
    { n: 'Denmark', b: [8.0, 54.5, 15.2, 57.8], z: 14 },
    { n: 'Norway', b: [4.6, 58.0, 31.1, 71.2], z: 12 },
    { n: 'Sweden', b: [10.9, 55.3, 24.2, 69.1], z: 12 },
    { n: 'Finland', b: [19.4, 59.7, 31.6, 70.2], z: 12 },
    { n: 'Poland', b: [14.1, 49.0, 24.2, 54.9], z: 12 },
    { n: 'Czechia', b: [12.0, 48.5, 18.9, 51.1], z: 13 },
    { n: 'Greece', b: [19.3, 34.7, 29.7, 41.8], z: 13 },
    { n: 'Turkey', b: [25.6, 35.8, 44.9, 42.2], z: 11 },
    { n: 'Ukraine', b: [22.1, 44.3, 40.3, 52.4], z: 11 },
    { n: 'Russia', b: [19.2, 41.1, 180.0, 77.7], z: 9 },
    // Africa & Middle East
    { n: 'Egypt', b: [24.7, 22.0, 36.9, 31.7], z: 11 },
    { n: 'Morocco', b: [-13.2, 27.7, -1.0, 35.9], z: 12 },
    { n: 'Nigeria', b: [2.6, 4.2, 14.7, 13.9], z: 11 },
    { n: 'Kenya', b: [33.9, -4.7, 41.9, 5.1], z: 12 },
    { n: 'Ethiopia', b: [33.0, 3.4, 48.0, 14.9], z: 11 },
    { n: 'South Africa', b: [16.4, -34.9, 32.9, -22.1], z: 11 },
    { n: 'Saudi Arabia', b: [34.5, 16.3, 55.7, 32.2], z: 11 },
    { n: 'United Arab Emirates', b: [51.5, 22.6, 56.5, 26.1], z: 13 },
    { n: 'Israel', b: [34.2, 29.4, 35.9, 33.3], z: 14 }
];

let fetchPollTimer = null;
let lastFetchState = null;
let downloadPanelReady = false;

function slugifyRegion(name) {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function setDownloadUi(state, text) {
    const status = document.getElementById('map-download-status');
    const go = document.getElementById('map-download-go');
    if (status) {
        status.textContent = text || '';
        status.dataset.state = state || 'idle';
        status.style.color = state === 'error' ? 'var(--text-main)' : 'var(--text-secondary)';
    }
    if (go) go.disabled = (state === 'running');
    if (go) go.style.opacity = (state === 'running') ? '0.5' : '1';
}

export function toggleDownloadPanel() {
    const panel = document.getElementById('map-download-panel');
    if (!panel) return;
    if (panel.classList.contains('hidden')) {
        openDownloadPanel();
    } else {
        panel.classList.add('hidden');
        stopFetchPoll();
    }
}

function openDownloadPanel() {
    const panel = document.getElementById('map-download-panel');
    const sel = document.getElementById('map-download-country');
    if (!panel || !sel) return;
    if (!downloadPanelReady || sel.options.length === 0) {
        sel.innerHTML = '';
        COUNTRY_PACKS.forEach((c) => {
            const opt = document.createElement('option');
            opt.value = c.n;
            opt.textContent = `${c.n} · z${c.z}`;
            sel.appendChild(opt);
        });
        sel.value = 'Japan';
        downloadPanelReady = true;
    }
    panel.classList.remove('hidden');
    // resume a download that may be running (started earlier / survives reload)
    startFetchPoll();
    pollFetchStatus();
}

function startFetchPoll() {
    if (fetchPollTimer) return;
    fetchPollTimer = setInterval(pollFetchStatus, 1500);
}

function stopFetchPoll() {
    if (fetchPollTimer) {
        clearInterval(fetchPollTimer);
        fetchPollTimer = null;
    }
}

async function pollFetchStatus() {
    let st;
    try {
        st = await getMapFetchStatus();
    } catch (e) {
        return;
    }
    if (!st) return;
    const last = (st.log && st.log.length) ? st.log[st.log.length - 1] : '';
    if (st.state === 'running') {
        lastFetchState = 'running';
        setDownloadUi('running', `● DOWNLOADING ${st.region} — ${last}`);
        return;
    }
    if (st.state === 'done') {
        const wasRunning = lastFetchState === 'running';
        lastFetchState = 'done';
        setDownloadUi('done', `✓ ${st.region} ready`);
        stopFetchPoll();
        if (wasRunning) await openFetchedRegion(st.region);
        return;
    }
    if (st.state === 'error') {
        lastFetchState = 'error';
        setDownloadUi('error', `✗ ${st.message || 'download failed'}`);
        stopFetchPoll();
        return;
    }
    // idle
    if (lastFetchState !== 'done') setDownloadUi('idle', 'PICK A COUNTRY BELOW');
    lastFetchState = 'idle';
}

async function openFetchedRegion(region) {
    try { mapRegionList = (await getMaps()) || []; } catch (e) { mapRegionList = []; }
    renderRegionList();
    const file = `${region}.pmtiles`;
    if (mapRegionList.some((r) => r.filename === file)) {
        setDownloadUi('done', `✓ ${region} ready — opening it now`);
        await switchMapRegion(file);
    }
}

export async function startSelectedDownload() {
    const sel = document.getElementById('map-download-country');
    if (!sel) return;
    const pack = COUNTRY_PACKS.find((c) => c.n === sel.value);
    if (!pack) return;
    const name = slugifyRegion(pack.n);
    setDownloadUi('running', `● REQUESTING ${pack.n} (z${pack.z})…`);
    try {
        await startMapFetch(pack.b, name, pack.z);
    } catch (e) {
        setDownloadUi('error', `✗ ${e.message}`);
        return;
    }
    lastFetchState = 'running';
    startFetchPoll();
}

function teardownMapLibre() {
    mapMarkers.forEach((m) => { try { m.remove(); } catch (e) {} });
    mapMarkers = [];
    if (maplibreInstance) {
        try { maplibreInstance.remove(); } catch (e) {}
    }
    maplibreInstance = null;
    maplibreActive = false;
    window.__maplibre = null;
    const cont = document.getElementById('maplibre-container');
    if (cont) cont.classList.add('hidden');
    if (mCanvas) mCanvas.classList.remove('hidden');
    const attr = document.getElementById('map-attribution');
    if (attr) attr.classList.add('hidden');
}

function applyMapLibreTheme() {
    if (!maplibreActive || !maplibreInstance) return;
    const colors = mapThemeColors();
    const set = (id, prop, val) => {
        try { maplibreInstance.setPaintProperty(id, prop, val); } catch (e) {}
    };
    if (activeRegion && activeRegion.schema === 'street') {
        set('bg', 'background-color', colors.bg);
        set('earth-fill', 'fill-color', colors.land);
        set('water-fill', 'fill-color', colors.ink);
        set('water-line', 'line-color', colors.ink);
        set('landcover-fill', 'fill-color', colors.ink);
        set('landuse-fill', 'fill-color', colors.ink);
        set('buildings-fill', 'fill-color', colors.ink);
        set('boundaries-line', 'line-color', colors.ink);
        set('roads-line', 'line-color', colors.ink);
        set('roads-rail', 'line-color', colors.ink);
        set('roads-ferry', 'line-color', colors.ink);
        set('roads-path', 'line-color', colors.ink);
        set('road-labels', 'text-color', colors.ink);
        set('road-labels', 'text-halo-color', colors.bg);
        set('place-labels', 'text-color', colors.ink);
        set('place-labels', 'text-halo-color', colors.bg);
        set('hood-labels', 'text-color', colors.ink);
        set('hood-labels', 'text-halo-color', colors.bg);
        return;
    }
    set('bg', 'background-color', colors.bg);
    set('land-fill', 'fill-color', colors.land);
    set('land-line', 'line-color', colors.ink);
    set('graticule', 'line-color', colors.ink);
    set('country-labels', 'text-color', colors.ink);
    set('country-labels', 'text-halo-color', colors.bg);
}

function updateCoordsHud(lon, lat) {
    const coordsEl = document.getElementById('map-cursor-coords');
    if (!coordsEl) return;
    if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
        coordsEl.innerText = `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(2)}° ${lon >= 0 ? 'E' : 'W'}`;
    }
}

function addGeocacheMarkers() {
    if (!maplibreInstance) return;
    GEOCACHES.forEach((geo) => {
        const el = document.createElement('div');
        el.className = 'geocache-marker';
        el.setAttribute('role', 'button');
        el.setAttribute('title', geo.name);

        const ring = document.createElement('span');
        ring.className = 'geocache-ring';
        const label = document.createElement('span');
        label.className = 'geocache-label';
        label.textContent = geo.name;

        el.appendChild(ring);
        el.appendChild(label);
        el.addEventListener('click', (ev) => {
            ev.stopPropagation();
            if (onSelectGeocacheCallback) {
                onSelectGeocacheCallback({
                    id: geo.id,
                    name: geo.name,
                    tags: ['GEOCACHE', 'OFFLINE_VAULT'],
                    chapters: [
                        geo.desc,
                        `Chapter 2: Ground site coordinates confirmed at ${geo.lat.toFixed(2)}° Lat, ${geo.lon.toFixed(2)}° Lon. Vector cartography verified with zero network dependencies.`,
                        'Chapter 3: Regional communications status: Offline local storage mirror intact.'
                    ],
                    connections: ['NEXUS-0']
                });
            }
        });

        const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
            .setLngLat([geo.lon, geo.lat])
            .addTo(maplibreInstance);
        mapMarkers.push(marker);
    });
}

function setMapStatus(msg, isError) {
    const el = document.getElementById('maplibre-status');
    if (!el) return;
    if (!msg) {
        el.classList.add('hidden');
        return;
    }
    el.innerText = msg;
    el.classList.remove('hidden');
    el.style.color = isError ? '#ef4444' : 'var(--text-secondary)';
    el.style.borderColor = isError ? '#ef4444' : 'var(--panel-border)';
}

async function bootMapLibre() {
    if (typeof maplibregl === 'undefined' || typeof pmtiles === 'undefined') {
        setMapStatus('MAPLIBRE: vendor lib missing — canvas fallback (hard refresh Ctrl+Shift+R)', true);
        return;
    }

    if (!maplibreProtocolRegistered) {
        try {
            const protocol = new pmtiles.Protocol();
            maplibregl.addProtocol('pmtiles', protocol.tile);
            maplibreProtocolRegistered = true;
        } catch (e) {
            setMapStatus('MAPLIBRE: protocol registration failed — canvas fallback', true);
            return;
        }
    }

    try {
        mapRegionList = (await getMaps()) || [];
    } catch (e) {
        setMapStatus('MAPLIBRE: /api/maps unreachable — canvas fallback', true);
        return;
    }
    if (mapRegionList.length === 0) {
        setMapStatus('MAPLIBRE: maps/*.pmtiles missing — canvas fallback', false);
        return;
    }

    const container = document.getElementById('maplibre-container');
    if (!container) {
        setMapStatus('MAPLIBRE: #maplibre-container missing — hard refresh (Ctrl+Shift+R)', true);
        return;
    }

    renderRegionList();

    let file = null;
    try { file = localStorage.getItem('mazzaroth:mapRegion'); } catch (e) {}
    if (!file || !mapRegionList.some((r) => r.filename === file)) {
        const world = mapRegionList.find((r) => r.name === 'world');
        file = (world || mapRegionList[0]).filename;
    }
    await mountMapLibre(file);
}

let maplibreMountGeneration = 0;

async function mountMapLibre(file) {
    const currentGen = ++maplibreMountGeneration;
    const info = await detectRegionMeta(file);
    if (currentGen !== maplibreMountGeneration) return;

    activeRegion = { filename: file, ...info };
    const isStreet = info.schema === 'street';
    const container = document.getElementById('maplibre-container');
    if (!container) {
        setMapStatus('MAPLIBRE: #maplibre-container missing — hard refresh (Ctrl+Shift+R)', true);
        return;
    }

    setMapStatus(`MAPLIBRE: booting ${file}...`, false);

    try {
        const archiveUrl = `pmtiles://${window.location.origin}/maps/${file}`;
        maplibreInstance = new maplibregl.Map({
            container: 'maplibre-container',
            style: isStreet ? buildStreetStyle(archiveUrl) : buildMapStyle(archiveUrl),
            center: [10, 25],
            zoom: 1.5,
            minZoom: 1,
            maxZoom: isStreet ? (info.maxzoom || 15) : 8,
            attributionControl: false,
            dragRotate: false,
            pitchWithRotate: false
        });
        window.__maplibre = maplibreInstance;

        maplibreInstance.on('load', () => updateSavedPinsGeoJSON());

        maplibreInstance.on('click', async (ev) => {
            const out = document.getElementById('map-ruler-readout');
            if (pinDropActive) {
                const name = await showMazzarothDialog({
                    title: 'SAVE WAYPOINT PIN',
                    message: `Name this waypoint (${ev.lngLat.lat.toFixed(4)}°, ${ev.lngLat.lng.toFixed(4)}°):`,
                    mode: 'prompt',
                    defaultValue: 'Water / Camp',
                    confirmLabel: 'SAVE PIN'
                });
                if (name) {
                    const pins = getSavedMapPins();
                    pins.push({ name: name.trim(), lat: ev.lngLat.lat, lon: ev.lngLat.lng });
                    saveMapPins(pins);
                    updateSavedPinsGeoJSON();
                    saveVaultNote(`Waypoint: ${name.trim()}`, `Coordinates: ${ev.lngLat.lat.toFixed(4)}°, ${ev.lngLat.lng.toFixed(4)}°`).catch(() => {});
                    renderZoneBlueBento('map', null);
                    if (out) { out.classList.remove('hidden'); out.textContent = `Saved pin "${name.trim()}"`; }
                }
                return;
            }
            if (boxDrawActive) {
                boxDrawPts.push(ev.lngLat);
                if (boxDrawPts.length > 2) boxDrawPts = [ev.lngLat];
                updateBoxDrawGeoJSON();
                if (boxDrawPts.length === 1) {
                    if (out) { out.classList.remove('hidden'); out.textContent = 'Corner 1 set — click Corner 2'; }
                } else {
                    const w = Math.min(boxDrawPts[0].lng, boxDrawPts[1].lng).toFixed(3);
                    const e = Math.max(boxDrawPts[0].lng, boxDrawPts[1].lng).toFixed(3);
                    const s = Math.min(boxDrawPts[0].lat, boxDrawPts[1].lat).toFixed(3);
                    const n = Math.max(boxDrawPts[0].lat, boxDrawPts[1].lat).toFixed(3);
                    const areaName = await showMazzarothDialog({
                        title: 'CUSTOM BOX DOWNLOAD',
                        message: `Download custom box (${w},${s} → ${e},${n}) as:`,
                        mode: 'prompt',
                        defaultValue: `box-${Math.round(parseFloat(s))}-${Math.round(parseFloat(w))}`,
                        confirmLabel: 'FETCH PACK'
                    });
                    if (areaName) {
                        openDownloadPanel();
                        const clean = slugifyRegion(areaName) || 'custom-area';
                        lastFetchState = 'running';
                        setDownloadUi('running', `● STARTING CUSTOM BOX ${clean}...`);
                        try {
                            await startMapFetch({ bbox: `${w},${s},${e},${n}`, name: clean, maxzoom: 14 });
                            startFetchPoll();
                        } catch (err) {
                            lastFetchState = 'error';
                            setDownloadUi('error', `FAILED: ${err.message}`);
                        }
                    }
                    boxDrawActive = false;
                }
                return;
            }
            if (!rulerActive) return;
            rulerPts.push(ev.lngLat);
            if (rulerPts.length > 2) rulerPts = [ev.lngLat];
            updateRulerGeoJSON();
            if (!out) return;
            out.classList.remove('hidden');
            if (rulerPts.length === 1) {
                out.textContent = `Pin A set (${ev.lngLat.lat.toFixed(3)}°, ${ev.lngLat.lng.toFixed(3)}°) — click Pin B`;
            } else {
                const res = haversineAndBearing(rulerPts[0], rulerPts[1]);
                out.textContent = `A→B: ${res.km.toFixed(2)} km (${res.nmi.toFixed(2)} nmi) · Bearing ${res.brg.toFixed(0)}°`;
            }
        });

        maplibreInstance.on('error', (e) => {
            const msg = e && e.error ? e.error.message : String(e);
            console.warn('MapLibre:', msg);
            setMapStatus(`MAPLIBRE: ${msg}`, true);
        });

        await new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error('style load timeout (8s)')), 8000);
            maplibreInstance.once('load', () => {
                clearTimeout(timer);
                resolve();
            });
        });

        if (currentGen !== maplibreMountGeneration) return;

        const attr = document.getElementById('map-attribution');
        if (attr) attr.classList.toggle('hidden', !isStreet);

        const applyRegionView = () => {
            if (!maplibreInstance) return;
            if (isStreet && info.bounds) {
                maplibreInstance.fitBounds(info.bounds, { padding: 36, duration: 0 });
                const z = maplibreInstance.getZoom();
                maplibreInstance.setMinZoom(Math.max(3, z - 1));
            } else if (!isStreet) {
                maplibreInstance.fitBounds([[-170, -58], [170, 78]], { padding: 26, duration: 0 });
            }
            updateCoordsHud(maplibreInstance.getCenter().lng, maplibreInstance.getCenter().lat);
        };
        if (isStreet && info.bounds) {
            try { maplibreInstance.maxBounds(info.bounds); } catch (e) {}
        }
        // The map view may still be display:none at boot — fit once it becomes visible
        if (container.clientWidth > 0) {
            applyRegionView();
        } else {
            maplibreInstance.once('resize', applyRegionView);
        }

        maplibreActive = true;
        if (mapOperatingMode === 'OFFLINE') {
            container.classList.remove('hidden');
            if (mCanvas) mCanvas.classList.add('hidden');
        } else {
            container.classList.add('hidden');
            if (mCanvas) mCanvas.classList.remove('hidden');
        }
        addGeocacheMarkers();
        applyMapLibreTheme();
        renderRegionList();
        setMapStatus(`MAPLIBRE: ${file} ACTIVE (${isStreet ? 'street-level offline map' : 'offline vector basemap'})`, false);
        setTimeout(() => {
            if (maplibreActive) setMapStatus(null);
        }, 6000);

        maplibreInstance.on('mousemove', (e) => {
            if (e && e.lngLat) updateCoordsHud(e.lngLat.lng, e.lngLat.lat);
        });
    } catch (e) {
        if (currentGen !== maplibreMountGeneration) return;
        console.warn('MapLibre unavailable, vector canvas fallback active:', e && e.message ? e.message : e);
        setMapStatus(`MAPLIBRE: ${e && e.message ? e.message : 'boot failed'} — canvas fallback`, true);
        if (maplibreInstance) {
            try { maplibreInstance.remove(); } catch (err) {}
        }
        maplibreInstance = null;
        window.__maplibre = null;
        maplibreActive = false;
        activeRegion = null;
        const cont = document.getElementById('maplibre-container');
        if (cont) cont.classList.add('hidden');
        if (mCanvas) mCanvas.classList.remove('hidden');
        renderRegionList();
        renderMap();
    }
}

export function toggleGraticule() {
    showGraticule = !showGraticule;
    if (maplibreActive && maplibreInstance) {
        try {
            maplibreInstance.setLayoutProperty('graticule', 'visibility', showGraticule ? 'visible' : 'none');
        } catch (e) {}
    }
    renderMap();
    return showGraticule;
}

export function focusMapOnCoordinates(lat, lon, zoomLevel = 2.4) {
    if (mapOperatingMode === 'OFFLINE' && maplibreActive && maplibreInstance) {
        try {
            maplibreInstance.easeTo({ center: [lon, lat], zoom: Math.max(4.0, zoomLevel * 2.2), duration: 800 });
        } catch (e) {}
        return;
    }
    if (!mCanvas) return;
    const redZone = document.getElementById('zone-red');
    const w = redZone ? redZone.clientWidth : (mCanvas._logicalWidth || mCanvas.width);
    const h = redZone ? redZone.clientHeight : (mCanvas._logicalHeight || mCanvas.height);
    const scaleX = 2.4;
    const scaleY = 2.4;
    mapZoom = zoomLevel;
    mapPanX = (w / 2) - (lon * scaleX * mapZoom);
    mapPanY = (h / 2) - (-lat * scaleY * mapZoom);
    renderMap();
}

export function recenterMap() {
    if (mapOperatingMode === 'OFFLINE' && maplibreActive && maplibreInstance) {
        if (activeRegion && activeRegion.schema === 'street' && activeRegion.bounds) {
            maplibreInstance.fitBounds(activeRegion.bounds, { padding: 36, duration: 600 });
        } else {
            maplibreInstance.easeTo({ center: [10, 25], zoom: 1.5, duration: 600 });
        }
        return;
    }
    if (!mCanvas) return;
    const redZone = document.getElementById('zone-red');
    const w = redZone ? redZone.clientWidth : mCanvas.width;
    const h = redZone ? redZone.clientHeight : mCanvas.height;
    mapPanX = w / 2;
    mapPanY = h / 2;
    mapZoom = 1.0;
    renderMap();
}

export function zoomMapIn() {
    if (mapOperatingMode === 'OFFLINE' && maplibreActive && maplibreInstance) {
        try { maplibreInstance.zoomIn({ duration: 220 }); } catch (e) {}
        return;
    }
    if (!mCanvas) return;
    mapZoom = Math.max(0.4, Math.min(5.0, mapZoom * 1.3));
    renderMap();
}

export function zoomMapOut() {
    if (mapOperatingMode === 'OFFLINE' && maplibreActive && maplibreInstance) {
        try { maplibreInstance.zoomOut({ duration: 220 }); } catch (e) {}
        return;
    }
    if (!mCanvas) return;
    mapZoom = Math.max(0.4, Math.min(5.0, mapZoom / 1.3));
    renderMap();
}

export function resizeMap() {
    if (maplibreActive && maplibreInstance) {
        try { maplibreInstance.resize(); } catch (e) {}
    }
    if (!mCanvas) return;
    const redZone = document.getElementById('zone-red');
    if (redZone) {
        const dpr = window.devicePixelRatio || 1;
        const width = redZone.clientWidth;
        const height = redZone.clientHeight;
        if (width === 0 || height === 0) return;

        const prevW = mCanvas._logicalWidth || 0;
        const prevH = mCanvas._logicalHeight || 0;

        mCanvas.width = width * dpr;
        mCanvas.height = height * dpr;
        mCanvas.style.width = `${width}px`;
        mCanvas.style.height = `${height}px`;
        mCanvas._logicalWidth = width;
        mCanvas._logicalHeight = height;
        mCanvas._dpr = dpr;

        if (mapPanX === 0 && mapPanY === 0) {
            mapPanX = width / 2;
            mapPanY = height / 2;
        } else if (prevW > 0 && prevH > 0 && (width !== prevW || height !== prevH)) {
            mapPanX += (width - prevW) / 2;
            mapPanY += (height - prevH) / 2;
        }
        renderMap();
    }
}

export function renderMap() {
    if (mapOperatingMode === 'HEXAGON') {
        renderHexDataMap();
        return;
    }

    if (maplibreActive) {
        applyMapLibreTheme();
        return;
    }
    if (!mCanvas || !mCtx) return;

    const rootStyle = getComputedStyle(document.documentElement);
    const bg = rootStyle.getPropertyValue('--bg-canvas').trim() || '#0b0d11';
    const strokeColor = rootStyle.getPropertyValue('--contrast-ink').trim() || '#ffffff';
    const textMain = rootStyle.getPropertyValue('--text-main').trim() || '#ffffff';
    const textMuted = rootStyle.getPropertyValue('--text-muted').trim() || '#71717a';
    const isDark = document.documentElement.getAttribute('data-theme') !== 'technical-paper' && document.documentElement.getAttribute('data-theme') !== 'light';

    mCtx.fillStyle = bg;
    mCtx.fillRect(0, 0, mCanvas.width, mCanvas.height);

    mCtx.save();
    const dpr = mCanvas._dpr || window.devicePixelRatio || 1;
    mCtx.scale(dpr, dpr);
    mCtx.translate(mapPanX, mapPanY);
    mCtx.scale(mapZoom, mapZoom);

    // Map Projection Scale (Equirectangular: 1 deg lon = 2.4px, 1 deg lat = 2.4px)
    const scaleX = 2.4;
    const scaleY = 2.4;

    // 1. Graticule Lines (Parallels & Meridians)
    if (showGraticule) {
        mCtx.strokeStyle = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)';
        mCtx.lineWidth = 1;

        // Longitude Meridians (Every 30°)
        for (let lon = -180; lon <= 180; lon += 30) {
            const x = lon * scaleX;
            mCtx.beginPath();
            mCtx.moveTo(x, -90 * scaleY);
            mCtx.lineTo(x, 90 * scaleY);
            mCtx.stroke();

            // Meridian labels
            if (lon % 60 === 0 && Math.abs(lon) < 180) {
                mCtx.font = '7.5px "JetBrains Mono", monospace';
                mCtx.fillStyle = textMuted;
                mCtx.textAlign = 'center';
                mCtx.fillText(`${Math.abs(lon)}°${lon > 0 ? 'E' : (lon < 0 ? 'W' : '')}`, x, 90 * scaleY + 12);
            }
        }

        // Latitude Parallels (Every 15°)
        for (let lat = -75; lat <= 75; lat += 15) {
            const y = -lat * scaleY;
            mCtx.beginPath();
            mCtx.moveTo(-180 * scaleX, y);
            mCtx.lineTo(180 * scaleX, y);
            mCtx.stroke();

            // Parallel labels
            if (lat !== 0 && lat % 30 === 0) {
                mCtx.font = '7.5px "JetBrains Mono", monospace';
                mCtx.fillStyle = textMuted;
                mCtx.textAlign = 'left';
                mCtx.fillText(`${Math.abs(lat)}°${lat > 0 ? 'N' : 'S'}`, 180 * scaleX + 6, y + 3);
            }
        }

        // Equator & Prime Meridian Highlight Lines
        mCtx.strokeStyle = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.22)';
        mCtx.lineWidth = 1.2;

        // Equator (0° Lat)
        mCtx.beginPath();
        mCtx.moveTo(-180 * scaleX, 0);
        mCtx.lineTo(180 * scaleX, 0);
        mCtx.stroke();

        // Prime Meridian (0° Lon)
        mCtx.beginPath();
        mCtx.moveTo(0, -90 * scaleY);
        mCtx.lineTo(0, 90 * scaleY);
        mCtx.stroke();

        // Tropics (23.5° N/S) & Polar Circles (66.5° N/S)
        mCtx.strokeStyle = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
        mCtx.setLineDash([4, 4]);
        [-66.5, -23.5, 23.5, 66.5].forEach(lat => {
            const y = -lat * scaleY;
            mCtx.beginPath();
            mCtx.moveTo(-180 * scaleX, y);
            mCtx.lineTo(180 * scaleX, y);
            mCtx.stroke();
        });
        mCtx.setLineDash([]);
    }

    // 2. World Outer Boundary Frame
    mCtx.strokeStyle = isDark ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.25)';
    mCtx.lineWidth = 1;
    mCtx.strokeRect(-180 * scaleX, -90 * scaleY, 360 * scaleX, 180 * scaleY);

    // 3. Render High-Fidelity Vector Continents
    mCtx.strokeStyle = strokeColor;
    mCtx.lineWidth = 1.4;
    mCtx.fillStyle = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';

    WORLD_CONTINENTS.forEach(polygon => {
        if (!polygon || polygon.length === 0) return;
        mCtx.beginPath();
        polygon.forEach(([lon, lat], i) => {
            const px = lon * scaleX;
            const py = -lat * scaleY;
            if (i === 0) mCtx.moveTo(px, py);
            else mCtx.lineTo(px, py);
        });
        mCtx.closePath();
        mCtx.fill();
        mCtx.stroke();
    });

    // 4. Ocean Label Markers
    mCtx.font = 'bold 8px "JetBrains Mono", monospace';
    mCtx.fillStyle = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.25)';
    mCtx.textAlign = 'center';
    mCtx.fillText("PACIFIC OCEAN", -120 * scaleX, -10 * scaleY);
    mCtx.fillText("PACIFIC OCEAN", 150 * scaleX, 5 * scaleY);
    mCtx.fillText("ATLANTIC OCEAN", -30 * scaleX, 15 * scaleY);
    mCtx.fillText("INDIAN OCEAN", 75 * scaleX, -15 * scaleY);
    mCtx.fillText("ARCTIC OCEAN", 0, -80 * scaleY);

    // 5. Render Geocache Site Pins
    GEOCACHES.forEach(geo => {
        const px = geo.lon * scaleX;
        const py = -geo.lat * scaleY;

        // Outer Target Ring
        mCtx.beginPath();
        mCtx.arc(px, py, 9, 0, Math.PI * 2);
        mCtx.strokeStyle = strokeColor;
        mCtx.lineWidth = 1;
        mCtx.stroke();

        // Inner Solid Core
        mCtx.beginPath();
        mCtx.arc(px, py, 3.5, 0, Math.PI * 2);
        mCtx.fillStyle = strokeColor;
        mCtx.fill();

        // Crosshair ticks
        mCtx.beginPath();
        mCtx.moveTo(px - 13, py); mCtx.lineTo(px - 9, py);
        mCtx.moveTo(px + 9, py); mCtx.lineTo(px + 13, py);
        mCtx.moveTo(px, py - 13); mCtx.lineTo(px, py - 9);
        mCtx.moveTo(px, py + 9); mCtx.lineTo(px, py + 13);
        mCtx.strokeStyle = strokeColor;
        mCtx.lineWidth = 0.8;
        mCtx.stroke();

        // Label
        mCtx.font = 'bold 8.5px "JetBrains Mono", monospace';
        mCtx.fillStyle = textMain;
        mCtx.textAlign = 'left';
        mCtx.fillText(geo.name, px + 15, py + 3);

        // Lat/Lon Subtext
        mCtx.font = '7px "JetBrains Mono", monospace';
        mCtx.fillStyle = textMuted;
        mCtx.fillText(`${Math.abs(geo.lat).toFixed(1)}°${geo.lat >= 0 ? 'N' : 'S'}, ${Math.abs(geo.lon).toFixed(1)}°${geo.lon >= 0 ? 'E' : 'W'}`, px + 15, py + 12);
    });

    mCtx.restore();
}

function drawHexagon(ctx, x, y, r, fill, stroke, extrusionHeight = 0) {
    if (extrusionHeight > 0.5) {
        // Volumetric 3D Hexagon Extrusion
        const h = extrusionHeight;
        
        // 1. Draw 3D side facets for bottom extrusion depth
        const basePts = [];
        const topPts = [];
        for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i;
            const cos = Math.cos(angle);
            const sin = Math.sin(angle);
            topPts.push({ x: x + r * cos, y: y - h + (r * 0.85) * sin });
            basePts.push({ x: x + r * cos, y: y + (r * 0.85) * sin });
        }

        // Draw side shadows (sides facing downward)
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        for (let i = 0; i < 3; i++) {
            const p1 = topPts[i];
            const p2 = topPts[(i + 1) % 6];
            const b2 = basePts[(i + 1) % 6];
            const b1 = basePts[i];
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.lineTo(b2.x, b2.y);
            ctx.lineTo(b1.x, b1.y);
            ctx.closePath();
            ctx.fill();
        }

        // 2. Draw Elevated Hexagon Top Cap
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            if (i === 0) ctx.moveTo(topPts[i].x, topPts[i].y);
            else ctx.lineTo(topPts[i].x, topPts[i].y);
        }
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        if (stroke) {
            ctx.lineWidth = 0.7;
            ctx.strokeStyle = stroke;
            ctx.stroke();
        }
    } else {
        // Standard Flat Hexagon
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i;
            const hx = x + r * Math.cos(angle);
            const hy = y + r * Math.sin(angle);
            if (i === 0) ctx.moveTo(hx, hy);
            else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        if (stroke) {
            ctx.lineWidth = 0.55;
            ctx.strokeStyle = stroke;
            ctx.stroke();
        }
    }
}

function renderHexDataMap() {
    if (!mCanvas || !mCtx) return;

    const colors = mapThemeColors();
    const bg = colors.bg;
    const hexBase = colors.hexBase;
    const hexStroke = colors.hexStroke;
    const accentCyan = colors.accentSecondary;
    const theme = document.documentElement.getAttribute('data-theme') || 'midnight-gold';
    const isLight = theme === 'technical-paper' || theme === 'light';

    mCtx.fillStyle = bg;
    mCtx.fillRect(0, 0, mCanvas.width, mCanvas.height);

    mCtx.save();
    const dpr = mCanvas._dpr || window.devicePixelRatio || 1;
    mCtx.scale(dpr, dpr);
    mCtx.translate(mapPanX, mapPanY);
    mCtx.scale(mapZoom, mapZoom);

    const scaleX = 2.4;
    const scaleY = 2.4;

    // 1. Subtle Oceanic Radar Grid Dots (Background Matrix)
    mCtx.fillStyle = isLight ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.04)';
    const dLon = 8.4;
    const dLat = 7.2;
    for (let lat = 72; lat >= -54; lat -= dLat) {
        for (let lon = -170; lon <= 170; lon += dLon) {
            mCtx.beginPath();
            mCtx.arc(lon * scaleX, -lat * scaleY, 0.8, 0, Math.PI * 2);
            mCtx.fill();
        }
    }

    const currDataset = MAP_DATASETS[activeMapDatasetKey] || MAP_DATASETS["TOTAL"];
    const preset = currDataset?.colorPreset || 'adaptive';

    // 2. Ultra-Fast High-Density Hexagons (Read precomputed intensity, zero expensive shadowBlur)
    for (let i = 0; i < hexWorldGrid.length; i++) {
        const hex = hexWorldGrid[i];
        const cellIntensity = hex.intensity || 0.2;
        const isHovered = hoveredHex && Math.abs(hoveredHex.x - hex.x) < 1 && Math.abs(hoveredHex.y - hex.y) < 1;
        
        let isSelected = false;
        if (selectedCountry) {
            isSelected = (hex.country === selectedCountry.id);
        } else if (selectedMapRegion) {
            isSelected = (hex.region === selectedMapRegion.id);
        }

        let fillColor = hexBase;
        let strokeColor = hexStroke;

        const catKey = getHexCategoryKey(hex);
        let metaColor = hexBase;
        if (activeHexLayer === 'empires') metaColor = EMPIRE_META[catKey]?.color || hexBase;
        else if (activeHexLayer === 'religions') metaColor = RELIGION_META[catKey]?.color || hexBase;
        else if (activeHexLayer === 'plagues') metaColor = PLAGUE_META[catKey]?.color || hexBase;
        else if (activeHexLayer === 'survival') metaColor = SURVIVAL_META[catKey]?.color || hexBase;
        else if (activeHexLayer === 'scripture') metaColor = catKey === 'COVERED' ? '#f59e0b' : (isLight ? '#cbd5e1' : '#1e293b');
        fillColor = metaColor;
        strokeColor = isLight ? 'rgba(15,23,42,0.18)' : 'rgba(255,255,255,0.16)';
        mCtx.globalAlpha = (activeHexFilter && catKey !== activeHexFilter) ? 0.16 : 0.92;

        if (isSelected) {
            mCtx.globalAlpha = 1.0;
            if (theme === 'obsidian-mono' || theme === 'dark') {
                fillColor = '#ffffff';
                strokeColor = '#94a3b8';
            } else if (theme === 'synth-magenta') {
                fillColor = '#00f0ff';
                strokeColor = '#ff007f';
            } else if (isLight || theme === 'technical-paper') {
                fillColor = '#0369a1';
                strokeColor = '#0f172a';
            } else {
                fillColor = '#38bdf8';
                strokeColor = '#ffffff';
            }
        } else if (isHovered) {
            mCtx.globalAlpha = 1.0;
            strokeColor = '#ffffff';
        }

        drawHexagon(mCtx, hex.x, hex.y, hex.radius, fillColor, strokeColor, 0);
    }
    mCtx.globalAlpha = 1.0;

    // 2b. Ancient Trade & Maritime Star-Navigation Routes
    if (showTradeRoutes && Array.isArray(TRADE_ROUTES)) {
        mCtx.save();
        mCtx.setLineDash([4 / Math.sqrt(mapZoom), 3 / Math.sqrt(mapZoom)]);
        mCtx.lineWidth = 1.35 / Math.sqrt(mapZoom);
        for (const route of TRADE_ROUTES) {
            if (!route.pts || route.pts.length < 2) continue;
            mCtx.strokeStyle = route.color || '#f59e0b';
            mCtx.globalAlpha = 0.72;
            mCtx.beginPath();
            route.pts.forEach(([lon, lat], idx) => {
                const px = lon * scaleX;
                const py = -lat * scaleY;
                if (idx === 0) mCtx.moveTo(px, py);
                else mCtx.lineTo(px, py);
            });
            mCtx.stroke();
            const mid = route.pts[Math.floor(route.pts.length / 2)];
            mCtx.globalAlpha = 0.85;
            mCtx.fillStyle = route.color || '#f59e0b';
            mCtx.font = `bold ${Math.max(6, 7.5 / Math.sqrt(mapZoom))}px monospace`;
            mCtx.fillText(route.name, mid[0] * scaleX + 4, -mid[1] * scaleY - 4);
        }
        mCtx.restore();
    }

    // 3. Country Beacons & Regional Nodes
    for (const c of Object.values(COUNTRY_DATA)) {
        const cx = c.lon * scaleX;
        const cy = -c.lat * scaleY;
        const isSel = selectedCountry && selectedCountry.id === c.id;
        const isHov = hoveredCountry && hoveredCountry.id === c.id;

        mCtx.beginPath();
        mCtx.arc(cx, cy, isSel ? 7 : (isHov ? 5 : 3.2), 0, Math.PI * 2);
        if (isSel) {
            mCtx.fillStyle = '#38bdf8';
            mCtx.fill();
            mCtx.lineWidth = 1.8;
            mCtx.strokeStyle = '#ffffff';
            mCtx.stroke();
        } else if (isHov) {
            mCtx.fillStyle = accentCyan;
            mCtx.fill();
            mCtx.lineWidth = 1.4;
            mCtx.strokeStyle = '#ffffff';
            mCtx.stroke();
        } else {
            mCtx.fillStyle = isLight ? '#0284c7' : '#ffffff';
            mCtx.fill();
            mCtx.lineWidth = 0.7;
            mCtx.strokeStyle = isLight ? '#0369a1' : 'rgba(255, 255, 255, 0.5)';
            mCtx.stroke();
        }

        mCtx.font = isSel ? 'bold 8.5px "JetBrains Mono", monospace' : 'bold 7px "JetBrains Mono", monospace';
        mCtx.fillStyle = isSel ? '#38bdf8' : (isHov ? accentCyan : (isLight ? '#334155' : 'rgba(255, 255, 255, 0.75)'));
        mCtx.textAlign = 'center';
        mCtx.fillText(c.id, cx, cy - (isSel ? 9 : 6));
    }

    mCtx.restore();
    updateMapFloatingBadges();
}

function updateMapFloatingBadges() {
    const container = document.getElementById('map-floating-badges');
    if (!container) return;
    if (mapOperatingMode !== 'HEXAGON') {
        container.innerHTML = '';
        container.classList.add('hidden');
        return;
    }

    const currDataset = MAP_DATASETS[activeMapDatasetKey] || MAP_DATASETS["TOTAL"];
    if (!currDataset) {
        container.innerHTML = '';
        return;
    }

    container.classList.remove('hidden');
    container.innerHTML = '';

    const containerRect = container.getBoundingClientRect();
    const maxLeft = Math.max(16, (containerRect.width || window.innerWidth) - 320);
    const maxTop = Math.max(60, (containerRect.height || window.innerHeight) - 340);

    const scaleX = 2.4;
    const scaleY = 2.4;

    // 1. Single on-demand detail card if a Country is selected
    if (selectedCountry) {
        const c = selectedCountry;
        const override = currDataset.countryOverrides && currDataset.countryOverrides[c.id];
        const displayCount = (override && override.count) || c.count;
        const displayPct = (override && override.pct) || c.pct;
        const displayCenters = (override && override.centers) || c.centers;
        const displayChapters = (override && override.chapters) || c.chapters;

        const screenX = mapPanX + c.lon * scaleX * mapZoom;
        const screenY = mapPanY - c.lat * scaleY * mapZoom;

        const card = document.createElement('div');
        card.className = "absolute pointer-events-auto rounded-2xl p-4 shadow-2xl transition-all duration-200 text-xs font-mono select-none flex flex-col gap-2 backdrop-blur-xl animate-fade-in";
        card.style.left = `${Math.max(16, Math.min(maxLeft, screenX + 16))}px`;
        card.style.top = `${Math.max(60, Math.min(maxTop, screenY - 60))}px`;
        card.style.width = '300px';
        card.style.backgroundColor = 'var(--panel-bg)';
        card.style.border = '1.5px solid var(--accent-primary)';
        card.style.boxShadow = '0 12px 36px rgba(0, 0, 0, 0.45), 0 0 20px rgba(245, 158, 11, 0.2)';

        card.innerHTML = `
            <div class="flex items-center justify-between border-b pb-2" style="border-color: var(--border-subtle);">
                <div class="flex items-center space-x-2">
                    <span class="text-base leading-none">${escapeHtml(c.flag || '📍')}</span>
                    <div class="flex flex-col">
                        <span class="font-bold text-sm tracking-wide" style="color: var(--text-main);">${escapeHtml(c.name)}</span>
                        <span class="text-[9px] uppercase tracking-widest" style="color: var(--accent-secondary);">${escapeHtml(c.region)} REGION • ${escapeHtml(c.id)}</span>
                    </div>
                </div>
                <button id="btn-close-detail-card" class="w-6 h-6 rounded-full flex items-center justify-center opacity-70 hover:opacity-100 hover:bg-white/10 transition-colors" style="color: var(--text-muted);" title="Close detail card">✕</button>
            </div>
            
            <div class="flex items-baseline justify-between py-1 px-2.5 rounded-lg" style="background-color: var(--panel-bg-subtle);">
                <div class="flex flex-col">
                    <span class="text-[9px] uppercase tracking-wider" style="color: var(--text-muted);">${escapeHtml(currDataset.metricLabel)}</span>
                    <span class="font-extrabold text-base tracking-tight" style="color: var(--accent-primary);">${escapeHtml(displayCount)}</span>
                </div>
                <span class="text-[11px] font-bold px-1.5 py-0.5 rounded" style="background-color: var(--panel-border); color: var(--accent-secondary);">${escapeHtml(displayPct)}</span>
            </div>

            ${displayCenters ? `
            <div class="text-[10px] leading-relaxed">
                <span class="font-bold uppercase tracking-wider" style="color: var(--text-secondary);">Centers: </span>
                <span style="color: var(--text-muted);">${escapeHtml(displayCenters)}</span>
            </div>
            ` : ''}

            ${displayChapters && displayChapters.length > 0 ? `
            <div class="text-[10.5px] leading-relaxed line-clamp-3 p-2 rounded border" style="background-color: var(--panel-bg-subtle); border-color: var(--border-subtle); color: var(--text-secondary);">
                ${escapeHtml(displayChapters[0])}
            </div>
            ` : ''}

            <button id="btn-inspect-country-librarian" class="w-full mt-1 py-1.5 rounded-lg border text-[10px] font-bold tracking-wider uppercase transition-all flex items-center justify-center gap-1.5 hover:scale-[1.02] active:scale-[0.98]" style="background-color: var(--panel-bg-subtle); border-color: var(--accent-primary); color: var(--accent-primary);">
                <span>📖</span> <span>LOAD TO READING DECK</span>
            </button>
        `;

        const closeBtn = card.querySelector('#btn-close-detail-card');
        if (closeBtn) {
            closeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                selectedCountry = null;
                selectedMapRegion = null;
                renderMap();
            });
        }

        const inspectBtn = card.querySelector('#btn-inspect-country-librarian');
        if (inspectBtn) {
            inspectBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                selectCountry(c.id);
            });
        }

        container.appendChild(card);
        return;
    }

    // 2. Single on-demand detail card if a Region is selected
    if (selectedMapRegion) {
        const reg = selectedMapRegion;
        const regData = currDataset.regions[reg.id] || reg;
        
        const card = document.createElement('div');
        card.className = "absolute pointer-events-auto rounded-2xl p-4 shadow-2xl transition-all duration-200 text-xs font-mono select-none flex flex-col gap-2 backdrop-blur-xl animate-fade-in";
        card.style.right = '24px';
        card.style.top = '72px';
        card.style.width = '290px';
        card.style.backgroundColor = 'var(--panel-bg)';
        card.style.border = '1.5px solid var(--accent-primary)';
        card.style.boxShadow = '0 12px 36px rgba(0, 0, 0, 0.45), 0 0 20px rgba(245, 158, 11, 0.2)';

        card.innerHTML = `
            <div class="flex items-center justify-between border-b pb-2" style="border-color: var(--border-subtle);">
                <div class="flex items-center space-x-2">
                    <span class="font-bold text-sm tracking-wide" style="color: var(--text-main);">${escapeHtml(regData.name || reg.name)}</span>
                    <span class="text-[9px] uppercase tracking-widest px-1.5 py-0.5 rounded" style="background-color: var(--panel-bg-subtle); color: var(--accent-secondary);">${escapeHtml(reg.id)}</span>
                </div>
                <button id="btn-close-region-card" class="w-6 h-6 rounded-full flex items-center justify-center opacity-70 hover:opacity-100 hover:bg-white/10 transition-colors" style="color: var(--text-muted);" title="Close detail card">✕</button>
            </div>
            
            <div class="flex items-baseline justify-between py-1 px-2.5 rounded-lg" style="background-color: var(--panel-bg-subtle);">
                <div class="flex flex-col">
                    <span class="text-[9px] uppercase tracking-wider" style="color: var(--text-muted);">${escapeHtml(currDataset.metricLabel)}</span>
                    <span class="font-extrabold text-base tracking-tight" style="color: var(--accent-primary);">${escapeHtml(regData.count || '--')}</span>
                </div>
                <span class="text-[11px] font-bold px-1.5 py-0.5 rounded" style="background-color: var(--panel-border); color: var(--accent-secondary);">${escapeHtml(regData.pct || '--')}</span>
            </div>

            ${regData.chapters && regData.chapters.length > 0 ? `
            <div class="text-[10.5px] leading-relaxed line-clamp-4 p-2 rounded border" style="background-color: var(--panel-bg-subtle); border-color: var(--border-subtle); color: var(--text-secondary);">
                ${escapeHtml(regData.chapters[0])}
            </div>
            ` : ''}

            <button id="btn-inspect-region-librarian" class="w-full mt-1 py-1.5 rounded-lg border text-[10px] font-bold tracking-wider uppercase transition-all flex items-center justify-center gap-1.5 hover:scale-[1.02] active:scale-[0.98]" style="background-color: var(--panel-bg-subtle); border-color: var(--accent-primary); color: var(--accent-primary);">
                <span>📖</span> <span>LOAD REGION TO READING DECK</span>
            </button>
        `;

        const closeBtn = card.querySelector('#btn-close-region-card');
        if (closeBtn) {
            closeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                selectedMapRegion = null;
                renderMap();
            });
        }

        const inspectBtn = card.querySelector('#btn-inspect-region-librarian');
        if (inspectBtn) {
            inspectBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                selectDataMapRegion(reg.id);
            });
        }

        container.appendChild(card);
    }
}

export function selectCountry(code) {
    const country = COUNTRY_DATA[code];
    if (!country) return;
    selectedCountry = country;
    selectedMapRegion = null;
    renderMap();

    if (onSelectGeocacheCallback) {
        const dataset = MAP_DATASETS[activeMapDatasetKey] || MAP_DATASETS["TOTAL"];
        const override = dataset.countryOverrides && dataset.countryOverrides[country.id];
        const displayCount = (override && override.count) || country.count;
        const displayPct = (override && override.pct) || country.pct;
        const displayCenters = (override && override.centers) || country.centers;
        const displayChapters = (override && override.chapters) || country.chapters;

        onSelectGeocacheCallback({
            id: `GEO-${country.id}`,
            name: `${country.flag || '📍'} ${country.name} — ${dataset.title}`,
            tags: ["NATION_DATA", country.region, country.id, activeMapDatasetKey],
            chapters: [
                `Metric: ${displayCount} (${displayPct} demographic presence) — ${dataset.metricLabel}`,
                ...(displayCenters ? [`Key Centers: ${displayCenters}`] : []),
                ...(displayChapters || [
                    `${country.name} represents a foundational repository of sovereign data and demographic distribution in the offline index.`
                ])
            ],
            connections: ["NEXUS-0"]
        });
    }
}

export function selectDataMapRegion(regionId) {
    const dataset = MAP_DATASETS[activeMapDatasetKey];
    if (!dataset) return;
    const regData = dataset.regions[regionId];
    if (!regData) return;

    selectedCountry = null;
    selectedMapRegion = { id: regionId, ...regData };
    renderMap();

    if (onSelectGeocacheCallback) {
        onSelectGeocacheCallback({
            id: `GEO-DATA-${regionId}`,
            name: `${regData.name} — ${dataset.title}`,
            tags: ["GEODEMOGRAPHIC", regionId, activeMapDatasetKey],
            chapters: [
                `Metric: ${regData.count} (${regData.pct} regional share) — ${dataset.metricLabel}`,
                ...(regData.chapters || [
                    `${regData.name} demonstrates a vital presence within the ${dataset.title} global matrix.`,
                    `Regional distributions are preserved locally in the offline knowledge archive.`
                ])
            ],
            connections: ["NEXUS-0"]
        });
    }
}

export function setMapMode(mode) {
    mapOperatingMode = mode;
    const isHex = mapOperatingMode === 'HEXAGON';
    const container = document.getElementById('maplibre-container');
    const badgeContainer = document.getElementById('map-floating-badges');
    const modeLabel = document.getElementById('map-active-mode-label');
    const datasetHud = document.getElementById('map-dataset-hud');
    const datasetLabel = document.getElementById('map-dataset-label');
    const datasetWrap = document.getElementById('deck-map-dataset-wrap');
    const modeBtn = document.getElementById('btn-map-mode');
    const legendText = document.getElementById('map-legend-text');
    const regionsEl = document.getElementById('map-regions');
    const dlPanel = document.getElementById('map-download-panel');
    const dlBtn = document.getElementById('tool-map-download');
    const gratBtn = document.getElementById('tool-map-graticule');

    if (modeBtn) {
        modeBtn.innerText = isHex ? 'HEXAGON' : 'OFFLINE';
    }
    const hudHexBtn = document.getElementById('btn-map-hud-hex');
    const hudOffBtn = document.getElementById('btn-map-hud-offline');
    if (hudHexBtn && hudOffBtn) {
        hudHexBtn.style.backgroundColor = isHex ? 'var(--contrast-ink)' : 'transparent';
        hudHexBtn.style.color = isHex ? 'var(--contrast-paper)' : 'var(--text-secondary)';
        hudOffBtn.style.backgroundColor = !isHex ? 'var(--contrast-ink)' : 'transparent';
        hudOffBtn.style.color = !isHex ? 'var(--contrast-paper)' : 'var(--text-secondary)';
    }
    document.getElementById('hex-layer-bar')?.classList.toggle('hidden', !isHex);
    document.getElementById('hex-layer-legend')?.classList.toggle('hidden', !isHex);
    document.getElementById('map-timeline-dock')?.classList.toggle('hidden', !isHex);
    document.getElementById('vector-map-bar')?.classList.toggle('hidden', isHex);
    if (isHex) renderHexLegend();
    if (datasetWrap) {
        datasetWrap.classList.toggle('hidden', !isHex);
    }
    if (dlBtn) {
        dlBtn.classList.toggle('hidden', isHex);
    }
    if (gratBtn) {
        gratBtn.classList.toggle('hidden', isHex);
    }
    if (regionsEl) {
        regionsEl.classList.toggle('hidden', isHex);
    }
    if (dlPanel && isHex) {
        dlPanel.classList.add('hidden');
    }
    if (modeLabel) {
        modeLabel.innerText = isHex ? 'HEXAGONAL DATA MATRIX' : 'OFFLINE VECTOR BASEMAP';
    }
    if (datasetHud) {
        datasetHud.classList.toggle('hidden', !isHex);
    }
    if (datasetLabel) {
        const currDataset = MAP_DATASETS[activeMapDatasetKey];
        if (currDataset) datasetLabel.innerText = currDataset.title;
    }
    if (legendText) {
        legendText.innerText = isHex 
            ? 'DRAG: PAN • SCROLL: ZOOM • CLICK COUNTRY PIN OR HEX CELL TO INSPECT'
            : 'DRAG: PAN • SCROLL OR +/−: ZOOM • CLICK GEOCACHE PIN TO READ';
    }

    if (isHex) {
        if (container) container.classList.add('hidden');
        if (mCanvas) mCanvas.classList.remove('hidden');
        if (badgeContainer) badgeContainer.classList.remove('hidden');
        renderMap();
    } else {
        if (badgeContainer) {
            badgeContainer.innerHTML = '';
            badgeContainer.classList.add('hidden');
        }
        if (maplibreActive && container) {
            container.classList.remove('hidden');
            if (mCanvas) mCanvas.classList.add('hidden');
            applyMapLibreTheme();
        } else {
            if (container) container.classList.add('hidden');
            if (mCanvas) mCanvas.classList.remove('hidden');
            renderMap();
        }
    }
}

export function cycleMapMode() {
    const next = mapOperatingMode === 'HEXAGON' ? 'OFFLINE' : 'HEXAGON';
    setMapMode(next);
    return next;
}

export function cycleMapDataset() {
    const keys = Object.keys(MAP_DATASETS);
    if (keys.length === 0) return;
    const currIdx = keys.indexOf(activeMapDatasetKey);
    const nextIdx = (currIdx + 1) % keys.length;
    activeMapDatasetKey = keys[nextIdx];
    
    const dataset = MAP_DATASETS[activeMapDatasetKey];
    const datasetLabel = document.getElementById('map-dataset-label');
    const datasetBtn = document.getElementById('btn-map-dataset');
    if (datasetLabel) datasetLabel.innerText = dataset.title;
    if (datasetBtn) datasetBtn.innerText = dataset.id;

    recomputeHexIntensities();
    renderMap();
    return activeMapDatasetKey;
}

function setupMapInteractions() {
    if (mapEventsBound || !mCanvas) return;
    mapEventsBound = true;

    const scaleX = 2.4;
    const scaleY = 2.4;
    let pointerDownPos = { x: 0, y: 0 };
    let mouseMovePending = false;
    let lastMouseMoveEv = null;

    mCanvas.addEventListener('mousedown', (e) => {
        if (e.button === 0) {
            pointerDownPos = { x: e.clientX, y: e.clientY };
            isDraggingMap = true;
            mapDragStartX = e.clientX - mapPanX;
            mapDragStartY = e.clientY - mapPanY;
        }
    });

    mCanvas.addEventListener('click', (e) => {
        const dragDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
        if (dragDist > 6) return;

        const rect = mCanvas.getBoundingClientRect();
        const mx = (e.clientX - rect.left - mapPanX) / mapZoom;
        const my = (e.clientY - rect.top - mapPanY) / mapZoom;

        if (mapOperatingMode === 'HEXAGON') {
            // Check country beacon click first (radius 16px)
            let hitCountry = null;
            for (const c of Object.values(COUNTRY_DATA)) {
                const cx = c.lon * scaleX;
                const cy = -c.lat * scaleY;
                if (Math.hypot(mx - cx, my - cy) <= 16) {
                    hitCountry = c;
                    break;
                }
            }

            if (hitCountry) {
                selectCountry(hitCountry.id);
                return;
            }

            // Check hex cell click
            let clickedHex = null;
            for (let i = 0; i < hexWorldGrid.length; i++) {
                const hex = hexWorldGrid[i];
                if (Math.hypot(mx - hex.x, my - hex.y) <= hex.radius * 1.3) {
                    clickedHex = hex;
                    break;
                }
            }

            if (clickedHex) {
                const info = describeHexLayer(clickedHex);
                if (onSelectGeocacheCallback) {
                    const countryName = clickedHex.name || info.iso || clickedHex.region;
                    onSelectGeocacheCallback({
                        id: `HEX-${info.iso || clickedHex.region}-${currentHistoricalEra}`,
                        name: `${countryName} (${info.iso}) — ${currentHistoricalEra}`,
                        tags: ['GEO_HISTORY', activeHexLayer.toUpperCase(), currentHistoricalEra, clickedHex.region],
                        chapters: [
                            `Territory: ${countryName} (${info.iso}) at ${clickedHex.lat.toFixed(1)}° Lat, ${clickedHex.lon.toFixed(1)}° Lon [Region: ${clickedHex.region}].`,
                            `Political / Colonial Control (${currentHistoricalEra}): ${info.emp}. Dominant Religious / Philosophical Tradition (${currentHistoricalEra}): ${info.rel}.`,
                            `Historical Plague / Epidemic Profile (${currentHistoricalEra}): ${info.plague}.`,
                            `Survival Biome & Hazard Profile: ${info.surv}. Scripture Vault Coverage: ${info.scr ? `${info.scr.label} (ISO 639-3: ${info.scr.code})` : 'Not yet indexed for this territory'}.`
                        ],
                        connections: ['NEXUS-0']
                    });
                } else if (clickedHex.region) {
                    selectDataMapRegion(clickedHex.region);
                }
            } else {
                selectedCountry = null;
                selectedMapRegion = null;
                renderMap();
            }
        } else {
            let hitGeo = null;
            for (let g of GEOCACHES) {
                const gx = g.lon * scaleX;
                const gy = -g.lat * scaleY;
                if (Math.hypot(mx - gx, my - gy) <= 16) {
                    hitGeo = g;
                    break;
                }
            }

            if (hitGeo && onSelectGeocacheCallback) {
                onSelectGeocacheCallback({
                    id: hitGeo.id,
                    name: hitGeo.name,
                    tags: ["GEOCACHE", "OFFLINE_VAULT"],
                    chapters: [
                        hitGeo.desc,
                        `Chapter 2: Ground site coordinates confirmed at ${hitGeo.lat.toFixed(2)}° Lat, ${hitGeo.lon.toFixed(2)}° Lon. Vector cartography verified with zero network dependencies.`,
                        `Chapter 3: Regional communications status: Offline local storage mirror intact.`
                    ],
                    connections: ["NEXUS-0"]
                });
            }
        }
    });

    window.addEventListener('mousemove', (e) => {
        if (mapOperatingMode === 'OFFLINE' && maplibreActive) return;
        lastMouseMoveEv = e;
        if (!mouseMovePending) {
            mouseMovePending = true;
            requestAnimationFrame(() => {
                mouseMovePending = false;
                if (!lastMouseMoveEv) return;
                const ev = lastMouseMoveEv;

                if (isDraggingMap) {
                    mapPanX = ev.clientX - mapDragStartX;
                    mapPanY = ev.clientY - mapDragStartY;
                    renderMap();
                    return;
                }
                
                if (!mCanvas || mCanvas.offsetParent === null) return;
                const rect = mCanvas.getBoundingClientRect();
                if (ev.clientX < rect.left || ev.clientX > rect.right || ev.clientY < rect.top || ev.clientY > rect.bottom) {
                    if (hoveredHex || hoveredCountry) {
                        hoveredHex = null;
                        hoveredCountry = null;
                        if (mapOperatingMode === 'HEXAGON') renderMap();
                    }
                    return;
                }
                const mx = (ev.clientX - rect.left - mapPanX) / mapZoom;
                const my = (ev.clientY - rect.top - mapPanY) / mapZoom;

                if (mapOperatingMode === 'HEXAGON') {
                    let foundHex = null;
                    for (let i = 0; i < hexWorldGrid.length; i++) {
                        const hex = hexWorldGrid[i];
                        if (Math.abs(mx - hex.x) <= hex.radius * 1.2 && Math.abs(my - hex.y) <= hex.radius * 1.2) {
                            foundHex = hex;
                            break;
                        }
                    }

                    let foundCountry = null;
                    for (const c of Object.values(COUNTRY_DATA)) {
                        const cx = c.lon * scaleX;
                        const cy = -c.lat * scaleY;
                        if (Math.abs(mx - cx) <= 8 && Math.abs(my - cy) <= 8) {
                            foundCountry = c;
                            break;
                        }
                    }

                    if (foundHex !== hoveredHex || foundCountry !== hoveredCountry) {
                        hoveredHex = foundHex;
                        hoveredCountry = foundCountry;
                        const coordsEl = document.getElementById('map-cursor-coords');
                        if (coordsEl) {
                            if (foundHex) {
                                const info = describeHexLayer(foundHex);
                                coordsEl.innerText = `${foundHex.name || info.iso} (${info.iso}) · ${info.activeText}`;
                            } else {
                                const lon = mx / scaleX;
                                const lat = -my / scaleY;
                                if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
                                    coordsEl.innerText = `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(2)}° ${lon >= 0 ? 'E' : 'W'}`;
                                }
                            }
                        }
                        renderMap();
                    }
                } else {
                    const lon = (mx / scaleX).toFixed(2);
                    const lat = (-my / scaleY).toFixed(2);
                    const coordsEl = document.getElementById('map-cursor-coords');
                    if (coordsEl) {
                        const latNum = parseFloat(lat);
                        const lonNum = parseFloat(lon);
                        if (Math.abs(latNum) <= 90 && Math.abs(lonNum) <= 180) {
                            coordsEl.innerText = `${Math.abs(latNum).toFixed(2)}° ${latNum >= 0 ? 'N' : 'S'}, ${Math.abs(lonNum).toFixed(2)}° ${lonNum >= 0 ? 'E' : 'W'}`;
                        }
                    }
                }
            });
        }
    });

    window.addEventListener('mouseup', () => {
        isDraggingMap = false;
    });

    mCanvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.15 : 0.85;
        mapZoom = Math.max(0.4, Math.min(4.5, mapZoom * factor));
        renderMap();
    }, { passive: false });
}

/* ========================================================================= */
/* 5. LIBRARIAN AI CHAT MODULE                                               */
/* ========================================================================= */
let currentLlmModel = null;
let installedLlmModels = [];
let librarianHistoryByWorker = {};
let pinnedDocByWorker = {};
let crewSharedFacts = [];
let checklistMode = false;
let activeOfficeWorkerId = 'coordinator';
let activeAskController = null;

function getWorkerHistory(workerId) {
    if (!librarianHistoryByWorker[workerId]) librarianHistoryByWorker[workerId] = [];
    return librarianHistoryByWorker[workerId];
}

// Auto-compacting: keeps recent 4 messages and condenses older turns so SLMs stay fast
function compactWorkerHistory(history) {
    if (history.length <= 6) return;
    const older = history.slice(0, history.length - 4);
    const recent = history.slice(history.length - 4);
    const summaryBits = older
        .filter(m => m.role === 'assistant')
        .map(m => m.content.replace(/\s+/g, ' ').slice(0, 110))
        .slice(-2);
    const summaryMsg = {
        role: 'assistant',
        content: `[Prior context summary: ${summaryBits.join(' | ')}]`
    };
    history.length = 0;
    history.push(summaryMsg, ...recent);
}

window.pinDocumentToWorker = (docId, docTitle) => {
    pinnedDocByWorker[activeOfficeWorkerId] = { id: docId, title: docTitle || docId };
    syncWorkerInspectorUI(librarianOffice.getSelectedWorker());
};

function setQueryStreamingUI(isStreaming) {
    const sendBtn = document.getElementById('btn-librarian-send');
    if (!sendBtn) return;
    if (isStreaming) {
        sendBtn.innerText = 'STOP';
        sendBtn.style.backgroundColor = '#dc2626';
        sendBtn.style.color = '#ffffff';
        sendBtn.title = 'Stop / Cancel active query';
    } else {
        sendBtn.innerText = 'QUERY';
        sendBtn.style.backgroundColor = 'var(--contrast-ink)';
        sendBtn.style.color = 'var(--contrast-paper)';
        sendBtn.title = 'Send query';
    }
}

function resolveMentionWorker(rawText) {
    const match = rawText.trim().match(/^@([a-zA-Z0-9_-]+)\s+([\s\S]+)$/);
    if (!match) return { workerId: null, question: rawText.trim() };
    const tag = match[1].toLowerCase();
    const rest = match[2].trim();
    const found = OFFICE_WORKERS.find(w =>
        w.id === tag ||
        w.shortName.toLowerCase().replace(/\s+/g, '') === tag ||
        (tag === 'chief' && w.id === 'coordinator') ||
        (tag === 'medic' && w.id === 'medic')
    );
    if (!found) return { workerId: null, question: rawText.trim() };
    return { workerId: found.id, question: rest };
}

function getLocalizedWorker(worker) {
    const lang = getActiveLang();
    const loc = I18N[lang]?.workers?.[worker.id];
    return loc ? { ...worker, ...loc } : worker;
}

function syncWorkerInspectorUI(worker) {
    if (!worker) return;
    activeOfficeWorkerId = worker.id;
    const lang = getActiveLang();
    const t = I18N[lang];
    const lw = getLocalizedWorker(worker);

    const nameEl = document.getElementById('inspector-name');
    const roleEl = document.getElementById('inspector-role');
    const specEl = document.getElementById('inspector-specialty');
    const actEl = document.getElementById('inspector-activity');
    const dotEl = document.getElementById('inspector-dot');
    const tagEl = document.getElementById('librarian-active-worker-tag');
    const inputEl = document.getElementById('librarian-input');
    const promptsEl = document.getElementById('inspector-prompts');

    if (nameEl) nameEl.innerText = lw.name;
    if (roleEl) roleEl.innerText = lw.role;
    if (specEl) specEl.innerText = lw.specialty;
    if (actEl) actEl.innerText = worker.lastAction || 'Ready at desk';
    if (dotEl) dotEl.style.backgroundColor = worker.shirt;
    if (tagEl) {
        tagEl.innerText = `@${lw.shortName}`;
        tagEl.style.color = worker.shirt;
    }
    if (inputEl) inputEl.placeholder = t.askPlaceholder(lw.name);

    const pinnedEl = document.getElementById('inspector-pinned-doc');
    if (pinnedEl) {
        const pinned = pinnedDocByWorker[worker.id];
        if (pinned) {
            pinnedEl.classList.remove('hidden');
            pinnedEl.classList.add('flex');
            pinnedEl.innerHTML = `<span class="truncate">📌 ${escapeHtml(pinned.title)}</span><button type="button" class="unpin-doc-btn font-bold px-1 hover:opacity-75">✕</button>`;
            pinnedEl.querySelector('.unpin-doc-btn')?.addEventListener('click', () => {
                delete pinnedDocByWorker[worker.id];
                syncWorkerInspectorUI(worker);
            });
        } else {
            pinnedEl.classList.add('hidden');
            pinnedEl.classList.remove('flex');
        }
    }

    // Update roster pill highlights
    document.querySelectorAll('.office-roster-pill').forEach(btn => {
        const isMatch = btn.getAttribute('data-worker') === worker.id;
        btn.style.borderColor = isMatch ? worker.shirt : 'var(--border-subtle)';
        btn.style.backgroundColor = isMatch ? 'var(--panel-bg)' : 'var(--panel-bg-subtle)';
        btn.style.color = isMatch ? 'var(--text-main)' : 'var(--text-muted)';
    });

    if (promptsEl && Array.isArray(lw.prompts)) {
        promptsEl.innerHTML = '';
        lw.prompts.forEach(pText => {
            const btn = document.createElement('button');
            btn.className = 'text-left px-2 py-1 rounded border text-[9px] truncate hover:opacity-80 transition-opacity';
            btn.style.backgroundColor = 'var(--panel-bg-subtle)';
            btn.style.borderColor = 'var(--border-subtle)';
            btn.style.color = 'var(--text-main)';
            btn.innerText = pText;
            btn.title = pText;
            btn.addEventListener('click', () => {
                submitLibrarianQuery(pText);
            });
            promptsEl.appendChild(btn);
        });
    }
}

function applyLanguageUI() {
    const lang = getActiveLang();
    const t = I18N[lang];

    const langBtn = document.getElementById('btn-lang-toggle');
    if (langBtn) langBtn.innerText = lang === 'ja' ? '日本語 / EN' : 'EN / 日本語';

    // Translate all system-wide [data-i18n] elements (header, nav bar, tool decks)
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (t.ui && t.ui[key]) el.innerText = t.ui[key];
    });

    if (t.kids) {
        const lPill = document.querySelector('[data-kids-step="learn"]');
        const cPill = document.querySelector('[data-kids-step="recall"]');
        const qPill = document.querySelector('[data-kids-step="quiz"]');
        if (lPill) lPill.textContent = t.kids.stepLearn;
        if (cPill) cPill.textContent = t.kids.stepCards;
        if (qPill) qPill.textContent = t.kids.stepQuiz;
        const nextBtnSpan = document.querySelector('#kids-next-btn span:first-child');
        if (nextBtnSpan) nextBtnSpan.textContent = t.kids.nextBtn;
        const kInput = document.getElementById('kids-prompt-input');
        if (kInput) kInput.placeholder = t.kids.askPlaceholder;
    }
    if (t.mapTools) {
        const setTip = (id, txt) => { const el = document.getElementById(id); if (el && txt) el.title = txt; };
        setTip('tool-map-zoom-in', t.mapTools.zoomIn);
        setTip('tool-map-zoom-out', t.mapTools.zoomOut);
        setTip('tool-map-graticule', t.mapTools.graticule);
        setTip('tool-map-recenter', t.mapTools.recenter);
        setTip('tool-map-download', t.mapTools.download);
    }
    populateTtsVoiceSelect();

    const titleEl = document.querySelector('#view-librarian h3');
    if (titleEl) titleEl.innerText = t.officeTitle;
    const subEl = document.getElementById('office-pipeline-status');
    if (subEl) subEl.innerText = t.officeSubtitle;

    const studioBtn = document.getElementById('btn-open-studio');
    if (studioBtn) studioBtn.innerText = t.studioBtn;
    const soundBtn = document.getElementById('btn-office-sound');
    if (soundBtn) soundBtn.innerText = officeAudio.enabled ? t.soundOn : t.soundOff;
    const toggleBtn = document.getElementById('btn-toggle-office');
    const stageEl = document.getElementById('librarian-office-stage');
    if (toggleBtn && stageEl) {
        toggleBtn.innerText = stageEl.classList.contains('hidden') ? t.showOffice : t.hideOffice;
    }
    const sendBtn = document.getElementById('btn-librarian-send');
    if (sendBtn && !activeAskController) sendBtn.innerText = t.queryBtn;

    // Update room tabs & roster pills
    document.querySelectorAll('.office-room-tab').forEach(btn => {
        const rid = btn.getAttribute('data-room');
        if (t.rooms[rid]) btn.innerText = t.rooms[rid].toUpperCase();
    });
    document.querySelectorAll('.office-roster-pill').forEach(btn => {
        const wid = btn.getAttribute('data-worker');
        const w = OFFICE_WORKERS.find(x => x.id === wid);
        if (w) {
            const lw = getLocalizedWorker(w);
            const txtSpan = btn.querySelector('span:last-child');
            if (txtSpan) txtSpan.innerText = lw.shortName;
        }
    });

    syncWorkerInspectorUI(librarianOffice.getSelectedWorker());
    renderOfficeMiniMap();
    if (typeof window.refreshReaderI18n === 'function') window.refreshReaderI18n();
}

function renderMarkdownSafe(raw) {
    let text = escapeHtml(raw || '');
    const codeBlocks = [];
    text = text.replace(/```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g, (_, lang, code) => {
        const idx = codeBlocks.length;
        const cleanCode = code.trim();
        codeBlocks.push(
            `<div class="my-2 rounded-lg border overflow-hidden" style="border-color:var(--panel-border);background-color:var(--panel-bg);">` +
            `<div class="flex items-center justify-between px-2.5 py-1 border-b text-[9px]" style="border-color:var(--border-subtle);color:var(--text-muted);">` +
            `<span>${lang || 'PASSAGE'}</span>` +
            `<button type="button" class="copy-code-btn px-1.5 py-0.5 rounded border hover:opacity-80" style="border-color:var(--border-subtle);color:var(--text-main);">COPY</button>` +
            `</div><pre class="p-2.5 overflow-x-auto text-[11px] leading-relaxed"><code>${cleanCode}</code></pre></div>`
        );
        return `@@CODEBLOCK_${idx}@@`;
    });

    const lines = text.split('\n').map(line => {
        if (/^###\s+(.+)/.test(line)) {
            return `<div class="font-bold text-xs mt-2 mb-1" style="color:var(--accent-primary);">${line.replace(/^###\s+/, '')}</div>`;
        }
        if (/^##\s+(.+)/.test(line)) {
            return `<div class="font-bold text-sm mt-2 mb-1" style="color:var(--text-main);">${line.replace(/^##\s+/, '')}</div>`;
        }
        if (/^#\s+(.+)/.test(line)) {
            return `<div class="font-bold text-sm uppercase mt-2 mb-1" style="color:var(--text-main);">${line.replace(/^#\s+/, '')}</div>`;
        }
        if (/^\s*[-*]\s+(.+)/.test(line)) {
            return `<div class="pl-3 flex gap-1.5"><span style="color:var(--accent-primary);">•</span><span>${line.replace(/^\s*[-*]\s+/, '')}</span></div>`;
        }
        if (/^\s*(\d+)\.\s+(.+)/.test(line)) {
            const m = line.match(/^\s*(\d+)\.\s+(.+)/);
            return `<div class="pl-3 flex gap-1.5"><span class="font-bold" style="color:var(--accent-primary);">${m[1]}.</span><span>${m[2]}</span></div>`;
        }
        return line;
    });

    let html = lines.join('<br>');
    html = html.replace(/\*\*([^*\n]+)\*\*/g, '<strong style="color:var(--text-main);">$1</strong>');
    html = html.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
    html = html.replace(/`([^`\n]+)`/g, '<code class="px-1 py-0.5 rounded border text-[10px]" style="background-color:var(--panel-bg);border-color:var(--border-subtle);">$1</code>');
    html = html.replace(/\[(\d+)\]/g, '<span class="px-1 rounded text-[9px] font-bold" style="background-color:var(--panel-bg);color:var(--accent-primary);">[$1]</span>');
    html = html.replace(/@@CODEBLOCK_(\d+)@@/g, (_, i) => codeBlocks[Number(i)] || '');
    return html;
}

function openCompareSourcesModal(citations) {
    const modal = document.getElementById('compare-sources-modal');
    const grid = document.getElementById('compare-sources-grid');
    if (!modal || !grid || !Array.isArray(citations) || citations.length === 0) return;

    const top = citations.slice(0, 3);
    // Compute shared significant words (>= 4 chars) across >= 2 sources for Paraclea-style term highlighting
    const termCounts = new Map();
    top.forEach(c => {
        const plain = String(c.snippet || '').replace(/<[^>]+>/g, ' ').toLowerCase();
        const words = new Set(plain.match(/[a-z]{4,}/g) || []);
        words.forEach(w => termCounts.set(w, (termCounts.get(w) || 0) + 1));
    });
    const sharedTerms = new Set([...termCounts.entries()].filter(([, cnt]) => cnt >= 2).map(([w]) => w));

    grid.innerHTML = '';
    top.forEach((c, idx) => {
        const col = document.createElement('div');
        col.className = 'rounded-xl border p-3 flex flex-col gap-2 min-w-0';
        col.style.backgroundColor = 'var(--panel-bg-subtle)';
        col.style.borderColor = 'var(--panel-border)';

        const rawSnippet = String(c.snippet || '').replace(/<\/?b>/g, '');
        const highlighted = escapeHtml(rawSnippet).replace(/\b([a-zA-Z]{4,})\b/g, (m) =>
            sharedTerms.has(m.toLowerCase())
                ? `<mark class="px-0.5 rounded" style="background-color:rgba(245,158,11,0.28);color:var(--text-main);">${m}</mark>`
                : m
        );

        col.innerHTML = `
            <div class="flex items-center justify-between gap-2 pb-1.5 border-b" style="border-color:var(--border-subtle);">
                <span class="font-bold truncate" style="color:var(--accent-primary);">[${idx + 1}] ${escapeHtml(c.title || c.doc_title || 'Source')}</span>
                <span class="text-[9px] px-1.5 py-0.5 rounded border shrink-0" style="border-color:var(--border-subtle);color:var(--text-muted);">${escapeHtml(c.license || 'vault')}</span>
            </div>
            <div class="text-[9px] truncate" style="color:var(--text-muted);">${escapeHtml(c.title_path || '')}</div>
            <div class="text-[11px] leading-relaxed flex-1 overflow-y-auto" style="color:var(--text-main);">${highlighted}</div>
            <button class="compare-open-btn mt-1 py-1 rounded border text-[9px] font-bold uppercase hover:opacity-80" style="background-color:var(--panel-bg);border-color:var(--accent-primary);color:var(--accent-primary);">OPEN IN DEEP READER</button>
        `;
        col.querySelector('.compare-open-btn')?.addEventListener('click', () => {
            modal.classList.add('hidden');
            modal.classList.remove('flex');
            if (window.inspectCitationPassage) window.inspectCitationPassage(c);
        });
        grid.appendChild(col);
    });

    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function renderOfficeMiniMap() {
    const el = document.getElementById('office-minimap');
    if (!el) return;
    const activeId = librarianOffice.activeRoomId;
    el.innerHTML = `<div class="grid grid-cols-3 gap-1 w-36"></div>`;
    const grid = el.firstElementChild;
    OFFICE_ROOMS.forEach(r => {
        const workersHere = librarianOffice.workers.filter(w => w.room === r.id);
        const btn = document.createElement('button');
        btn.className = 'p-1 rounded border text-left transition-all hover:opacity-90 flex flex-col gap-0.5';
        btn.style.borderColor = r.id === activeId ? 'var(--accent-primary)' : 'var(--border-subtle)';
        btn.style.backgroundColor = r.id === activeId ? 'var(--panel-bg-subtle)' : 'transparent';
        btn.title = `${r.name} (${workersHere.length} active)`;
        const dots = workersHere.map(w => `<span class="w-1.5 h-1.5 rounded-full inline-block" style="background-color:${w.shirt}"></span>`).join('');
        btn.innerHTML = `<span class="truncate font-bold" style="color:var(--text-main);">${escapeHtml(r.name.split(' ')[0])}</span><div class="flex gap-0.5 min-h-[6px]">${dots}</div>`;
        btn.addEventListener('click', () => librarianOffice.setRoom(r.id));
        grid.appendChild(btn);
    });
}

export function initLibrarian() {
    const input = document.getElementById('librarian-input');
    const sendBtn = document.getElementById('btn-librarian-send');
    const chatLog = document.getElementById('librarian-chat-log');
    const modelBtn = document.getElementById('btn-ollama-model');
    const statusDot = document.getElementById('ollama-status-dot');
    const officeCanvas = document.getElementById('librarian-office-canvas');
    const rosterEl = document.getElementById('office-worker-roster');
    const roomTabsEl = document.getElementById('office-room-tabs');
    const toggleOfficeBtn = document.getElementById('btn-toggle-office');
    const officeStage = document.getElementById('librarian-office-stage');

    const syncRoomTabs = (activeId) => {
        if (!roomTabsEl) return;
        roomTabsEl.querySelectorAll('.office-room-tab').forEach(btn => {
            const match = btn.getAttribute('data-room') === activeId;
            btn.style.borderColor = match ? 'var(--accent-primary)' : 'var(--border-subtle)';
            btn.style.backgroundColor = match ? 'var(--panel-bg)' : 'var(--panel-bg-subtle)';
            btn.style.color = match ? 'var(--text-main)' : 'var(--text-muted)';
        });
    };

    if (officeCanvas) {
        librarianOffice.mount(officeCanvas, {
            onSelectWorker: (worker) => syncWorkerInspectorUI(worker),
            onRoomChange: (roomId) => {
                syncRoomTabs(roomId);
                renderOfficeMiniMap();
            }
        });
    }

    renderOfficeMiniMap();
    setInterval(() => {
        const view = document.getElementById('view-librarian');
        if (view && !view.classList.contains('hidden')) renderOfficeMiniMap();
    }, 500);

    const closeCompareBtn = document.getElementById('btn-close-compare');
    const compareModal = document.getElementById('compare-sources-modal');
    if (closeCompareBtn && compareModal) {
        closeCompareBtn.addEventListener('click', () => {
            compareModal.classList.add('hidden');
            compareModal.classList.remove('flex');
        });
    }

    if (roomTabsEl) {
        roomTabsEl.innerHTML = '';
        OFFICE_ROOMS.forEach(r => {
            const btn = document.createElement('button');
            btn.className = 'office-room-tab px-2 py-0.5 rounded border font-bold backdrop-blur-sm transition-all hover:opacity-90';
            btn.setAttribute('data-room', r.id);
            btn.innerText = r.name.toUpperCase();
            btn.addEventListener('click', () => {
                librarianOffice.setRoom(r.id);
            });
            roomTabsEl.appendChild(btn);
        });
        syncRoomTabs(librarianOffice.activeRoomId);
    }

    const studio = new PixelStudioModal(OFFICE_WORKERS, OFFICE_ROOMS, () => {
        librarianOffice.reloadCustomAssets();
    });
    studio.bind();

    if (rosterEl) {
        rosterEl.innerHTML = '';
        OFFICE_WORKERS.forEach(w => {
            const pill = document.createElement('button');
            pill.className = 'office-roster-pill px-2 py-0.5 rounded-md border flex items-center gap-1.5 transition-all hover:opacity-90';
            pill.setAttribute('data-worker', w.id);
            pill.innerHTML = `<span class="w-1.5 h-1.5 rounded-full inline-block" style="background-color:${w.shirt}"></span><span>${escapeHtml(w.shortName)}</span>`;
            pill.title = `${w.name} — ${w.role}`;
            pill.addEventListener('click', () => {
                librarianOffice.selectWorker(w.id);
            });
            rosterEl.appendChild(pill);
        });
    }
    syncWorkerInspectorUI(librarianOffice.getSelectedWorker());

    const langToggleBtn = document.getElementById('btn-lang-toggle');
    if (langToggleBtn) {
        langToggleBtn.addEventListener('click', () => {
            const next = getActiveLang() === 'ja' ? 'en' : 'ja';
            setActiveLang(next);
            applyLanguageUI();
        });
    }
    applyLanguageUI();

    if (toggleOfficeBtn && officeStage) {
        toggleOfficeBtn.addEventListener('click', () => {
            const hidden = officeStage.classList.toggle('hidden');
            toggleOfficeBtn.innerText = hidden ? 'SHOW OFFICE' : 'HIDE OFFICE';
            if (!hidden) librarianOffice.resize();
        });
    }

    const soundBtn = document.getElementById('btn-office-sound');
    if (soundBtn) {
        soundBtn.addEventListener('click', () => {
            const on = officeAudio.toggle();
            soundBtn.innerText = on ? 'SOUND: ON' : 'SOUND: OFF';
            soundBtn.style.borderColor = on ? 'var(--accent-primary)' : 'var(--border-subtle)';
            soundBtn.style.color = on ? 'var(--accent-primary)' : 'var(--text-secondary)';
        });
    }

    // SBC / ECO Low-Power Mode Toggle (15 FPS Office, preserves 3D Galaxy)
    const ecoBtn = document.getElementById('btn-eco-mode');
    if (ecoBtn) {
        const syncEco = (on) => {
            librarianOffice.setEcoMode(on);
            setGalaxyEcoMode(on);
            ecoBtn.innerText = on ? 'ECO: ON' : 'ECO: OFF';
            ecoBtn.style.borderColor = on ? '#22c55e' : 'var(--border-subtle)';
            ecoBtn.style.color = on ? '#22c55e' : 'var(--text-muted)';
        };
        syncEco(localStorage.getItem('mazzaroth_eco_mode') === '1');
        ecoBtn.addEventListener('click', () => {
            const next = localStorage.getItem('mazzaroth_eco_mode') !== '1';
            localStorage.setItem('mazzaroth_eco_mode', next ? '1' : '0');
            syncEco(next);
        });
    }

    // Remote LAN Ollama Host Toggle (for SBC offloading)
    const hostBtn = document.getElementById('btn-llm-host');
    if (hostBtn) {
        const syncHostBtn = () => {
            const h = getCustomLlmEndpoint();
            if (h) {
                hostBtn.innerText = h.replace(/^https?:\/\//, '').split(':')[0].slice(0, 9);
                hostBtn.style.borderColor = 'var(--accent-primary)';
                hostBtn.style.color = 'var(--accent-primary)';
                hostBtn.title = `Remote Ollama: ${h} (click to change/reset)`;
            } else {
                hostBtn.innerText = '127.0.0.1';
                hostBtn.style.borderColor = 'var(--border-subtle)';
                hostBtn.style.color = 'var(--text-secondary)';
                hostBtn.title = 'Set Remote LAN Ollama Host (e.g. http://192.168.1.50:11434)';
            }
        };
        syncHostBtn();
        hostBtn.addEventListener('click', async () => {
            const cur = getCustomLlmEndpoint() || '';
            const val = await showMazzarothDialog({
                title: 'OLLAMA HOST ENDPOINT',
                message: 'Enter Ollama Endpoint URL (leave empty for local 127.0.0.1:11434):',
                mode: 'prompt',
                defaultValue: cur,
                confirmLabel: 'APPLY'
            });
            if (val === null) return;
            const trimmed = val.trim();
            if (!trimmed) {
                localStorage.removeItem('mazzaroth_llm_endpoint');
            } else if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
                localStorage.setItem('mazzaroth_llm_endpoint', trimmed);
            }
            syncHostBtn();
            warmModel(currentLlmModel);
        });
    }

    // Curated Packs Inspector (SBC Pack Manager)
    const packsBtn = document.getElementById('btn-packs-info');
    if (packsBtn && chatLog) {
        packsBtn.addEventListener('click', async () => {
            try {
                const packs = await getPacks();
                const lines = packs.map(p => `- **${p.id}** (\`${p.path}\`): ${p.files} files · ${(p.bytes / 1024).toFixed(1)} KB`).join('\n');
                const card = document.createElement('div');
                card.className = 'p-3 rounded-xl border font-mono text-xs';
                card.style.backgroundColor = 'var(--panel-bg-subtle)';
                card.style.borderColor = 'var(--panel-border)';
                card.innerHTML = `<div class="font-bold mb-1" style="color:var(--accent-primary);">CURATED KNOWLEDGE PACKS (${packs.length})</div>` +
                    renderMarkdownSafe(lines || 'No packs found in content/.');
                chatLog.appendChild(card);
                chatLog.scrollTop = chatLog.scrollHeight;
            } catch (e) {
                console.warn('packs fetch error', e);
            }
        });
    }

    // Placeable Props Tray
    const propsTray = document.getElementById('office-props-tray');
    if (propsTray) {
        propsTray.innerHTML = '';
        PLACEABLE_PROPS.forEach(pr => {
            const btn = document.createElement('button');
            btn.className = 'px-1.5 py-0.5 rounded border hover:opacity-90 transition-opacity';
            btn.style.backgroundColor = 'var(--panel-bg)';
            btn.style.borderColor = 'var(--border-subtle)';
            btn.style.color = 'var(--text-secondary)';
            btn.innerText = `+ ${pr.label}`;
            btn.title = `Add ${pr.label} to active room (drag to position)`;
            btn.addEventListener('click', () => librarianOffice.addProp(pr.id));
            propsTray.appendChild(btn);
        });
        const clr = document.createElement('button');
        clr.className = 'px-1.5 py-0.5 rounded border hover:opacity-90 transition-opacity';
        clr.style.backgroundColor = 'var(--panel-bg)';
        clr.style.borderColor = 'var(--border-subtle)';
        clr.style.color = 'var(--text-muted)';
        clr.innerText = 'CLEAR';
        clr.title = 'Clear placed props in current room';
        clr.addEventListener('click', () => librarianOffice.clearRoomProps());
        propsTray.appendChild(clr);
    }

    // Draggable Split Handle between Office Stage & Chat Log
    const resizeHandle = document.getElementById('office-resize-handle');
    if (resizeHandle && officeStage) {
        const savedH = localStorage.getItem('mazzaroth_office_height');
        if (savedH) officeStage.style.height = savedH;
        let draggingSplit = false;
        resizeHandle.addEventListener('pointerdown', (e) => {
            draggingSplit = true;
            e.preventDefault();
        });
        window.addEventListener('pointermove', (e) => {
            if (!draggingSplit) return;
            const parentRect = officeStage.parentElement.getBoundingClientRect();
            const stageTop = officeStage.getBoundingClientRect().top;
            const newH = Math.max(180, Math.min(parentRect.height * 0.78, e.clientY - stageTop));
            officeStage.style.height = `${Math.round(newH)}px`;
            librarianOffice.resize();
        });
        window.addEventListener('pointerup', () => {
            if (draggingSplit) {
                draggingSplit = false;
                localStorage.setItem('mazzaroth_office_height', officeStage.style.height);
            }
        });
    }

    const formatModelLabel = (name) => {
        if (!name) return 'ECLIP2B';
        const lower = name.toLowerCase();
        if (lower.includes('ecliptic-2b')) return 'ECLIP2B';
        if (lower.includes('ecliptic-1b')) return 'ECLIP1B';
        if (lower.includes('lfm3')) return 'LFM3';
        if (lower.includes('spark-x2.6-4b')) return 'SPARK4B';
        if (lower.includes('spark-x2.6-1.7b')) return 'SPARK1.7';
        const base = name.includes('/') ? name.split('/').pop() : name;
        return base.toUpperCase().slice(0, 8);
    };

    getStatus().then(status => {
        if (typeof status.total_docs === 'number' && typeof status.total_chunks === 'number') {
            librarianOffice.setDbStats(status.total_docs, status.total_chunks);
        }
        if (status.llm_online) {
            if (statusDot) statusDot.style.backgroundColor = '#22c55e';
            if (modelBtn && status.llm_model) {
                if (!currentLlmModel) currentLlmModel = status.llm_model;
                modelBtn.innerText = formatModelLabel(currentLlmModel);
                modelBtn.title = `Active Model: ${currentLlmModel} (click to cycle Ecliptic-2B / Ecliptic-1B / LFM3)`;
                warmModel(currentLlmModel);
            }
        } else {
            if (statusDot) statusDot.style.backgroundColor = '#eab308';
        }
    }).catch(() => {});

    getModels().then(models => {
        if (models && models.length > 0) {
            const rawNames = models.map(m => m.name || m.model).filter(n => !n.includes('embed'));
            const priority = (n) => {
                const l = n.toLowerCase();
                if (l.includes('ecliptic-2b')) return 0;
                if (l.includes('ecliptic-1b')) return 1;
                if (l.includes('lfm3')) return 2;
                if (l.includes('spark-x2.6-4b')) return 3;
                if (l.includes('spark-x2.6-1.7b')) return 4;
                return 5;
            };
            installedLlmModels = rawNames.sort((a, b) => priority(a) - priority(b));
            if (installedLlmModels.length > 0 && (!currentLlmModel || installedLlmModels[0].toLowerCase().includes('ecliptic-2b'))) {
                currentLlmModel = installedLlmModels[0];
            }
            if (modelBtn && currentLlmModel) {
                modelBtn.innerText = formatModelLabel(currentLlmModel);
                modelBtn.title = `Active Model: ${currentLlmModel} (click to cycle Ecliptic-2B / Ecliptic-1B / LFM3)`;
            }
        }
    }).catch(() => {});

    if (modelBtn) {
        modelBtn.addEventListener('click', () => {
            if (installedLlmModels.length > 0) {
                const idx = installedLlmModels.indexOf(currentLlmModel);
                const nextIdx = (idx + 1) % installedLlmModels.length;
                currentLlmModel = installedLlmModels[nextIdx];
                modelBtn.innerText = formatModelLabel(currentLlmModel);
                modelBtn.title = `Active Model: ${currentLlmModel} (click to cycle)`;
                warmModel(currentLlmModel);
            }
        });
    }

    document.querySelectorAll('.prompt-chip').forEach(chip => {
        chip.addEventListener('click', () => {
            const prompt = chip.innerText.replace(/^"|"$/g, '');
            if (input) input.value = prompt;
            submitLibrarianQuery(prompt);
        });
    });

    if (sendBtn && input) {
        sendBtn.addEventListener('click', () => {
            if (activeAskController) {
                activeAskController.abort(new Error('Cancelled by user'));
                return;
            }
            const q = input.value.trim();
            if (q) submitLibrarianQuery(q);
        });

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                if (activeAskController) return;
                const q = input.value.trim();
                if (q) submitLibrarianQuery(q);
            }
        });
    }

    const clearBtn = document.getElementById('btn-clear-chat');
    if (clearBtn && chatLog) {
        clearBtn.addEventListener('click', () => {
            librarianHistoryByWorker[activeOfficeWorkerId] = [];
            chatLog.innerHTML = `
                <div class="p-4 rounded-xl border flex gap-3" style="background-color: var(--panel-bg-subtle); border-color: var(--border-subtle);">
                    <div class="w-6 h-6 rounded-md border flex items-center justify-center font-bold text-[10px]"
                         style="border-color: var(--panel-border); background-color: var(--panel-bg); color: var(--text-main);">AI</div>
                    <div class="space-y-2 flex-1 leading-relaxed">
                        <p class="font-bold" style="color: var(--text-main);">Mazzaroth Librarian Online.</p>
                        <p style="color: var(--text-secondary);">Specialist buffer reset. Query the local knowledge vault with citations.</p>
                    </div>
                </div>
            `;
        });
    }

    document.getElementById('btn-librarian-print')?.addEventListener('click', () => window.print());
    document.querySelectorAll('#librarian-emergency-chips [data-triage-q]').forEach(btn => {
        btn.addEventListener('click', () => {
            const q = btn.dataset.triageQ;
            if (q) submitLibrarianQuery(q);
        });
    });

    const checklistBtn = document.getElementById('btn-checklist-mode');
    if (checklistBtn) {
        checklistBtn.addEventListener('click', () => {
            checklistMode = !checklistMode;
            checklistBtn.style.borderColor = checklistMode ? 'var(--accent-primary)' : 'var(--border-subtle)';
            checklistBtn.style.color = checklistMode ? 'var(--accent-primary)' : 'var(--text-muted)';
            checklistBtn.innerText = checklistMode ? 'CHECKLIST: ON' : 'CHECKLIST';
        });
    }
}

function buildChecklistSubqueries(q) {
    const parts = q.split(/\s*(?:,|、|;| and | そして )\s*/i).map(s => s.trim()).filter(Boolean);
    if (parts.length >= 2) return parts.slice(0, 3);
    return [
        `Key facts & overview: ${q}`,
        `Step-by-step protocols or exact details: ${q}`,
        `Warnings, edge cases & verified sources: ${q}`
    ];
}

export function submitLibrarianQuery(rawQuestion, skipChecklist = false) {
    const chatLog = document.getElementById('librarian-chat-log');
    const input = document.getElementById('librarian-input');
    if (!chatLog) return;

    const routed = resolveMentionWorker(rawQuestion);
    if (routed.workerId) {
        librarianOffice.selectWorker(routed.workerId);
    }
    const question = routed.question;
    if (!question) return;

    if (checklistMode && !skipChecklist) {
        if (input) input.value = '';
        const steps = buildChecklistSubqueries(question);
        const doneSteps = new Set();
        const card = document.createElement('div');
        card.className = 'p-3.5 rounded-xl border font-mono text-xs space-y-2';
        card.style.backgroundColor = 'var(--panel-bg-subtle)';
        card.style.borderColor = 'var(--accent-primary)';
        const renderHeader = () => {
            const hdr = card.querySelector('#chk-hdr-count');
            if (hdr) hdr.textContent = `${doneSteps.size}/${steps.length} DONE`;
        };
        card.innerHTML = `
            <div class="flex items-center justify-between gap-2 pb-1.5 border-b" style="border-color: var(--border-subtle);">
                <span class="font-bold text-[10px] uppercase" style="color:var(--accent-primary);">🩺 A2UI TRIAGE CHECKLIST (${steps.length} STEPS)</span>
                <span id="chk-hdr-count" class="text-[10px] px-2 py-0.5 rounded border" style="border-color: var(--accent-secondary); color: var(--accent-secondary);">0/${steps.length} DONE</span>
            </div>
            <div class="space-y-1.5">
                ${steps.map((s, i) => `
                    <button id="chk-step-${i}" data-chk-idx="${i}" class="w-full text-left p-2 rounded-lg border flex items-start gap-2 transition-all"
                            style="background-color: var(--panel-bg); border-color: var(--border-subtle); color: var(--text-secondary);">
                        <span class="chk-box font-bold shrink-0">[ ]</span>
                        <span class="flex-1 text-[11px] leading-snug">${escapeHtml(s)}</span>
                    </button>
                `).join('')}
            </div>`;
        card.querySelectorAll('[data-chk-idx]').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.dataset.chkIdx, 10);
                const box = btn.querySelector('.chk-box');
                if (doneSteps.has(idx)) {
                    doneSteps.delete(idx);
                    if (box) box.textContent = '[ ]';
                    btn.style.borderColor = 'var(--border-subtle)';
                    btn.style.color = 'var(--text-secondary)';
                } else {
                    doneSteps.add(idx);
                    if (box) box.textContent = '[✓]';
                    btn.style.borderColor = '#22c55e';
                    btn.style.color = '#22c55e';
                }
                renderHeader();
            });
        });
        chatLog.appendChild(card);
        chatLog.scrollTop = chatLog.scrollHeight;
        const runStep = (idx) => {
            if (idx >= steps.length) return;
            const row = card.querySelector(`#chk-step-${idx}`);
            if (row) row.style.color = 'var(--text-main)';
            submitLibrarianQuery(steps[idx], () => {
                if (row && !doneSteps.has(idx)) {
                    doneSteps.add(idx);
                    const box = row.querySelector('.chk-box');
                    if (box) box.textContent = '[✓]';
                    row.style.borderColor = '#22c55e';
                    row.style.color = '#22c55e';
                    renderHeader();
                }
                runStep(idx + 1);
            });
        };
        runStep(0);
        return;
    }

    if (input) input.value = '';
    if (activeAskController) {
        activeAskController.abort(new Error('Superseded'));
    }
    activeAskController = new AbortController();
    setQueryStreamingUI(true);

    const userMsg = document.createElement('div');
    userMsg.className = 'p-3 rounded-xl border flex gap-2.5 font-mono text-xs min-w-0 max-w-full';
    userMsg.style.backgroundColor = 'var(--panel-bg)';
    userMsg.style.borderColor = 'var(--panel-border)';
    userMsg.innerHTML = `
        <div class="w-6 h-6 rounded-md border flex items-center justify-center font-bold text-[10px] shrink-0" style="background-color: var(--contrast-ink); color: var(--contrast-paper);">YOU</div>
        <div class="flex-1 min-w-0 break-words whitespace-pre-wrap" style="color: var(--text-main); overflow-wrap: anywhere; word-break: break-word;">${escapeHtml(question)}</div>
    `;
    chatLog.appendChild(userMsg);

    const aiMsg = document.createElement('div');
    aiMsg.className = 'p-4 rounded-xl border flex gap-3 font-mono text-xs min-w-0 max-w-full';
    aiMsg.style.backgroundColor = 'var(--panel-bg-subtle)';
    aiMsg.style.borderColor = 'var(--border-subtle)';

    const tokenContainerId = `ai-tokens-${Date.now()}`;
    const citationContainerId = `ai-cits-${Date.now()}`;

    const activeWorker = librarianOffice.getSelectedWorker();
    const workerTag = activeWorker ? activeWorker.shortName.toUpperCase() : 'AI';
    const workerColor = activeWorker ? activeWorker.shirt : 'var(--text-main)';

    aiMsg.innerHTML = `
        <div class="px-1.5 h-6 rounded-md border flex items-center justify-center font-bold text-[9px] shrink-0" style="border-color: ${workerColor}; background-color: var(--panel-bg); color: ${workerColor};">${escapeHtml(workerTag)}</div>
        <div class="space-y-2 flex-1 min-w-0 leading-relaxed overflow-hidden">
            <div id="${tokenContainerId}" class="break-words whitespace-pre-wrap min-w-0" style="color: var(--text-main); overflow-wrap: anywhere; word-break: break-word; line-height: 1.6;"></div>
            <div id="${citationContainerId}" class="flex flex-wrap gap-1.5 pt-2 hidden"></div>
        </div>
    `;
    const inlineCalc = buildInlineCalculatorCard(question);
    if (inlineCalc) {
        aiMsg.querySelector('.space-y-2')?.appendChild(inlineCalc);
    }
    const qLow = question.toLowerCase();
    const cogDomain = /bleed|triage|airway|medical|wound|shock|hypotherm|burn|医療|止血/.test(qLow) ? 'medical'
        : /bible|genesis|john|psalm|scripture|verse|聖書|福音/.test(qLow) ? 'bible'
        : /water|shelter|survival|purif|fire|knot|pathfinder|生存|浄水/.test(qLow) ? 'survival'
        : /star|constellation|polaris|orion|sky|astro|星座|北極星/.test(qLow) ? 'literature'
        : 'cognitive';
    setBrainCognitiveState(cogDomain);
    chatLog.appendChild(aiMsg);
    chatLog.scrollTop = chatLog.scrollHeight;

    const tokenSpan = document.getElementById(tokenContainerId);
    const citSpan = document.getElementById(citationContainerId);
    const pipelineEl = document.getElementById('office-pipeline-status');
    if (pipelineEl) pipelineEl.textContent = `🧠 Brain Lobe: ${cogDomain.toUpperCase()}`;
    const actEl = document.getElementById('inspector-activity');

    let accumulatedResponse = '';
    const workerHistory = getWorkerHistory(activeOfficeWorkerId);
    compactWorkerHistory(workerHistory);
    const outgoingHistory = [...workerHistory];
    workerHistory.push({ role: 'user', content: question });
    const pinnedId = pinnedDocByWorker[activeOfficeWorkerId]?.id || null;
    const sharedFacts = [...crewSharedFacts];

    const queryStartAt = performance.now();
    let firstTokenAt = null;
    let tokenCount = 0;
    const telemetryEl = document.getElementById('inspector-telemetry');

    askStream(
        question,
        (token) => {
            if (firstTokenAt === null) firstTokenAt = performance.now();
            tokenCount++;
            accumulatedResponse += token;
            if (tokenSpan) {
                tokenSpan.innerHTML = renderMarkdownSafe(accumulatedResponse);
                chatLog.scrollTop = chatLog.scrollHeight;
            }
        },
        (citations) => {
            if (tokenSpan && firstTokenAt === null && citations && citations.length > 0) {
                tokenSpan.innerHTML = `<span class="animate-pulse text-[10px]" style="color:var(--accent-primary);">Reading ${citations.length} grounded passage(s) from vault...</span>`;
            }
            if (citSpan && citations && citations.length > 0) {
                citSpan.classList.remove('hidden');
                citSpan.innerHTML = `<span class="text-[9px] font-bold uppercase mr-1" style="color: var(--text-muted);">GROUNDED SOURCES:</span>`;
                citations.forEach((c, idx) => {
                    const title = typeof c === 'string' ? c : (c.doc_title || c.title || 'Citation');
                    const btn = document.createElement('button');
                    btn.className = "px-2 py-0.5 rounded border text-[9px] font-mono font-bold transition-all hover:scale-105 active:scale-95 flex items-center gap-1";
                    btn.style.backgroundColor = "var(--panel-bg)";
                    btn.style.borderColor = "var(--accent-primary)";
                    btn.style.color = "var(--text-main)";
                    btn.innerHTML = `<span style="color: var(--accent-primary);">[${idx + 1}]</span> <span>${escapeHtml(title)}</span>`;
                    btn.title = "Click to inspect grounded source passage in Deep Reader";
                    btn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        if (window.inspectCitationPassage) {
                            window.inspectCitationPassage(c);
                        }
                    });
                    citSpan.appendChild(btn);
                });
                if (citations.length >= 2) {
                    const cmpBtn = document.createElement('button');
                    cmpBtn.className = "px-2 py-0.5 rounded border text-[9px] font-mono font-bold uppercase transition-all hover:opacity-85";
                    cmpBtn.style.backgroundColor = "var(--contrast-ink)";
                    cmpBtn.style.borderColor = "var(--panel-border)";
                    cmpBtn.style.color = "var(--contrast-paper)";
                    cmpBtn.innerText = "COMPARE SOURCES";
                    cmpBtn.title = "Compare retrieved sources side-by-side";
                    cmpBtn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        openCompareSourcesModal(citations);
                    });
                    citSpan.appendChild(cmpBtn);
                }
            }
        },
        () => {
            activeAskController = null;
            setQueryStreamingUI(false);
            if (tokenSpan && accumulatedResponse) {
                tokenSpan.innerHTML = renderMarkdownSafe(accumulatedResponse);
                tokenSpan.querySelectorAll('.copy-code-btn').forEach(btn => {
                    btn.addEventListener('click', () => {
                        const code = btn.closest('div')?.nextElementSibling?.innerText || '';
                        navigator.clipboard?.writeText(code);
                        btn.innerText = 'COPIED';
                        setTimeout(() => { btn.innerText = 'COPY'; }, 1000);
                    });
                });
            }
            if (telemetryEl && firstTokenAt !== null && tokenCount > 0) {
                const now = performance.now();
                const evalSec = ((firstTokenAt - queryStartAt) / 1000).toFixed(1);
                const genSec = Math.max(0.05, (now - firstTokenAt) / 1000);
                const tps = (tokenCount / genSec).toFixed(1);
                telemetryEl.innerText = `${evalSec}s eval · ${tps} tok/s · ${tokenCount} tok`;
                telemetryEl.classList.remove('hidden');
            }
            if (accumulatedResponse.trim()) {
                const cleanReply = accumulatedResponse.trim();
                workerHistory.push({ role: 'assistant', content: cleanReply });
                const firstLine = cleanReply.replace(/\s+/g, ' ').slice(0, 120);
                crewSharedFacts.push(`[${workerTag}] ${firstLine}`);
                if (crewSharedFacts.length > 5) crewSharedFacts.shift();
                if (ttsAutoSpeak) {
                    speakOfflineText(cleanReply);
                }

                if (citSpan) {
                    citSpan.classList.remove('hidden');
                    const listenBtn = document.createElement('button');
                    listenBtn.className = "px-2 py-0.5 rounded border text-[9px] font-mono font-bold uppercase transition-all hover:opacity-85";
                    listenBtn.style.backgroundColor = "var(--panel-bg)";
                    listenBtn.style.borderColor = "var(--accent-secondary)";
                    listenBtn.style.color = "var(--accent-secondary)";
                    listenBtn.innerText = "🔊 LISTEN";
                    listenBtn.title = "Read this response aloud with offline TTS";
                    listenBtn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        speakOfflineText(cleanReply);
                    });
                    citSpan.appendChild(listenBtn);

                    const saveBtn = document.createElement('button');
                    saveBtn.className = "px-2 py-0.5 rounded border text-[9px] font-mono font-bold uppercase transition-all hover:opacity-85";
                    saveBtn.style.backgroundColor = "var(--panel-bg)";
                    saveBtn.style.borderColor = "var(--border-subtle)";
                    saveBtn.style.color = "var(--text-main)";
                    saveBtn.innerText = "SAVE NOTE";
                    saveBtn.title = "Save this finding to Vault Notes";
                    saveBtn.addEventListener('click', async () => {
                        try {
                            await saveVaultNote(`[${workerTag}] ${question.slice(0, 48)}`, cleanReply);
                            saveBtn.innerText = "SAVED ✓";
                            saveBtn.style.borderColor = "#22c55e";
                            saveBtn.style.color = "#22c55e";
                        } catch {
                            saveBtn.innerText = "ERR";
                        }
                    });
                    citSpan.appendChild(saveBtn);
                }
            }
            if (pipelineEl) pipelineEl.innerText = 'Click any worker to assign & query your local Ollama vault';
            if (typeof skipChecklist === 'function') skipChecklist();
        },
        (err) => {
            activeAskController = null;
            setQueryStreamingUI(false);
            const isAbort = err && (err.name === 'AbortError' || String(err.message).includes('Cancelled'));
            if (tokenSpan) {
                tokenSpan.innerText += isAbort ? '\n[Cancelled by user]' : `\n[Librarian Offline: ${err.message}]`;
            }
            librarianOffice.handleBackendEvent({
                stage: 'done',
                worker: activeOfficeWorkerId,
                detail: isAbort ? 'Cancelled' : 'Connection error'
            });
        },
        currentLlmModel,
        outgoingHistory,
        (verification) => {
            if (citSpan && verification) {
                citSpan.classList.remove('hidden');
                const badge = document.createElement('span');
                badge.className = "px-2 py-0.5 rounded border text-[9px] font-mono font-bold flex items-center gap-1";
                if (verification.is_exact) {
                    badge.style.backgroundColor = "rgba(40, 167, 69, 0.15)";
                    badge.style.borderColor = "#28a745";
                    badge.style.color = "#28a745";
                    badge.innerHTML = `✓ ${escapeHtml(verification.citation.raw_citation)} [VERBATIM]`;
                    badge.title = "QuoteGuard verified: Canonical exact match with 0% divergence";
                } else {
                    badge.style.backgroundColor = "rgba(255, 193, 7, 0.15)";
                    badge.style.borderColor = "#ffc107";
                    badge.style.color = "#ffc107";
                    badge.innerHTML = `⚠ ${escapeHtml(verification.citation.raw_citation)} [${Math.round(verification.divergence_ratio * 100)}% DIVERGENCE]`;
                    badge.title = "QuoteGuard alert: Passage diverges from canonical database record";
                }
                citSpan.appendChild(badge);
            }
        },
        activeOfficeWorkerId,
        (officeEv) => {
            librarianOffice.handleBackendEvent(officeEv);
            if (pipelineEl && officeEv.detail) {
                pipelineEl.innerText = `[${(officeEv.worker || activeOfficeWorkerId).toUpperCase()}] ${officeEv.detail}`;
            }
            if (actEl && officeEv.detail && (officeEv.worker || activeOfficeWorkerId) === activeOfficeWorkerId) {
                actEl.innerText = officeEv.detail;
            }
        },
        activeAskController.signal,
        pinnedId,
        sharedFacts
    );
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.innerText = text || '';
    return div.innerHTML;
}

// ---------------------------------------------------------------------------
// Custom Geodata Matrix Creator Modal & Persistence Engine
// ---------------------------------------------------------------------------

export function loadSavedCustomDatasets() {
    try {
        const saved = JSON.parse(localStorage.getItem('mazzaroth:customDatasets') || '{}');
        for (const [k, d] of Object.entries(saved)) {
            if (d && d.id) {
                MAP_DATASETS[d.id] = d;
                const hotspots = [];
                for (const c of Object.values(COUNTRY_DATA)) {
                    const regData = d.regions ? d.regions[c.region] : null;
                    const intensity = regData ? regData.intensity : 0.5;
                    if (intensity >= 0.5 || (d.countryOverrides && d.countryOverrides[c.id])) {
                        hotspots.push({
                            lon: c.lon,
                            lat: c.lat,
                            code: c.id,
                            weight: Math.min(1.0, intensity * 1.1)
                        });
                    }
                }
                MAP_HOTSPOTS[d.id] = hotspots;
            }
        }
    } catch (e) {
        console.warn('Error loading custom datasets from storage:', e);
    }
}

export function openDataMatrixModal() {
    const modal = document.getElementById('modal-data-creator');
    if (!modal) return;

    const idInput = document.getElementById('data-creator-id');
    const titleInput = document.getElementById('data-creator-title');
    const metricInput = document.getElementById('data-creator-metric');

    if (idInput && !idInput.value) {
        idInput.value = `CUSTOM_${Math.floor(Math.random() * 900 + 100)}`;
    }
    if (titleInput && !titleInput.value) {
        titleInput.value = "CUSTOM RESEARCH GEODATA MATRIX";
    }
    if (metricInput && !metricInput.value) {
        metricInput.value = "Documented Research Entries";
    }

    modal.classList.remove('hidden');
}

export function closeDataMatrixModal() {
    const modal = document.getElementById('modal-data-creator');
    if (modal) modal.classList.add('hidden');
}

export function saveCustomMapDataset(dataset) {
    if (!dataset || !dataset.id) return;

    MAP_DATASETS[dataset.id] = dataset;

    const hotspots = [];
    for (const c of Object.values(COUNTRY_DATA)) {
        const regData = dataset.regions ? dataset.regions[c.region] : null;
        const intensity = regData ? regData.intensity : 0.5;
        if (intensity >= 0.5 || (dataset.countryOverrides && dataset.countryOverrides[c.id])) {
            hotspots.push({
                lon: c.lon,
                lat: c.lat,
                code: c.id,
                weight: Math.min(1.0, intensity * 1.1)
            });
        }
    }
    MAP_HOTSPOTS[dataset.id] = hotspots;

    try {
        let saved = JSON.parse(localStorage.getItem('mazzaroth:customDatasets') || '{}');
        saved[dataset.id] = dataset;
        localStorage.setItem('mazzaroth:customDatasets', JSON.stringify(saved));
    } catch (e) {
        console.warn('Could not persist custom dataset:', e);
    }

    activeMapDatasetKey = dataset.id;
    const datasetLabel = document.getElementById('map-dataset-label');
    const datasetBtn = document.getElementById('btn-map-dataset');
    if (datasetLabel) datasetLabel.innerText = dataset.title;
    if (datasetBtn) datasetBtn.innerText = dataset.id;

    recomputeHexIntensities();
    renderMap();

    const t = document.getElementById('toast-text');
    const tm = document.getElementById('toast-message');
    if (t && tm) {
        t.innerText = `Dataset '${dataset.title}' projected to hex grid`;
        tm.classList.remove('opacity-0', 'translate-y-3');
        setTimeout(() => tm.classList.add('opacity-0', 'translate-y-3'), 2800);
    }
}

let dataMatrixModalBound = false;
export function setupDataMatrixModal() {
    if (dataMatrixModalBound) return;
    dataMatrixModalBound = true;

    const closeBtn = document.getElementById('btn-close-data-creator');
    const cancelBtn = document.getElementById('btn-cancel-data-creator');
    const saveBtn = document.getElementById('btn-save-data-creator');
    const addDatasetBtn = document.getElementById('btn-map-add-dataset');

    if (closeBtn) closeBtn.addEventListener('click', closeDataMatrixModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeDataMatrixModal);
    if (addDatasetBtn) addDatasetBtn.addEventListener('click', openDataMatrixModal);

    ['na', 'la', 'eu', 'af', 'me', 'ap'].forEach(reg => {
        const slider = document.getElementById(`slider-region-${reg}`);
        const label = document.getElementById(`label-slider-${reg}`);
        if (slider && label) {
            slider.addEventListener('input', () => {
                label.textContent = `${slider.value}%`;
            });
        }
    });

    if (saveBtn) {
        saveBtn.addEventListener('click', () => {
            const rawId = (document.getElementById('data-creator-id')?.value || '').trim();
            let id = rawId ? rawId.toUpperCase().replace(/[^A-Z0-9_]/g, '') : `CUSTOM_${Date.now() % 10000}`;
            const BUILTIN_IDS = ['TOTAL', 'CATHOLIC', 'PROTESTANT', 'ORTHODOX', 'MANUSCRIPTS'];
            if (BUILTIN_IDS.includes(id)) {
                id = `CUSTOM_${id}`;
            }
            const title = (document.getElementById('data-creator-title')?.value || '').trim() || 'CUSTOM GEODATA MATRIX';
            const metric = (document.getElementById('data-creator-metric')?.value || '').trim() || 'Recorded Entries';
            const palette = document.getElementById('data-creator-palette')?.value || 'adaptive';

            const naVal = Number(document.getElementById('slider-region-na')?.value || 40) / 100;
            const laVal = Number(document.getElementById('slider-region-la')?.value || 50) / 100;
            const euVal = Number(document.getElementById('slider-region-eu')?.value || 95) / 100;
            const afVal = Number(document.getElementById('slider-region-af')?.value || 80) / 100;
            const meVal = Number(document.getElementById('slider-region-me')?.value || 90) / 100;
            const apVal = Number(document.getElementById('slider-region-ap')?.value || 60) / 100;

            const countryCode = document.getElementById('data-creator-country-select')?.value || 'JP';
            const countryCount = (document.getElementById('data-creator-country-count')?.value || '').trim();
            const countryPct = (document.getElementById('data-creator-country-pct')?.value || '').trim();
            const countryCenters = (document.getElementById('data-creator-country-centers')?.value || '').trim();
            const countryNotes = (document.getElementById('data-creator-country-notes')?.value || '').trim();

            const customDataset = {
                id: id,
                title: title,
                metricLabel: metric,
                colorPreset: palette,
                regions: {
                    "NA": { name: "North America", count: `${Math.round(naVal * 100 * 2.5)}M`, pct: `${Math.round(naVal * 100)}%`, intensity: naVal, chapters: [`Custom regional density for North America set to ${Math.round(naVal * 100)}%.`] },
                    "LA": { name: "Latin America", count: `${Math.round(laVal * 100 * 2.2)}M`, pct: `${Math.round(laVal * 100)}%`, intensity: laVal, chapters: [`Custom regional density for Latin America set to ${Math.round(laVal * 100)}%.`] },
                    "EU": { name: "Europe", count: `${Math.round(euVal * 100 * 3.1)}M`, pct: `${Math.round(euVal * 100)}%`, intensity: euVal, chapters: [`Custom regional density for Europe set to ${Math.round(euVal * 100)}%.`] },
                    "AF": { name: "Sub-Saharan Africa", count: `${Math.round(afVal * 100 * 2.8)}M`, pct: `${Math.round(afVal * 100)}%`, intensity: afVal, chapters: [`Custom regional density for Africa set to ${Math.round(afVal * 100)}%.`] },
                    "ME": { name: "Middle East & Levant", count: `${Math.round(meVal * 100 * 1.5)}M`, pct: `${Math.round(meVal * 100)}%`, intensity: meVal, chapters: [`Custom regional density for Middle East set to ${Math.round(meVal * 100)}%.`] },
                    "AP": { name: "Asia-Pacific", count: `${Math.round(apVal * 100 * 3.5)}M`, pct: `${Math.round(apVal * 100)}%`, intensity: apVal, chapters: [`Custom regional density for Asia-Pacific set to ${Math.round(apVal * 100)}%.`] }
                },
                countryOverrides: {}
            };

            if (countryCode && (countryCount || countryPct || countryCenters || countryNotes)) {
                customDataset.countryOverrides[countryCode] = {
                    count: countryCount || undefined,
                    pct: countryPct || undefined,
                    centers: countryCenters || undefined,
                    chapters: countryNotes ? [countryNotes] : undefined
                };
            }

            saveCustomMapDataset(customDataset);
            closeDataMatrixModal();
        });
    }

    const exportBtn = document.getElementById('btn-export-mazz-bundle');
    const importBtn = document.getElementById('btn-import-mazz-bundle');
    const importFileInput = document.getElementById('input-import-mazz-file');

    if (exportBtn) {
        exportBtn.addEventListener('click', () => {
            const saved = JSON.parse(localStorage.getItem('mazzaroth:customDatasets') || '{}');
            const blob = new Blob([JSON.stringify(saved, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `mazzaroth_datasets_${Date.now()}.mazz`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        });
    }

    if (importBtn && importFileInput) {
        importBtn.addEventListener('click', () => importFileInput.click());
        importFileInput.addEventListener('change', (e) => {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                try {
                    const parsed = JSON.parse(ev.target.result);
                    let count = 0;
                    for (const [id, ds] of Object.entries(parsed)) {
                        if (ds && ds.id) {
                            saveCustomMapDataset(ds);
                            count++;
                        }
                    }
                    const t = document.getElementById('toast-text');
                    const tm = document.getElementById('toast-message');
                    if (t && tm) {
                        t.innerText = `Imported ${count} datasets from .mazz bundle`;
                        tm.classList.remove('opacity-0', 'translate-y-3');
                        setTimeout(() => tm.classList.add('opacity-0', 'translate-y-3'), 2800);
                    }
                    closeDataMatrixModal();
                } catch (err) {
                    showMazzarothDialog({
                        title: 'IMPORT ERROR',
                        message: 'Invalid .mazz bundle: ' + err.message,
                        mode: 'alert',
                        confirmLabel: 'OK',
                        danger: true
                    });
                }
            };
            reader.readAsText(file);
        });
    }
}

// ---------------------------------------------------------------------------
// 6. CLIENT-SIDE PROCEDURAL WEB AUDIO SYNTHESIZER & TACTILE CLICKS
// 100% Offline, Zero external assets, Web Audio API native synthesis
// ---------------------------------------------------------------------------

let audioCtx = null;
let isAudioEnabled = false;
let ambientOsc1 = null;
let ambientOsc2 = null;
let ambientGain = null;

export function toggleAudio() {
    isAudioEnabled = !isAudioEnabled;
    const audioIcon = document.getElementById('audio-icon');
    const audioLabel = document.getElementById('audio-label');
    const audioBtn = document.getElementById('audio-toggle-btn');

    if (isAudioEnabled) {
        initAudio();
        startAmbientDrone();
        if (audioIcon) audioIcon.innerText = '🔊';
        if (audioLabel) audioLabel.innerText = 'ON';
        if (audioBtn) audioBtn.style.borderColor = 'var(--accent-primary)';
    } else {
        stopAmbientDrone();
        if (audioIcon) audioIcon.innerText = '🔇';
        if (audioLabel) audioLabel.innerText = 'OFF';
        if (audioBtn) audioBtn.style.borderColor = 'var(--border-subtle)';
    }
    return isAudioEnabled;
}

function initAudio() {
    if (!audioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
            audioCtx = new AudioContextClass();
        }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

function startAmbientDrone() {
    if (!audioCtx) return;
    try {
        stopAmbientDrone();

        ambientGain = audioCtx.createGain();
        ambientGain.gain.setValueAtTime(0.001, audioCtx.currentTime);
        ambientGain.gain.exponentialRampToValueAtTime(0.035, audioCtx.currentTime + 3.0);
        ambientGain.connect(audioCtx.destination);

        // Low celestial sub-fundamental (55 Hz - A1)
        ambientOsc1 = audioCtx.createOscillator();
        ambientOsc1.type = 'sine';
        ambientOsc1.frequency.setValueAtTime(55.0, audioCtx.currentTime);
        ambientOsc1.connect(ambientGain);
        ambientOsc1.start();

        // Shimmering fifth overtone (82.4 Hz - E2)
        ambientOsc2 = audioCtx.createOscillator();
        ambientOsc2.type = 'triangle';
        ambientOsc2.frequency.setValueAtTime(82.4, audioCtx.currentTime);
        ambientOsc2.connect(ambientGain);
        ambientOsc2.start();
    } catch (e) {
        console.warn('Could not start ambient drone:', e);
    }
}

function stopAmbientDrone() {
    if (ambientGain && audioCtx) {
        try {
            ambientGain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 1.0);
            setTimeout(() => {
                if (ambientOsc1) { ambientOsc1.stop(); ambientOsc1.disconnect(); ambientOsc1 = null; }
                if (ambientOsc2) { ambientOsc2.stop(); ambientOsc2.disconnect(); ambientOsc2 = null; }
                if (ambientGain) { ambientGain.disconnect(); ambientGain = null; }
            }, 1050);
        } catch (e) {}
    }
}

export function playTactileClick(freq = 880, duration = 0.04) {
    if (!isAudioEnabled || !audioCtx) return;
    try {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.4, audioCtx.currentTime + duration);

        gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + duration);
    } catch (e) {}
}

export function playHarmonicChime(notes = [440, 554.37, 659.25]) {
    if (!isAudioEnabled || !audioCtx) return;
    try {
        notes.forEach((freq, idx) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, audioCtx.currentTime + idx * 0.05);

            gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.04, audioCtx.currentTime + idx * 0.05 + 0.08);
            gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + idx * 0.05 + 1.4);

            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(audioCtx.currentTime + idx * 0.05);
            osc.stop(audioCtx.currentTime + idx * 0.05 + 1.5);
        });
    } catch (e) {}
}

/* ========================================================================= */
/* 7. KIDS ACADEMY (MARBLE OS-TAXONOMY + PROGRESS CHECK)                     */
/* ========================================================================= */
let kidsTopics = null;
let kidsBySubject = null;
let kidsActiveSubject = 'ALL';
let kidsFilterMode = 'ALL'; // 'ALL' | 'WEAK'
let kidsSearchQuery = '';
let kidsSelectedId = null;
let kidsStudioMode = 'learn'; // 'learn' | 'recall' | 'quiz'
let kidsFcIndex = 0;
let kidsFcFlipped = false;
let kidsSyncPending = false;
let kidsShopOpen = false;
let kidsTutorTurns = [];
let kidsUiWired = false;
let kidsActiveSource = null; // When non-null, a SourceBook-Lite document topic is active
let kidsAcademyPacks = new Map(); // doc_id/topic_id -> { checkpoints, cards, quiz, podcast }
let kidsPodcastPlaying = false;
let kidsPodcastIdx = -1;
let kidsPodcastStop = false;
let kidsSourcesCache = [];
const KIDS_PROGRESS_KEY = 'mazzaroth_kids_mastered_v1';
const KIDS_RPG_KEY = 'mazzaroth_kids_rpg_v1';

const KIDS_SHOP_ITEMS = [
    { id: 'badge_star', icon: '🔭', name: 'Star Gazer', cost: 20 },
    { id: 'badge_compass', icon: '🧭', name: 'Field Pathfinder', cost: 40 },
    { id: 'badge_lab', icon: '⚗️', name: 'Lab Alchemist', cost: 65 },
    { id: 'badge_owl', icon: '🦉', name: 'Wisdom Owl', cost: 90 },
    { id: 'badge_dragon', icon: '🐉', name: 'Sovereign Scholar', cost: 150 }
];

function getKidsProgressSet() {
    try {
        const raw = localStorage.getItem(KIDS_PROGRESS_KEY);
        return new Set(raw ? JSON.parse(raw) : []);
    } catch (e) {
        return new Set();
    }
}

function scheduleKidsServerSync() {
    if (kidsSyncPending) return;
    kidsSyncPending = true;
    setTimeout(async () => {
        kidsSyncPending = false;
        try {
            await saveKidsProgress({
                mastered: [...getKidsProgressSet()],
                rpg: getKidsRpg()
            });
        } catch (e) {}
    }, 350);
}

function saveKidsProgressSet(set) {
    try { localStorage.setItem(KIDS_PROGRESS_KEY, JSON.stringify([...set])); } catch (e) {}
    scheduleKidsServerSync();
}

function getKidsRpg() {
    try {
        const d = JSON.parse(localStorage.getItem(KIDS_RPG_KEY) || '{}');
        return {
            xp: d.xp || 0,
            gold: d.gold || 0,
            streak: d.streak || 0,
            lastDay: d.lastDay || '',
            weakIds: Array.isArray(d.weakIds) ? d.weakIds : [],
            checkedSkills: (d.checkedSkills && typeof d.checkedSkills === 'object') ? d.checkedSkills : {},
            unlockedBadges: Array.isArray(d.unlockedBadges) ? d.unlockedBadges : [],
            equippedBadge: d.equippedBadge || '',
            dailyBonusDay: d.dailyBonusDay || '',
            shields: Number.isInteger(d.shields) ? d.shields : 0,
            reviewQueue: (d.reviewQueue && typeof d.reviewQueue === 'object') ? d.reviewQueue : {}
        };
    } catch (e) {
        return { xp: 0, gold: 0, streak: 0, lastDay: '', weakIds: [], checkedSkills: {}, unlockedBadges: [], equippedBadge: '', dailyBonusDay: '', shields: 0, reviewQueue: {} };
    }
}

function saveKidsRpg(rpg) {
    try { localStorage.setItem(KIDS_RPG_KEY, JSON.stringify(rpg)); } catch (e) {}
    scheduleKidsServerSync();
}

function scheduleSm2Review(rpg, topicId, success) {
    if (!topicId) return;
    rpg.reviewQueue = rpg.reviewQueue || {};
    const prev = rpg.reviewQueue[topicId] || { stage: 0 };
    const intervals = [1, 3, 7, 14]; // days
    const nextStage = success ? Math.min(intervals.length - 1, (prev.stage || 0) + 1) : 0;
    const dueMs = Date.now() + intervals[nextStage] * 86400000;
    rpg.reviewQueue[topicId] = { stage: nextStage, dueAt: dueMs };
}

function getDueReviewIds(rpg) {
    const now = Date.now();
    return Object.entries(rpg.reviewQueue || {})
        .filter(([, meta]) => meta && meta.dueAt && meta.dueAt <= now)
        .map(([id]) => id);
}

function awardKidsRpg(xpGain, goldGain, clearWeakId = null, markWeakId = null) {
    const rpg = getKidsRpg();
    const today = new Date().toISOString().slice(0, 10);
    if (rpg.lastDay !== today) {
        const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
        if (rpg.lastDay === yesterday) {
            rpg.streak += 1;
            if (rpg.streak % 7 === 0) rpg.shields = (rpg.shields || 0) + 1;
        } else if (rpg.lastDay && (rpg.shields || 0) > 0) {
            rpg.shields -= 1;
            rpg.streak += 1;
        } else {
            rpg.streak = 1;
        }
        rpg.lastDay = today;
    }
    rpg.xp += xpGain;
    rpg.gold += goldGain;
    const weakSet = new Set(rpg.weakIds);
    if (clearWeakId) {
        weakSet.delete(clearWeakId);
        scheduleSm2Review(rpg, clearWeakId, true);
    }
    if (markWeakId) {
        weakSet.add(markWeakId);
        scheduleSm2Review(rpg, markWeakId, false);
    }
    rpg.weakIds = [...weakSet];
    saveKidsRpg(rpg);
    return rpg;
}

async function syncKidsProgressFromServer() {
    try {
        const remote = await getKidsProgress();
        if (!remote || typeof remote !== 'object') return;
        const localSet = getKidsProgressSet();
        if (Array.isArray(remote.mastered)) {
            remote.mastered.forEach(id => localSet.add(id));
            localStorage.setItem(KIDS_PROGRESS_KEY, JSON.stringify([...localSet]));
        }
        if (remote.rpg && typeof remote.rpg === 'object') {
            const localRpg = getKidsRpg();
            const merged = {
                xp: Math.max(localRpg.xp, remote.rpg.xp || 0),
                gold: Math.max(localRpg.gold, remote.rpg.gold || 0),
                streak: Math.max(localRpg.streak, remote.rpg.streak || 0),
                lastDay: localRpg.lastDay >= (remote.rpg.lastDay || '') ? localRpg.lastDay : remote.rpg.lastDay,
                weakIds: [...new Set([...(localRpg.weakIds || []), ...(remote.rpg.weakIds || [])])],
                checkedSkills: { ...(remote.rpg.checkedSkills || {}), ...(localRpg.checkedSkills || {}) },
                unlockedBadges: [...new Set([...(localRpg.unlockedBadges || []), ...(remote.rpg.unlockedBadges || [])])],
                equippedBadge: localRpg.equippedBadge || remote.rpg.equippedBadge || '',
                dailyBonusDay: localRpg.dailyBonusDay || remote.rpg.dailyBonusDay || ''
            };
            localStorage.setItem(KIDS_RPG_KEY, JSON.stringify(merged));
        }
    } catch (e) {}
}

function getDailyQuestTopics() {
    if (!kidsTopics || kidsTopics.length < 3) return [];
    const today = new Date().toISOString().slice(0, 10);
    let seed = 0;
    for (let i = 0; i < today.length; i++) seed = (seed * 31 + today.charCodeAt(i)) >>> 0;
    const picks = [];
    for (let k = 0; k < 3; k++) {
        const idx = (seed + k * 631) % kidsTopics.length;
        picks.push(kidsTopics[idx]);
    }
    return picks;
}

function renderDailyQuestBanner() {
    const banner = document.getElementById('kids-daily-quest');
    if (!banner || !kidsTopics) return;
    const quests = getDailyQuestTopics();
    const done = getKidsProgressSet();
    const completedCount = quests.filter(q => done.has(q.id)).length;
    const today = new Date().toISOString().slice(0, 10);
    const rpg = getKidsRpg();
    if (completedCount === 3 && rpg.dailyBonusDay !== today) {
        rpg.dailyBonusDay = today;
        saveKidsRpg(rpg);
        awardKidsRpg(50, 25);
        playHarmonicChime([523.25, 659.25, 783.99, 1046.5]);
    }
    const pill = document.getElementById('kids-daily-quest-pill');
    if (pill) pill.textContent = completedCount === 3 ? '🎯 QUEST 3/3 ✓' : `🎯 QUEST ${completedCount}/3`;
    banner.innerHTML = `
        <div class="flex items-center gap-2">
            <span class="font-bold text-amber-400">🎯 DAILY 3-TOPIC QUEST (${completedCount}/3)</span>
            <span class="opacity-75 hidden sm:inline">${completedCount === 3 ? 'Bonus +50 XP & +25 🪙 claimed!' : 'Complete 3 topics today for +50 XP & +25 🪙'}</span>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
            ${quests.map(q => {
                const isQDone = done.has(q.id);
                return `<button data-quest-id="${escapeHtml(q.id)}" class="px-2 py-1 rounded-lg border transition-all truncate max-w-[165px]"
                    style="background-color: ${isQDone ? 'rgba(16,185,129,0.18)' : 'var(--panel-bg)'}; border-color: ${isQDone ? '#10b981' : 'var(--border-subtle)'}; color: ${isQDone ? '#10b981' : 'var(--text-main)'};">
                    ${isQDone ? '✓ ' : '○ '}${escapeHtml(q.n)}
                </button>`;
            }).join('')}
        </div>
    `;
    banner.querySelectorAll('[data-quest-id]').forEach(btn => {
        btn.addEventListener('click', () => {
            const target = kidsTopics.find(t => t.id === btn.dataset.questId);
            if (target) {
                kidsSelectedId = target.id;
                kidsFcIndex = 0;
                kidsFcFlipped = false;
                kidsTutorTurns = [];
                closeKidsCurriculumModal();
                renderKidsTopics();
                renderKidsTopicDetail(target);
                renderZoneBlueBento('kids', null);
            }
        });
    });
}

function openKidsCurriculumModal() {
    const modal = document.getElementById('kids-curriculum-modal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }
}

function closeKidsCurriculumModal() {
    const modal = document.getElementById('kids-curriculum-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
}

function updateKidsBottomDock() {
    const rpg = getKidsRpg();
    const streakEl = document.getElementById('kids-dock-streak');
    const xpEl = document.getElementById('kids-dock-xp');
    const goldEl = document.getElementById('kids-dock-gold');
    if (streakEl) streakEl.textContent = `${rpg.streak}d`;
    if (xpEl) xpEl.textContent = rpg.xp.toLocaleString();
    if (goldEl) goldEl.textContent = rpg.gold;
}

function getActiveKidsEntity() {
    if (kidsActiveSource) return kidsActiveSource;
    return kidsTopics?.find(x => x.id === kidsSelectedId) || kidsTopics?.[0] || null;
}

async function openKidsSourceModal() {
    const modal = document.getElementById('kids-source-modal');
    if (!modal) return;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    const listEl = document.getElementById('kids-source-list');
    if (listEl) listEl.innerHTML = '<div class="text-[11px] font-mono opacity-60 p-2">Loading vault sources...</div>';
    try {
        const res = await getAcademySources();
        kidsSourcesCache = Array.isArray(res?.sources) ? res.sources : [];
    } catch (e) {
        kidsSourcesCache = [];
    }
    renderAcademySourceList(document.getElementById('kids-source-filter')?.value?.trim().toLowerCase() || '');
}

function closeKidsSourceModal() {
    const modal = document.getElementById('kids-source-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
}

function renderAcademySourceList(filterQ = '') {
    const listEl = document.getElementById('kids-source-list');
    if (!listEl) return;
    const rows = kidsSourcesCache.filter(s =>
        !filterQ || (s.title || '').toLowerCase().includes(filterQ) || (s.category || '').toLowerCase().includes(filterQ)
    );
    if (!rows.length) {
        listEl.innerHTML = '<div class="text-[11px] font-mono opacity-60 p-2">No matching sources.</div>';
        return;
    }
    listEl.innerHTML = rows.slice(0, 50).map(s => `
        <button data-open-src="${escapeHtml(s.id)}" class="w-full p-2 rounded-xl border text-left transition-all hover:opacity-90 flex items-center justify-between gap-2"
                style="background-color: var(--panel-bg); border-color: ${kidsActiveSource?.id === s.id ? 'var(--accent-primary)' : 'var(--border-subtle)'};">
            <div class="min-w-0">
                <div class="text-xs font-semibold truncate">${escapeHtml(s.title)}</div>
                <div class="text-[9px] font-mono opacity-70">${escapeHtml(s.category)} · ${escapeHtml(s.language)} · ${s.chunks} chunks</div>
            </div>
            <span class="text-[9px] font-mono px-1.5 py-0.5 rounded border shrink-0"
                  style="border-color: ${s.has_pack ? '#10b981' : 'var(--border-subtle)'}; color: ${s.has_pack ? '#10b981' : 'var(--text-muted)'};">
                ${s.has_pack ? '✓ PACK' : 'OPEN'}
            </span>
        </button>
    `).join('');
    listEl.querySelectorAll('[data-open-src]').forEach(btn => {
        btn.addEventListener('click', async () => {
            closeKidsSourceModal();
            await openAcademySourceDoc(btn.dataset.openSrc);
        });
    });
}

async function openAcademySourceDoc(docId) {
    try {
        const doc = await getDocument(docId);
        const sections = [];
        for (const ch of (doc.structure || [])) {
            for (const sec of (ch.sections || [])) {
                if (sec.text && sec.text.trim()) {
                    sections.push({
                        id: sec.id,
                        title: `${ch.title} › ${sec.title}`,
                        text: sec.text.trim()
                    });
                }
            }
        }
        let cachedPack = {};
        try { cachedPack = await getAcademyPack(doc.id); } catch (e) {}
        if (cachedPack && Object.keys(cachedPack).length > 0) {
            kidsAcademyPacks.set(doc.id, cachedPack);
        }
        const topSecs = sections.slice(0, 4);
        const pack = kidsAcademyPacks.get(doc.id) || {};
        kidsActiveSource = {
            id: doc.id,
            isSourceDoc: true,
            n: doc.title,
            s: 'SourceBook',
            d: `${doc.category} (${doc.language})`,
            desc: topSecs.map((s, i) => `[${i + 1}] ${s.text.slice(0, 220)}`).join('\n\n') || doc.title,
            ev: Array.isArray(pack.checkpoints) && pack.checkpoints.length
                ? pack.checkpoints.map(c => typeof c === 'string' ? c : c.text)
                : topSecs.map(s => s.title),
            sections: topSecs,
            q: `Summarize the key facts from "${doc.title}" using the retrieved sections.`
        };
        kidsStudioMode = 'learn';
        kidsFcIndex = 0;
        kidsFcFlipped = false;
        kidsTutorTurns = [];
        stopKidsPodcast();
        updateKidsRailActive();
        renderKidsTopicDetail(kidsActiveSource);
        renderZoneBlueBento('kids', null);
    } catch (e) {
        showMazzarothDialog({ title: 'SOURCE ERROR', message: `Could not open source: ${e.message}`, mode: 'alert', confirmLabel: 'OK', danger: true });
    }
}

function parseJsonObjectSafe(raw) {
    const cleaned = String(raw || '').replace(/```json|```/gi, '').trim();
    const s = cleaned.indexOf('{');
    const e = cleaned.lastIndexOf('}');
    if (s >= 0 && e > s) {
        try { return JSON.parse(cleaned.slice(s, e + 1)); } catch (_) {}
    }
    return null;
}

async function generateAcademyStudyPack(entity) {
    if (!entity) return;
    const secs = entity.sections || [{ title: entity.n, text: entity.desc }];
    const contextText = secs.slice(0, 4).map((s, i) => `[${i + 1}] ${s.title}: ${s.text.slice(0, 520)}`).join('\n');
    const prompt = `Using ONLY the numbered passages below, generate a grounded study pack JSON with NO markdown fences:
{"checkpoints":[{"text":"I can...","cite":1},{"text":"I can...","cite":2},{"text":"I can...","cite":1}],"cards":[{"front":"short question","back":"grounded answer","cite":1},{"front":"short question","back":"grounded answer","cite":2},{"front":"short question","back":"grounded answer","cite":3}],"quiz":{"explanation":"1 grounded sentence","question":"1 clear question","choices":["correct option","distractor 1","distractor 2"],"answer_index":0,"hint":"1 short hint","cite":1}}

PASSAGES:
${contextText}`;

    let raw = '';
    try {
        await askStream(prompt, {
            worker: 'coordinator',
            lang: getActiveLang(),
            pinnedDocId: entity.isSourceDoc ? entity.id : null,
            onToken: (tok) => { raw += tok; },
            onDone: () => {}
        });
    } catch (e) {}

    const parsed = parseJsonObjectSafe(raw);
    const existing = kidsAcademyPacks.get(entity.id) || {};
    const pack = {
        ...existing,
        checkpoints: Array.isArray(parsed?.checkpoints) && parsed.checkpoints.length
            ? parsed.checkpoints.slice(0, 4)
            : secs.slice(0, 3).map((s, i) => ({ text: `Explain key idea from ${s.title}`, cite: i + 1 })),
        cards: Array.isArray(parsed?.cards) && parsed.cards.length
            ? parsed.cards.slice(0, 5).map((c, i) => ({ tag: `CARD ${i + 1}`, front: c.front, back: c.back, cite: c.cite || 1 }))
            : secs.slice(0, 3).map((s, i) => ({ tag: `CARD ${i + 1}`, front: `What does "${s.title}" teach?`, back: s.text.slice(0, 260), cite: i + 1 })),
        quiz: parsed?.quiz || null
    };
    kidsAcademyPacks.set(entity.id, pack);
    if (entity.isSourceDoc) {
        entity.ev = pack.checkpoints.map(c => c.text || String(c));
        saveAcademyPack(entity.id, pack).catch(() => {});
    }
    awardKidsRpg(15, 5);
    updateKidsBottomDock();
    renderKidsTopicDetail(entity);
}

async function generateKidsPodcast(entity) {
    if (!entity) return;
    const secs = entity.sections || [{ title: entity.n, text: entity.desc }];
    const contextText = secs.slice(0, 4).map((s, i) => `[${i + 1}] ${s.title}: ${s.text.slice(0, 450)}`).join('\n');
    const isJa = getActiveLang() === 'ja';
    const prompt = isJa
        ? `以下の出典のみを使い、2人の会話形式の短いポッドキャスト(6ターン・各35文字〜60文字以内)をJSONのみで出力してください(マークダウン不要):
{"turns":[{"speaker":"Host","text":"質問","cite":1},{"speaker":"Guide","text":"解説","cite":1}]}

出典:
${contextText}`
        : `Using ONLY the numbered passages below, write a lively 6-turn 2-speaker study podcast (each turn under 32 words) as raw JSON with NO markdown fences:
{"turns":[{"speaker":"Host","text":"short curious question [1]","cite":1},{"speaker":"Guide","text":"grounded clear answer [1]","cite":1}]}

PASSAGES:
${contextText}`;

    let raw = '';
    try {
        await askStream(prompt, {
            worker: 'coordinator',
            lang: getActiveLang(),
            pinnedDocId: entity.isSourceDoc ? entity.id : null,
            onToken: (tok) => { raw += tok; },
            onDone: () => {}
        });
    } catch (e) {}

    const parsed = parseJsonObjectSafe(raw);
    let turns = Array.isArray(parsed?.turns) && parsed.turns.length
        ? parsed.turns.slice(0, 6).map((tr, i) => ({
            speaker: tr.speaker || (i % 2 === 0 ? 'Host' : 'Guide'),
            text: String(tr.text || '').trim(),
            cite: Number(tr.cite) || 1
        })).filter(tr => tr.text)
        : [];

    if (!turns.length) {
        turns = [
            { speaker: 'Host', text: `Today we are exploring ${entity.n}. What is the most important thing to know?`, cite: 1 },
            { speaker: 'Guide', text: `${(secs[0]?.text || entity.desc).slice(0, 180)}`, cite: 1 }
        ];
        if (secs[1]) {
            turns.push({ speaker: 'Host', text: `And what about ${secs[1].title}?`, cite: 2 });
            turns.push({ speaker: 'Guide', text: `${secs[1].text.slice(0, 180)}`, cite: 2 });
        }
    }

    const existing = kidsAcademyPacks.get(entity.id) || {};
    const pack = { ...existing, podcast: turns };
    kidsAcademyPacks.set(entity.id, pack);
    if (entity.isSourceDoc) {
        saveAcademyPack(entity.id, pack).catch(() => {});
    }
    awardKidsRpg(20, 10);
    updateKidsBottomDock();
    renderKidsTopicDetail(entity);
}

function stopKidsPodcast() {
    kidsPodcastStop = true;
    kidsPodcastPlaying = false;
    kidsPodcastIdx = -1;
    if (ttsActiveAudio) {
        try { ttsActiveAudio.pause(); } catch (e) {}
        ttsActiveAudio = null;
    }
    if (window.speechSynthesis) {
        try { window.speechSynthesis.cancel(); } catch (e) {}
    }
}

async function playKidsPodcast(turns, entity) {
    if (!Array.isArray(turns) || !turns.length) return;
    stopKidsPodcast();
    kidsPodcastStop = false;
    kidsPodcastPlaying = true;
    for (let i = 0; i < turns.length; i++) {
        if (kidsPodcastStop) break;
        kidsPodcastIdx = i;
        renderKidsTopicDetail(entity);
        const turn = turns[i];
        const voice = turn.speaker === 'Guide' ? 'marius' : 'fantine';
        await speakOfflineText(turn.text, getActiveLang() === 'ja' ? null : voice);
    }
    kidsPodcastPlaying = false;
    kidsPodcastIdx = -1;
    if (getActiveKidsEntity()?.id === entity.id) renderKidsTopicDetail(entity);
}

function showAcademyEvidence(entity, citeIdx) {
    const secs = entity?.sections || [{ title: entity?.n || 'Lesson', text: entity?.desc || '' }];
    const sec = secs[Math.max(0, (Number(citeIdx) || 1) - 1)] || secs[0];
    if (!sec) return;
    showMazzarothDialog({
        title: `SOURCE EVIDENCE [SRC §${citeIdx || 1}] — ${sec.title}`,
        message: sec.text,
        mode: 'alert',
        confirmLabel: 'CLOSE'
    });
}

function updateKidsRailActive() {
    const map = {
        learn: 'kids-rail-learn',
        recall: 'kids-rail-recall',
        quiz: 'kids-rail-quiz',
        podcast: 'kids-rail-podcast'
    };
    Object.entries(map).forEach(([mode, id]) => {
        const btn = document.getElementById(id);
        if (!btn) return;
        const act = kidsStudioMode === mode;
        btn.style.backgroundColor = act ? 'var(--accent-secondary)' : 'var(--panel-bg-subtle)';
        btn.style.color = act ? '#03050a' : 'var(--text-main)';
    });
    const shopBtn = document.getElementById('kids-rail-shop');
    if (shopBtn) {
        shopBtn.style.backgroundColor = kidsShopOpen ? 'var(--accent-primary)' : 'var(--panel-bg-subtle)';
        shopBtn.style.color = kidsShopOpen ? '#03050a' : 'var(--text-main)';
    }
    document.querySelectorAll('.kids-step-pill').forEach(pill => {
        const act = pill.dataset.kidsStep === kidsStudioMode;
        pill.style.backgroundColor = act ? 'var(--accent-secondary)' : 'transparent';
        pill.style.color = act ? '#03050a' : 'var(--text-secondary)';
    });
}

function cycleKidsTopic(dir) {
    kidsActiveSource = null;
    stopKidsPodcast();
    if (!kidsTopics || !kidsTopics.length) return;
    const idx = kidsTopics.findIndex(t => t.id === kidsSelectedId);
    const nextIdx = idx < 0 ? 0 : (idx + dir + kidsTopics.length) % kidsTopics.length;
    const nextTopic = kidsTopics[nextIdx];
    if (nextTopic) {
        kidsSelectedId = nextTopic.id;
        kidsFcIndex = 0;
        kidsFcFlipped = false;
        kidsTutorTurns = [];
        renderKidsTopics();
        renderKidsTopicDetail(nextTopic);
        renderZoneBlueBento('kids', null);
    }
}

async function handleKidsTutorPrompt(promptText) {
    if (!promptText) return;
    const topic = getActiveKidsEntity();
    if (!topic) return;

    const turnId = `kt-${Date.now()}`;
    const turn = { id: turnId, prompt: promptText, answer: '', loading: true };
    kidsTutorTurns.push(turn);
    renderKidsTopicDetail(topic);

    const streamEl = document.getElementById('kids-bento-stream');
    if (streamEl) streamEl.scrollTo({ top: streamEl.scrollHeight, behavior: 'smooth' });

    const sysPrompt = `You are a friendly offline tutor for "${topic.n}" (${topic.s}: ${topic.desc}). Explain clearly with an everyday example and end with 1 gentle guiding question. Student asks: ${promptText}`;
    let acc = '';
    try {
        await askStream(sysPrompt, {
            worker: 'coordinator',
            lang: getActiveLang(),
            pinnedDocId: topic.isSourceDoc ? topic.id : null,
            onToken: (tok) => {
                acc += tok;
                turn.answer = acc;
                const el = document.getElementById(turnId);
                if (el) el.textContent = acc;
            },
            onDone: () => {}
        });
    } catch (e) {}
    turn.loading = false;
    if (!acc.trim()) {
        turn.answer = `Offline Guide for "${topic.n}": ${topic.desc} Try checking off each "I Can..." milestone or flipping the Recall Card above!`;
    }
    renderKidsTopicDetail(topic);
    if (streamEl) streamEl.scrollTo({ top: streamEl.scrollHeight, behavior: 'smooth' });
}

export async function initKidsAcademy() {
    const listEl = document.getElementById('kids-topic-list');
    if (!listEl) return;

    if (!kidsTopics) {
        listEl.innerHTML = '<div class="text-xs font-mono opacity-70 p-3">Loading 1,912 primary learning topics...</div>';
        try {
            const resp = await fetch('/assets/kids-taxonomy.json');
            const raw = await resp.json();
            kidsTopics = raw.map(t => ({
                ...t,
                _searchStr: `${t.n} ${t.d} ${t.s} ${t.desc}`.toLowerCase()
            }));
            kidsBySubject = new Map();
            kidsTopics.forEach(t => {
                if (!kidsBySubject.has(t.s)) kidsBySubject.set(t.s, []);
                kidsBySubject.get(t.s).push(t);
            });
            window.__MAZZAROTH_KIDS_INDEX = kidsTopics;
            window.__MAZZAROTH_OPEN_KIDS_TOPIC = (topicId) => {
                const target = kidsTopics && kidsTopics.find(x => x.id === topicId);
                if (!target) return;
                kidsSelectedId = target.id;
                kidsStudioMode = 'learn';
                kidsTutorTurns = [];
                updateKidsRailActive();
                renderKidsTopics();
                renderKidsTopicDetail(target);
                renderZoneBlueBento('kids', null);
            };
        } catch (e) {
            listEl.innerHTML = '<div class="text-xs font-mono text-rose-400 p-3">Failed to load kids-taxonomy.json</div>';
            return;
        }
    }

    if (!kidsUiWired) {
        kidsUiWired = true;
        document.getElementById('kids-search-input')?.addEventListener('input', (e) => {
            kidsSearchQuery = e.target.value.trim().toLowerCase();
            renderKidsTopics();
        });
        document.getElementById('kids-rail-topics')?.addEventListener('click', openKidsCurriculumModal);
        document.getElementById('kids-header-subject-btn')?.addEventListener('click', openKidsCurriculumModal);
        document.getElementById('kids-daily-quest-pill')?.addEventListener('click', openKidsCurriculumModal);
        document.getElementById('kids-close-curriculum')?.addEventListener('click', closeKidsCurriculumModal);
        document.getElementById('kids-curriculum-modal')?.addEventListener('click', (e) => {
            if (e.target.id === 'kids-curriculum-modal') closeKidsCurriculumModal();
        });

        const setKidsStep = (step) => {
            kidsStudioMode = step;
            updateKidsRailActive();
            const t = getActiveKidsEntity();
            if (t) renderKidsTopicDetail(t);
        };
        document.getElementById('kids-rail-learn')?.addEventListener('click', () => setKidsStep('learn'));
        document.getElementById('kids-rail-recall')?.addEventListener('click', () => setKidsStep('recall'));
        document.getElementById('kids-rail-quiz')?.addEventListener('click', () => setKidsStep('quiz'));
        document.getElementById('kids-rail-podcast')?.addEventListener('click', () => setKidsStep('podcast'));
        document.getElementById('kids-rail-source')?.addEventListener('click', openKidsSourceModal);
        document.getElementById('kids-add-source-btn')?.addEventListener('click', openKidsSourceModal);
        document.getElementById('kids-close-source')?.addEventListener('click', closeKidsSourceModal);
        document.getElementById('kids-source-modal')?.addEventListener('click', (e) => {
            if (e.target.id === 'kids-source-modal') closeKidsSourceModal();
        });
        document.getElementById('kids-source-filter')?.addEventListener('input', (e) => {
            renderAcademySourceList(e.target.value.trim().toLowerCase());
        });
        document.getElementById('kids-import-file')?.addEventListener('change', (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
                const titleEl = document.getElementById('kids-import-title');
                const contentEl = document.getElementById('kids-import-content');
                if (titleEl && !titleEl.value.trim()) titleEl.value = file.name.replace(/\.[^.]+$/, '');
                if (contentEl) contentEl.value = String(reader.result || '');
            };
            reader.readAsText(file);
        });
        document.getElementById('kids-import-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const titleEl = document.getElementById('kids-import-title');
            const contentEl = document.getElementById('kids-import-content');
            const statusEl = document.getElementById('kids-import-status');
            const title = titleEl?.value.trim();
            const content = contentEl?.value.trim();
            if (!title || !content) return;
            if (statusEl) statusEl.textContent = 'Indexing & sanitizing...';
            try {
                const res = await importAcademySource({ title, content, lang: getActiveLang() });
                if (statusEl) statusEl.textContent = `Saved (${res.chunks} chunks)!`;
                if (titleEl) titleEl.value = '';
                if (contentEl) contentEl.value = '';
                closeKidsSourceModal();
                await openAcademySourceDoc(res.doc_id);
            } catch (err) {
                if (statusEl) statusEl.textContent = `Import failed: ${err.message}`;
            }
        });
        document.getElementById('kids-rail-shop')?.addEventListener('click', () => {
            kidsShopOpen = !kidsShopOpen;
            updateKidsRailActive();
            renderZoneBlueBento('kids', null);
        });
        document.querySelectorAll('.kids-step-pill').forEach(pill => {
            pill.addEventListener('click', () => setKidsStep(pill.dataset.kidsStep));
        });
        document.getElementById('kids-print-btn')?.addEventListener('click', () => window.print());
        document.getElementById('kids-next-btn')?.addEventListener('click', () => {
            kidsStudioMode = 'learn';
            updateKidsRailActive();
            cycleKidsTopic(1);
        });
        document.getElementById('kids-prompt-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const inp = document.getElementById('kids-prompt-input');
            const val = inp?.value.trim();
            if (!val) return;
            inp.value = '';
            handleKidsTutorPrompt(val);
        });
    }

    await syncKidsProgressFromServer();
    if (!kidsSelectedId && kidsTopics.length > 0) {
        kidsSelectedId = kidsTopics[0].id;
    }
    renderDailyQuestBanner();
    renderKidsSubjects();
    renderKidsTopics();
    updateKidsBottomDock();
    updateKidsRailActive();
    const active = kidsTopics.find(t => t.id === kidsSelectedId) || kidsTopics[0];
    if (active) renderKidsTopicDetail(active);
    renderZoneBlueBento('kids', null);
}

function renderKidsSubjects() {
    const host = document.getElementById('kids-subject-tabs');
    if (!host || !kidsTopics) return;
    const rpg = getKidsRpg();
    const subjects = ['ALL', ...Array.from(new Set(kidsTopics.map(t => t.s))).sort()];
    host.innerHTML = '';

    const weakBtn = document.createElement('button');
    const isWeak = kidsFilterMode === 'WEAK';
    weakBtn.className = 'px-2.5 py-1 rounded-lg border font-bold transition-all';
    weakBtn.style.backgroundColor = isWeak ? '#e11d48' : 'var(--panel-bg)';
    weakBtn.style.borderColor = isWeak ? '#fb7185' : 'var(--border-subtle)';
    weakBtn.style.color = isWeak ? '#ffffff' : '#fb7185';
    weakBtn.textContent = `🎯 WEAK AREAS (${rpg.weakIds.length})`;
    weakBtn.addEventListener('click', () => {
        kidsFilterMode = isWeak ? 'ALL' : 'WEAK';
        renderKidsSubjects();
        renderKidsTopics();
    });
    host.appendChild(weakBtn);

    subjects.forEach(s => {
        const btn = document.createElement('button');
        const act = s === kidsActiveSubject && kidsFilterMode === 'ALL';
        btn.className = 'px-2.5 py-1 rounded-lg border font-bold transition-all';
        btn.style.backgroundColor = act ? 'var(--contrast-ink)' : 'var(--panel-bg)';
        btn.style.borderColor = act ? 'var(--panel-border)' : 'var(--border-subtle)';
        btn.style.color = act ? 'var(--contrast-paper)' : 'var(--text-secondary)';
        btn.textContent = s;
        btn.addEventListener('click', () => {
            kidsFilterMode = 'ALL';
            kidsActiveSubject = s;
            renderKidsSubjects();
            renderKidsTopics();
        });
        host.appendChild(btn);
    });
}

function renderKidsTopics() {
    const listEl = document.getElementById('kids-topic-list');
    const summaryEl = document.getElementById('kids-progress-summary');
    if (!listEl || !kidsTopics) return;

    const done = getKidsProgressSet();
    const rpg = getKidsRpg();
    const weakSet = new Set(rpg.weakIds);
    const level = Math.floor(rpg.xp / 100) + 1;
    if (summaryEl) {
        summaryEl.textContent = `LVL ${level} · ${rpg.xp} XP · 🪙 ${rpg.gold} · ${done.size}/${kidsTopics.length}`;
    }

    const basePool = (kidsFilterMode === 'ALL' && kidsActiveSubject !== 'ALL' && kidsBySubject)
        ? (kidsBySubject.get(kidsActiveSubject) || [])
        : kidsTopics;
    const filtered = basePool.filter(t => {
        if (kidsFilterMode === 'WEAK' && !weakSet.has(t.id)) return false;
        if (kidsSearchQuery) return t._searchStr.includes(kidsSearchQuery);
        return true;
    });

    listEl.innerHTML = '';
    const slice = filtered.slice(0, 80);
    if (slice.length === 0) {
        listEl.innerHTML = `<div class="text-xs font-mono opacity-60 p-3">${kidsFilterMode === 'WEAK' ? 'No weak areas flagged yet — great job!' : 'No matching topics found.'}</div>`;
        return;
    }

    slice.forEach(t => {
        const isDone = done.has(t.id);
        const isWeak = weakSet.has(t.id);
        const isSel = kidsSelectedId === t.id;
        const card = document.createElement('div');
        card.className = 'p-3 rounded-xl border cursor-pointer transition-all hover:opacity-95 flex items-start justify-between gap-2';
        card.style.backgroundColor = isSel ? 'var(--panel-bg-subtle)' : 'var(--panel-bg)';
        card.style.borderColor = isSel ? 'var(--accent-primary)' : 'var(--border-subtle)';
        card.innerHTML = `
            <div class="min-w-0">
                <div class="text-[10px] font-mono uppercase tracking-wider mb-0.5" style="color: var(--accent-secondary);">${escapeHtml(t.s)} · ${escapeHtml(t.d)}</div>
                <div class="font-bold text-xs truncate">${escapeHtml(t.n)}</div>
                <div class="text-[11px] opacity-75 line-clamp-2 mt-0.5">${escapeHtml(t.desc)}</div>
            </div>
            <span class="shrink-0 text-xs font-mono px-2 py-0.5 rounded border"
                  style="border-color: ${isWeak ? '#fb7185' : (isDone ? '#10b981' : 'var(--border-subtle)')}; color: ${isWeak ? '#fb7185' : (isDone ? '#10b981' : 'var(--text-muted)')};">
                ${isWeak ? '🎯 PRACTICE' : (isDone ? '✓ DONE' : 'TODO')}
            </span>
        `;
        card.addEventListener('click', () => {
            kidsSelectedId = t.id;
            kidsFcIndex = 0;
            kidsFcFlipped = false;
            kidsTutorTurns = [];
            closeKidsCurriculumModal();
            renderKidsTopicDetail(t);
            renderKidsTopics();
            renderZoneBlueBento('kids', null);
        });
        listEl.appendChild(card);
    });
}

function parseA2uiSafe(rawText, topic) {
    const cleaned = String(rawText || '').replace(/```json/gi, '').replace(/```/g, '').trim();
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
        try {
            const obj = JSON.parse(cleaned.slice(start, end + 1));
            if (obj && typeof obj.question === 'string' && Array.isArray(obj.choices) && obj.choices.length >= 2) {
                const idx = Number.isInteger(obj.answer_index) ? Math.max(0, Math.min(obj.choices.length - 1, obj.answer_index)) : 0;
                return {
                    explanation: String(obj.explanation || topic.desc).slice(0, 420),
                    question: String(obj.question).slice(0, 260),
                    choices: obj.choices.slice(0, 4).map(c => String(c).slice(0, 120)),
                    answer_index: idx,
                    hint: String(obj.hint || (topic.ev && topic.ev[0]) || 'Review the skill checkpoints above.').slice(0, 220)
                };
            }
        } catch (e) {}
    }
    // Bulletproof SLM fallback: never show broken JSON to a child
    return {
        explanation: cleaned ? cleaned.slice(0, 420) : topic.desc,
        question: topic.q || `Which skill best matches "${topic.n}"?`,
        choices: (topic.ev && topic.ev.length >= 2)
            ? [topic.ev[0], 'Skip this step and guess randomly', 'Ignore the instructions']
            : ['Understand and practice the concept step-by-step', 'Guess without checking'],
        answer_index: 0,
        hint: (topic.ev && topic.ev[0]) || topic.desc
    };
}

function renderKidsTopicDetail(t) {
    const streamEl = document.getElementById('kids-bento-stream');
    if (!streamEl || !t) return;

    const titleEl = document.getElementById('kids-subject-title');
    const kickerEl = document.getElementById('kids-subject-kicker');
    if (titleEl) titleEl.textContent = t.n;
    if (kickerEl) kickerEl.textContent = `${t.s} ⌄`;

    const done = getKidsProgressSet();
    const isDone = done.has(t.id);
    const rpg = getKidsRpg();
    const checkedArr = Array.isArray(rpg.checkedSkills?.[t.id]) ? rpg.checkedSkills[t.id] : [];
    const pack = kidsAcademyPacks.get(t.id) || {};
    const packCheckpoints = Array.isArray(pack.checkpoints) && pack.checkpoints.length ? pack.checkpoints : null;
    const evList = packCheckpoints
        ? packCheckpoints.map(c => (typeof c === 'string' ? c : c.text))
        : (Array.isArray(t.ev) ? t.ev : []);
    const evCites = packCheckpoints
        ? packCheckpoints.map(c => (typeof c === 'object' && c.cite ? c.cite : 1))
        : evList.map((_, i) => i + 1);
    const cards = Array.isArray(pack.cards) && pack.cards.length
        ? pack.cards
        : [
            ...evList.map((ev, i) => ({
                tag: `CARD ${i + 1}`,
                front: `Can you show or explain: "${ev}"?`,
                back: `${t.desc} — Tip: Try explaining "${ev}" in your own words!`,
                cite: evCites[i] || 1
            })),
            {
                tag: 'CHALLENGE',
                front: t.q || `How would you teach "${t.n}" to a friend?`,
                back: `${t.desc}`,
                cite: 1
            }
        ];
    if (kidsFcIndex >= cards.length) kidsFcIndex = 0;
    const activeCard = cards[kidsFcIndex] || cards[0];
    const defaultQuiz = pack.quiz || parseA2uiSafe('', t);
    const podcastTurns = Array.isArray(pack.podcast) ? pack.podcast : [];

    const showTour = localStorage.getItem('mazzaroth_kids_tour_done') !== '1';
    streamEl.innerHTML = `
        <article class="animate-bento space-y-4">
            ${showTour ? `
                <div id="kids-onboarding-tour" class="rounded-[18px] border p-3 flex flex-wrap items-center justify-between gap-2 text-xs font-mono"
                     style="background: linear-gradient(90deg, rgba(56,189,248,0.14), rgba(245,158,11,0.10)); border-color: var(--accent-secondary);">
                    <span>👋 <strong>Quick Tour:</strong> 1. Pick Subject (top-left) → 2. Tap Skills → 3. Win Gold!</span>
                    <button id="kids-dismiss-tour" class="px-2.5 py-1 rounded-full border font-bold"
                            style="background-color: var(--panel-bg); border-color: var(--border-subtle);">Got it ✓</button>
                </div>
            ` : ''}
            <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b" style="border-color: var(--border-subtle);">
                <div class="text-xs font-mono opacity-80">${escapeHtml(t.s)} · ${escapeHtml(t.d)}</div>
                <div class="flex items-center gap-1.5 shrink-0">
                    ${t.isSourceDoc ? `<button id="kids-gen-pack-btn" class="px-3 py-1 rounded-full border text-xs font-mono font-bold transition-all"
                            style="background-color: var(--panel-bg-subtle); border-color: var(--accent-primary); color: var(--accent-primary);"
                            title="Generate grounded checkpoints, flashcards &amp; quiz with Ecliptic-2B">
                        ✨ Study Pack
                    </button>` : ''}
                    <button id="kids-speak-lesson" class="px-3 py-1 rounded-full border text-xs font-mono font-bold transition-all"
                            style="background-color: var(--panel-bg-subtle); border-color: var(--accent-secondary); color: var(--accent-secondary);"
                            title="Listen to this lesson aloud">
                        🔊 Read Lesson
                    </button>
                    <button id="kids-toggle-done" class="px-3 py-1 rounded-full border text-xs font-mono font-bold transition-all"
                            style="background-color: ${isDone ? '#10b981' : 'var(--contrast-ink)'}; color: ${isDone ? '#03050a' : 'var(--contrast-paper)'}; border-color: var(--panel-border);">
                        ${isDone ? '✓ COMPLETED' : 'MARK COMPLETE'}
                    </button>
                </div>
            </div>

            ${kidsStudioMode === 'learn' ? `
                <div class="rounded-[20px] border p-4 sm:p-5 space-y-4" style="background-color: var(--panel-bg-subtle); border-color: var(--border-subtle);">
                    <div class="space-y-1.5">
                        <div class="text-[11px] font-mono font-bold uppercase" style="color: var(--accent-secondary);">STEP 1 · LEARN &amp; CHECK</div>
                        <h3 class="text-base sm:text-lg font-semibold leading-snug">${escapeHtml(t.n)}</h3>
                        <p class="text-xs sm:text-sm leading-relaxed opacity-90">${escapeHtml(t.desc)}</p>
                    </div>
                    <div class="space-y-2 pt-2 border-t" style="border-color: var(--border-subtle);">
                        <div class="flex items-center justify-between text-[11px] font-mono font-bold uppercase" style="color: var(--accent-primary);">
                            <span>TAP EACH SKILL YOU CAN DO (+5 XP)</span>
                            <span>${checkedArr.length} / ${evList.length}</span>
                        </div>
                        ${evList.map((ev, idx) => {
                            const isChk = checkedArr.includes(idx);
                            const citeN = evCites[idx] || 1;
                            return `<div class="flex items-center gap-1.5">
                                <button data-skill-idx="${idx}" class="flex-1 p-3 rounded-2xl border text-xs sm:text-sm flex items-start gap-2.5 text-left transition-all"
                                    style="background-color: ${isChk ? 'rgba(16,185,129,0.14)' : 'var(--panel-bg)'}; border-color: ${isChk ? '#10b981' : 'var(--border-subtle)'};">
                                    <span class="font-bold shrink-0 text-sm" style="color: ${isChk ? '#10b981' : 'var(--accent-primary)'};">${isChk ? '☑' : '☐'}</span>
                                    <span class="${isChk ? 'line-through opacity-80' : ''}">${escapeHtml(ev)}</span>
                                </button>
                                ${t.isSourceDoc ? `<button data-cite-idx="${citeN}" class="px-2 py-1 rounded-lg border text-[9px] font-mono shrink-0 hover:opacity-100 opacity-80"
                                    style="background-color: var(--panel-bg); border-color: var(--border-subtle); color: var(--accent-secondary);">SRC §${citeN}</button>` : ''}
                            </div>`;
                        }).join('')}
                    </div>
                    <div class="flex justify-end pt-1">
                        <button id="kids-goto-recall" class="px-4 py-2 rounded-full text-xs font-bold transition-all"
                                style="background-color: var(--accent-secondary); color: #03050a;">
                            Ready for Cards →
                        </button>
                    </div>
                </div>
            ` : ''}

            ${kidsStudioMode === 'recall' ? `
                <div class="rounded-[20px] border p-4 sm:p-5 flex flex-col gap-4" style="background-color: var(--panel-bg-subtle); border-color: var(--border-subtle);">
                    <div class="flex items-center justify-between text-xs font-mono">
                        <span class="font-bold uppercase" style="color: var(--accent-secondary);">STEP 2 · TAP CARD TO FLIP</span>
                        <span class="opacity-75">Card ${kidsFcIndex + 1} of ${cards.length}</span>
                    </div>
                    <div id="kids-fc-card" class="kids-fc-scene cursor-pointer min-h-[210px]">
                        <div class="kids-fc-inner ${kidsFcFlipped ? 'is-flipped' : ''}">
                            <div class="kids-fc-face rounded-2xl border p-6 flex flex-col items-center justify-center text-center gap-2"
                                 style="background: linear-gradient(135deg, rgba(245,158,11,0.12), rgba(56,189,248,0.08)); border-color: var(--accent-primary);">
                                <span class="text-[11px] font-mono uppercase tracking-wider" style="color: var(--accent-primary);">${escapeHtml(activeCard.tag)} · TAP TO SEE ANSWER</span>
                                <div class="text-sm sm:text-base font-semibold leading-relaxed">${escapeHtml(activeCard.front)}</div>
                            </div>
                            <div class="kids-fc-face kids-fc-back rounded-2xl border p-6 flex flex-col items-center justify-center text-center gap-2"
                                 style="background: linear-gradient(135deg, rgba(16,185,129,0.16), rgba(20,184,166,0.10)); border-color: #10b981;">
                                <span class="text-[11px] font-mono uppercase tracking-wider text-emerald-400">ANSWER · TAP TO FLIP BACK</span>
                                <div class="text-xs sm:text-sm leading-relaxed">${escapeHtml(activeCard.back)}</div>
                            </div>
                        </div>
                    </div>
                    <div class="flex items-center justify-between font-mono text-xs">
                        <button id="kids-fc-prev" class="px-4 py-1.5 rounded-full border" style="background-color: var(--panel-bg); border-color: var(--border-subtle);">← Previous</button>
                        ${t.isSourceDoc ? `<button data-cite-idx="${activeCard.cite || 1}" class="px-2.5 py-1 rounded-full border text-[10px]" style="background-color: var(--panel-bg); border-color: var(--border-subtle); color: var(--accent-secondary);">SRC §${activeCard.cite || 1}</button>` : ''}
                        <button id="kids-fc-next" class="px-4 py-1.5 rounded-full border" style="background-color: var(--panel-bg); border-color: var(--border-subtle);">Next Card →</button>
                    </div>
                </div>

                <div class="flex justify-end">
                    <button id="kids-goto-quiz" class="px-4 py-2 rounded-full text-xs font-bold transition-all"
                            style="background-color: var(--accent-secondary); color: #03050a;">
                        Step 3: Take Quick Quiz →
                    </button>
                </div>
            ` : ''}

            ${kidsStudioMode === 'quiz' ? `
                <div id="kids-bento-quiz-card" class="rounded-[20px] border p-4 sm:p-5 space-y-3"
                     style="background-color: var(--panel-bg-subtle); border-color: var(--accent-secondary);">
                    <div class="flex items-center justify-between gap-2">
                        <span class="text-[11px] font-mono font-bold uppercase" style="color: var(--accent-secondary);">STEP 3 · QUICK QUIZ (+40 XP &amp; +15 🪙)</span>
                        <button id="kids-ask-a2ui" class="px-3 py-1 rounded-full border text-[10px] font-mono font-bold transition-all"
                                style="background-color: var(--panel-bg); border-color: var(--accent-secondary); color: var(--accent-secondary);">🤖 New AI Question</button>
                    </div>
                    <div id="kids-quiz-body" class="space-y-2.5"></div>
                </div>
            ` : ''}

            ${kidsStudioMode === 'podcast' ? `
                <div class="rounded-[20px] border p-4 sm:p-5 space-y-3"
                     style="background-color: var(--panel-bg-subtle); border-color: var(--accent-primary);">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <div class="text-[11px] font-mono font-bold uppercase" style="color: var(--accent-primary);">STEP 4 · 2-VOICE MICRO-PODCAST (POCKET-TTS)</div>
                            <div class="text-[10px] font-mono opacity-75">Host (Fantine) &amp; Guide (Marius) · Grounded to ${t.isSourceDoc ? 'pinned source' : 'lesson'}</div>
                        </div>
                        <div class="flex items-center gap-1.5">
                            <button id="kids-gen-podcast" class="px-3 py-1.5 rounded-full border text-[10px] font-mono font-bold transition-all"
                                    style="background-color: var(--panel-bg); border-color: var(--accent-primary); color: var(--accent-primary);">
                                ${podcastTurns.length ? '↻ Regenerate' : '🎙 Generate Podcast'}
                            </button>
                            ${podcastTurns.length ? `<button id="kids-play-podcast" class="px-3.5 py-1.5 rounded-full text-[10px] font-mono font-bold transition-all"
                                    style="background-color: ${kidsPodcastPlaying ? '#fb7185' : 'var(--accent-secondary)'}; color: #03050a;">
                                ${kidsPodcastPlaying ? '⏹ Stop' : '▶ Play All'}
                            </button>` : ''}
                        </div>
                    </div>
                    <div id="kids-podcast-transcript" class="space-y-2">
                        ${!podcastTurns.length
                            ? `<div class="p-4 rounded-2xl border text-xs font-mono opacity-75 text-center" style="background-color: var(--panel-bg); border-color: var(--border-subtle);">Click <strong>🎙 Generate Podcast</strong> to create a grounded 6-turn 2-speaker audio overview using Ecliptic-2B + Pocket-TTS.</div>`
                            : podcastTurns.map((tr, i) => {
                                const isActive = kidsPodcastPlaying && kidsPodcastIdx === i;
                                const isHost = tr.speaker !== 'Guide';
                                return `<div class="p-3 rounded-2xl border flex items-start justify-between gap-2 transition-all"
                                             style="background-color: ${isActive ? 'rgba(56,189,248,0.16)' : 'var(--panel-bg)'}; border-color: ${isActive ? 'var(--accent-secondary)' : 'var(--border-subtle)'};">
                                    <div class="space-y-1 min-w-0">
                                        <div class="flex items-center gap-2 text-[10px] font-mono font-bold">
                                            <span style="color: ${isHost ? 'var(--accent-secondary)' : 'var(--accent-primary)'};">${isHost ? '🎤 HOST' : '🧭 GUIDE'}</span>
                                            ${isActive ? '<span class="animate-pulse text-emerald-400">● SPEAKING</span>' : ''}
                                        </div>
                                        <p class="text-xs sm:text-sm leading-relaxed">${escapeHtml(tr.text)}</p>
                                    </div>
                                    <div class="flex flex-col items-end gap-1 shrink-0">
                                        <button data-pod-turn="${i}" class="px-2 py-0.5 rounded-full border text-[10px] font-mono hover:opacity-100 opacity-80"
                                                style="background-color: var(--panel-bg-subtle); border-color: var(--border-subtle);">🔊</button>
                                        <button data-cite-idx="${tr.cite || 1}" class="px-2 py-0.5 rounded-full border text-[9px] font-mono hover:opacity-100 opacity-80"
                                                style="background-color: var(--panel-bg-subtle); border-color: var(--border-subtle); color: var(--accent-secondary);">SRC §${tr.cite || 1}</button>
                                    </div>
                                </div>`;
                            }).join('')}
                    </div>
                </div>
            ` : ''}

            ${kidsTutorTurns.map(turn => `
                <div class="rounded-[20px] border p-4 space-y-2 animate-bento"
                     style="background-color: var(--panel-bg-subtle); border-color: var(--accent-secondary);">
                    <div class="flex items-center justify-between text-[10px] font-mono">
                        <span style="color: var(--accent-secondary);">HELPER ANSWER</span>
                        <span class="opacity-70">${escapeHtml(turn.prompt)}</span>
                    </div>
                    <div id="${turn.id}" class="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap">${escapeHtml(turn.answer || (turn.loading ? 'Thinking...' : ''))}</div>
                </div>
            `).join('')}
        </article>
    `;

    streamEl.querySelector('#kids-gen-pack-btn')?.addEventListener('click', async (e) => {
        const btn = e.currentTarget;
        btn.disabled = true;
        btn.textContent = '⏳ Building Pack...';
        await generateAcademyStudyPack(t);
    });
    streamEl.querySelector('#kids-gen-podcast')?.addEventListener('click', async (e) => {
        const btn = e.currentTarget;
        btn.disabled = true;
        btn.textContent = '⏳ Scripting...';
        await generateKidsPodcast(t);
    });
    streamEl.querySelector('#kids-play-podcast')?.addEventListener('click', () => {
        if (kidsPodcastPlaying) {
            stopKidsPodcast();
            renderKidsTopicDetail(t);
        } else {
            playKidsPodcast(podcastTurns, t);
        }
    });
    streamEl.querySelectorAll('[data-pod-turn]').forEach(btn => {
        btn.addEventListener('click', () => {
            const tr = podcastTurns[parseInt(btn.dataset.podTurn, 10)];
            if (!tr) return;
            const voice = tr.speaker === 'Guide' ? 'marius' : 'fantine';
            speakOfflineText(tr.text, getActiveLang() === 'ja' ? null : voice);
        });
    });
    streamEl.querySelectorAll('[data-cite-idx]').forEach(btn => {
        btn.addEventListener('click', () => showAcademyEvidence(t, btn.dataset.citeIdx));
    });
    streamEl.querySelector('#kids-speak-lesson')?.addEventListener('click', () => {
        speakOfflineText(`${t.n}. ${t.desc}`);
    });
    streamEl.querySelector('#kids-dismiss-tour')?.addEventListener('click', () => {
        localStorage.setItem('mazzaroth_kids_tour_done', '1');
        streamEl.querySelector('#kids-onboarding-tour')?.remove();
    });
    streamEl.querySelector('#kids-goto-recall')?.addEventListener('click', () => {
        kidsStudioMode = 'recall';
        updateKidsRailActive();
        renderKidsTopicDetail(t);
    });
    streamEl.querySelector('#kids-goto-quiz')?.addEventListener('click', () => {
        kidsStudioMode = 'quiz';
        updateKidsRailActive();
        renderKidsTopicDetail(t);
    });

    streamEl.querySelectorAll('[data-skill-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
            const idx = parseInt(btn.dataset.skillIdx, 10);
            const curr = getKidsRpg();
            curr.checkedSkills = curr.checkedSkills || {};
            const arr = new Set(Array.isArray(curr.checkedSkills[t.id]) ? curr.checkedSkills[t.id] : []);
            if (arr.has(idx)) {
                arr.delete(idx);
                curr.checkedSkills[t.id] = [...arr];
                saveKidsRpg(curr);
            } else {
                arr.add(idx);
                curr.checkedSkills[t.id] = [...arr];
                saveKidsRpg(curr);
                awardKidsRpg(5, 2);
                playHarmonicChime([523.25, 659.25]);
            }
            updateKidsBottomDock();
            renderKidsTopicDetail(t);
            renderZoneBlueBento('kids', null);
        });
    });

    streamEl.querySelector('#kids-fc-card')?.addEventListener('click', () => {
        kidsFcFlipped = !kidsFcFlipped;
        streamEl.querySelector('.kids-fc-inner')?.classList.toggle('is-flipped', kidsFcFlipped);
    });
    streamEl.querySelector('#kids-fc-prev')?.addEventListener('click', () => {
        kidsFcIndex = (kidsFcIndex - 1 + cards.length) % cards.length;
        kidsFcFlipped = false;
        renderKidsTopicDetail(t);
    });
    streamEl.querySelector('#kids-fc-next')?.addEventListener('click', () => {
        kidsFcIndex = (kidsFcIndex + 1) % cards.length;
        kidsFcFlipped = false;
        renderKidsTopicDetail(t);
    });

    streamEl.querySelector('#kids-toggle-done')?.addEventListener('click', () => {
        const set = getKidsProgressSet();
        if (set.has(t.id)) {
            set.delete(t.id);
        } else {
            set.add(t.id);
            awardKidsRpg(25, 10, t.id, null);
            playHarmonicChime([523.25, 659.25, 783.99]);
        }
        saveKidsProgressSet(set);
        renderDailyQuestBanner();
        updateKidsBottomDock();
        renderKidsTopicDetail(t);
        renderKidsTopics();
        renderZoneBlueBento('kids', null);
    });

    streamEl.querySelectorAll('[data-kids-chip]').forEach(btn => {
        btn.addEventListener('click', () => handleKidsTutorPrompt(btn.dataset.kidsChip));
    });

    const mountQuizCard = (card) => {
        const qBody = streamEl.querySelector('#kids-quiz-body');
        if (!qBody) return;
        qBody.innerHTML = `
            <p class="text-xs opacity-90">${escapeHtml(card.explanation)}</p>
            <div class="font-semibold text-xs sm:text-sm pt-0.5">${escapeHtml(card.question)}</div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1" id="a2ui-choices">
                ${card.choices.map((ch, idx) => `<button data-a2ui-idx="${idx}" class="p-3 rounded-2xl border text-left text-xs transition-all flex items-start gap-2 hover:opacity-95" style="background-color: var(--panel-bg); border-color: var(--border-subtle);"><span class="font-mono opacity-60">${String.fromCharCode(65 + idx)}</span><span>${escapeHtml(ch)}</span></button>`).join('')}
            </div>
            <div id="a2ui-feedback" class="text-xs font-mono hidden pt-1"></div>
        `;
        qBody.querySelectorAll('[data-a2ui-idx]').forEach(btn => {
            btn.addEventListener('click', () => {
                const picked = parseInt(btn.dataset.a2uiIdx, 10);
                const fb = qBody.querySelector('#a2ui-feedback');
                if (!fb) return;
                fb.classList.remove('hidden');
                if (picked === card.answer_index) {
                    btn.style.borderColor = '#10b981';
                    btn.style.backgroundColor = 'rgba(16,185,129,0.18)';
                    awardKidsRpg(40, 15, t.id, null);
                    const set = getKidsProgressSet();
                    set.add(t.id);
                    saveKidsProgressSet(set);
                    playHarmonicChime([523.25, 659.25, 783.99]);
                    fb.style.color = '#10b981';
                    fb.textContent = '✓ Awesome! +40 XP & +15 🪙 earned!';
                    renderDailyQuestBanner();
                    updateKidsBottomDock();
                    renderKidsTopics();
                    renderZoneBlueBento('kids', null);
                } else {
                    btn.style.borderColor = '#fb7185';
                    awardKidsRpg(5, 0, null, t.id);
                    fb.style.color = '#fbbf24';
                    fb.textContent = `Hint: ${card.hint} (Added to 🎯 Weak Areas for practice!)`;
                    updateKidsBottomDock();
                    renderKidsSubjects();
                    renderKidsTopics();
                    renderZoneBlueBento('kids', null);
                }
            });
        });
    };

    mountQuizCard(defaultQuiz);
    streamEl.querySelector('#kids-ask-a2ui')?.addEventListener('click', async () => {
        const qBody = streamEl.querySelector('#kids-quiz-body');
        if (!qBody) return;
        qBody.innerHTML = '<div class="text-xs font-mono animate-pulse" style="color: var(--accent-secondary);">🤖 Generating A2UI interactive lesson card...</div>';
        const prompt = `Create a kid-friendly 1-question multiple-choice quiz for topic "${t.n}" (${t.s}: ${t.desc}). Reply ONLY with valid JSON: {"explanation":"2 short sentences","question":"1 simple question","choices":["option A","option B","option C"],"answer_index":0,"hint":"1 short hint"}`;
        let raw = '';
        try {
            await askStream(prompt, {
                worker: 'coordinator',
                lang: getActiveLang(),
                onToken: (tok) => { raw += tok; },
                onDone: () => {}
            });
        } catch (e) {}
        mountQuizCard(parseA2uiSafe(raw, t));
    });
}

/* ========================================================================= */
/* 8. SECTION-SPECIFIC ZONE BLUE BENTO PANELS                                */
/* ========================================================================= */
let kidsLockActive = false;

export function renderZoneBlueBento(section, openReaderFn) {
    const bento = document.getElementById('zone-blue-section-bento');
    if (!bento) return;

    if (section === 'map') {
        const eras = [
            { id: '100', label: '100 AD', note: 'Roman Empire & Silk Road peak' },
            { id: '500', label: '500 AD', note: 'Byzantine & Justinianic era' },
            { id: '1500', label: '1500 AD', note: 'Age of Sail & Columbian Exchange' },
            { id: '1700', label: '1700', note: 'Global Maritime Empires' },
            { id: '1815', label: '1815', note: 'Post-Napoleonic & Cholera routes' },
            { id: '1914', label: '1914', note: 'WWI Alliances & 1918 H1N1' },
            { id: '1945', label: '1945', note: 'Post-WWII & Cold War blocs' },
            { id: 'MODERN', label: 'MODERN', note: 'Sovereign Nations & Vault Coverage' }
        ];
        const pins = getSavedMapPins();
        bento.innerHTML = `
            <div class="flex items-center justify-between border-b pb-2" style="border-color: var(--border-subtle);">
                <span class="font-bold text-xs tracking-wider">MAP EPOCHS &amp; WAYPOINTS</span>
                ${openReaderFn ? `<button id="bento-open-reader" class="text-[10px] font-mono px-2 py-0.5 rounded border" style="border-color: var(--border-subtle); color: var(--accent-secondary);">INDEX</button>` : ''}
            </div>
            <div class="space-y-1.5">
                <div class="text-[10px] font-mono uppercase" style="color: var(--text-muted);">HISTORICAL EPOCH</div>
                <div class="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
                    ${eras.map(e => {
                        const act = currentHistoricalEra === e.id;
                        return `<button data-bento-era="${e.id}" class="p-2 rounded-lg border text-left transition-all"
                            style="background-color: ${act ? 'var(--contrast-ink)' : 'var(--panel-bg-subtle)'}; color: ${act ? 'var(--contrast-paper)' : 'var(--text-main)'}; border-color: ${act ? 'var(--panel-border)' : 'var(--border-subtle)'};">
                            <div class="font-bold">${e.label}</div>
                            <div class="text-[9px] opacity-80 truncate">${e.note}</div>
                        </button>`;
                    }).join('')}
                </div>
            </div>
            <div class="space-y-1.5 pt-2 border-t" style="border-color: var(--border-subtle);">
                <div class="text-[10px] font-mono uppercase" style="color: var(--text-muted);">SAVED WAYPOINT PINS (${pins.length})</div>
                ${pins.length === 0
                    ? '<div class="text-[11px] font-mono opacity-65">Use 📌 PIN in Offline Street Map to bookmark water, shelter, or camp coordinates.</div>'
                    : pins.map((p, idx) => `
                        <div class="flex items-center justify-between gap-2 p-2 rounded-lg border font-mono text-[10px]" style="background-color: var(--panel-bg-subtle); border-color: var(--border-subtle);">
                            <button data-fly-pin="${idx}" class="text-left flex-1 truncate hover:underline">📌 ${escapeHtml(p.name)} (${p.lat.toFixed(2)}°, ${p.lon.toFixed(2)}°)</button>
                            <button data-del-pin="${idx}" class="opacity-60 hover:opacity-100">✕</button>
                        </div>`).join('')}
            </div>
        `;
        bento.querySelectorAll('[data-bento-era]').forEach(btn => {
            btn.addEventListener('click', () => {
                setHistoricalEra(btn.dataset.bentoEra);
                renderZoneBlueBento('map', openReaderFn);
            });
        });
        bento.querySelectorAll('[data-fly-pin]').forEach(btn => {
            btn.addEventListener('click', () => {
                const p = pins[parseInt(btn.dataset.flyPin, 10)];
                if (p && maplibreInstance) {
                    setMapMode('OFFLINE');
                    maplibreInstance.flyTo({ center: [p.lon, p.lat], zoom: 13, duration: 800 });
                }
            });
        });
        bento.querySelectorAll('[data-del-pin]').forEach(btn => {
            btn.addEventListener('click', () => {
                const next = getSavedMapPins();
                next.splice(parseInt(btn.dataset.delPin, 10), 1);
                saveMapPins(next);
                updateSavedPinsGeoJSON();
                renderZoneBlueBento('map', openReaderFn);
            });
        });
        bento.querySelector('#bento-open-reader')?.addEventListener('click', () => openReaderFn && openReaderFn());
    } else if (section === 'constellations') {
        bento.innerHTML = `
            <div class="flex items-center justify-between border-b pb-2" style="border-color: var(--border-subtle);">
                <span class="font-bold text-xs tracking-wider">CELESTIAL NAVIGATION GUIDE</span>
                ${openReaderFn ? `<button id="bento-open-reader" class="text-[10px] font-mono px-2 py-0.5 rounded border" style="border-color: var(--border-subtle); color: var(--accent-secondary);">INDEX</button>` : ''}
            </div>
            <div class="p-3 rounded-xl border space-y-1.5 font-mono text-xs" style="background-color: var(--panel-bg-subtle); border-color: var(--border-subtle);">
                <div class="font-bold text-amber-400">★ POLARIS TRUE NORTH</div>
                <div class="text-[11px] opacity-85">Follow the two pointer stars of Ursa Major (Dubhe &amp; Merak) 5× to Polaris. Its altitude above the horizon equals your Northern Latitude (±0.7°).</div>
            </div>
            <div class="p-3 rounded-xl border space-y-1.5 font-mono text-xs" style="background-color: var(--panel-bg-subtle); border-color: var(--border-subtle);">
                <div class="font-bold text-sky-400">✦ ORION EAST-WEST LINE</div>
                <div class="text-[11px] opacity-85">Mintaka (westernmost star of Orion's Belt) rises within 0.5° of due East and sets due West from both hemispheres.</div>
            </div>
            <div class="text-[11px] font-mono opacity-75">Click any star or constellation on the dome to open its full astronomical handbook entry.</div>
        `;
        bento.querySelector('#bento-open-reader')?.addEventListener('click', () => openReaderFn && openReaderFn());
    } else if (section === 'kids') {
        const done = getKidsProgressSet();
        const rpg = getKidsRpg();
        const count = done.size;
        const total = kidsTopics ? kidsTopics.length : 1912;
        const level = Math.floor(rpg.xp / 100) + 1;
        const xpInLvl = rpg.xp % 100;
        const ranks = ['Seedling', 'Explorer', 'Pathfinder', 'Scholar', 'Sage', 'Master'];
        const rankName = ranks[Math.min(ranks.length - 1, level - 1)];
        const badges = [
            { name: 'First Spark', req: 1, icon: '🌟' },
            { name: 'Curious Explorer', req: 5, icon: '🧭' },
            { name: 'Knowledge Builder', req: 15, icon: '🏅' },
            { name: 'Academy Scholar', req: 50, icon: '🎓' }
        ];
        const equippedItem = KIDS_SHOP_ITEMS.find(i => i.id === rpg.equippedBadge);
        const emblemIcon = equippedItem ? equippedItem.icon : '🌱';
        const activeTopic = (kidsTopics && kidsTopics.find(t => t.id === kidsSelectedId)) || (kidsTopics && kidsTopics[0]) || null;
        const checkedCnt = activeTopic && Array.isArray(rpg.checkedSkills?.[activeTopic.id]) ? rpg.checkedSkills[activeTopic.id].length : 0;
        const totalEv = activeTopic && Array.isArray(activeTopic.ev) && activeTopic.ev.length ? activeTopic.ev.length : 1;
        const nodePct = activeTopic ? (done.has(activeTopic.id) ? 100 : Math.round((checkedCnt / totalEv) * 100)) : 0;
        const masteryPct = total > 0 ? Math.max(0, Math.min(100, Math.round((count / total) * 100))) : 0;
        const arcLen = 251.2;
        const arcOffset = (arcLen - (arcLen * masteryPct) / 100).toFixed(1);
        const dueIds = getDueReviewIds(rpg);

        bento.innerHTML = `
            <div class="flex items-center justify-between border-b pb-2" style="border-color: var(--border-subtle);">
                <span class="font-bold text-xs tracking-wider">${emblemIcon} LVL ${level} ${rankName.toUpperCase()} · 🛡️ ${rpg.shields || 0}</span>
                <div class="flex items-center gap-1.5">
                    <button id="btn-kids-shop-toggle" class="text-[10px] font-mono px-2 py-1 rounded-full border font-bold"
                            style="background-color: ${kidsShopOpen ? 'var(--accent-primary)' : 'var(--panel-bg-subtle)'}; color: ${kidsShopOpen ? '#03050a' : 'var(--text-main)'}; border-color: var(--border-subtle);">
                        🛒 ${rpg.gold}
                    </button>
                    <button id="btn-kids-lock" class="text-[10px] font-mono px-2 py-1 rounded-full border font-bold"
                            style="background-color: ${kidsLockActive ? '#10b981' : 'var(--panel-bg-subtle)'}; color: ${kidsLockActive ? '#03050a' : 'var(--text-main)'}; border-color: var(--panel-border);">
                        ${kidsLockActive ? '🔒 LOCKED' : '🔓 LOCK'}
                    </button>
                </div>
            </div>

            ${kidsShopOpen ? `
                <div class="space-y-1.5">
                    <div class="flex items-center justify-between text-[10px] font-mono uppercase" style="color: var(--text-muted);">
                        <span>🛒 EXPLORER EMBLEM SHOP</span>
                        <span class="text-amber-400">🪙 ${rpg.gold} GOLD</span>
                    </div>
                    <div class="grid grid-cols-1 gap-1.5 font-mono text-[10px]">
                        ${KIDS_SHOP_ITEMS.map(item => {
                            const owned = rpg.unlockedBadges.includes(item.id);
                            const equipped = rpg.equippedBadge === item.id;
                            const canBuy = !owned && rpg.gold >= item.cost;
                            return `<button data-shop-id="${item.id}" class="p-2 rounded-2xl border flex items-center justify-between transition-all text-left"
                                style="background-color: ${equipped ? 'rgba(16,185,129,0.16)' : 'var(--panel-bg-subtle)'}; border-color: ${equipped ? '#10b981' : (owned ? 'var(--accent-secondary)' : 'var(--border-subtle)')}; opacity: ${(owned || canBuy) ? 1 : 0.6};">
                                <span><span class="text-sm mr-1.5">${item.icon}</span><strong>${item.name}</strong></span>
                                <span class="font-bold" style="color: ${equipped ? '#10b981' : (owned ? 'var(--accent-secondary)' : '#fbbf24')};">
                                    ${equipped ? 'EQUIPPED' : (owned ? 'EQUIP' : `🪙 ${item.cost}`)}
                                </span>
                            </button>`;
                        }).join('')}
                    </div>
                </div>
            ` : `
                <!-- RIGHT CARD 1: Lesson Switcher -->
                <div class="rounded-[20px] border p-3.5 space-y-2.5" style="background-color: var(--panel-bg-subtle); border-color: var(--border-subtle);">
                    <div class="flex items-center justify-between gap-2 font-mono text-[10px]">
                        <span class="opacity-70 truncate">${escapeHtml(activeTopic ? activeTopic.s : 'ACADEMY')}</span>
                        <span class="font-bold" style="color: var(--accent-secondary);">${nodePct}%</span>
                    </div>
                    <div class="flex items-center justify-between gap-2">
                        <button id="bento-topic-prev" title="Previous Lesson" class="w-7 h-7 rounded-full border flex items-center justify-center text-xs shrink-0" style="background-color: var(--panel-bg); border-color: var(--border-subtle);">‹</button>
                        <div class="flex-1 min-w-0 text-center">
                            <div class="text-xs font-semibold truncate">${escapeHtml(activeTopic ? activeTopic.n : 'Select Lesson')}</div>
                            <div class="mt-1.5 w-full h-1.5 rounded-full overflow-hidden" style="background-color: var(--panel-bg);">
                                <div class="h-full rounded-full transition-all" style="width: ${nodePct}%; background-color: var(--accent-secondary);"></div>
                            </div>
                        </div>
                        <button id="bento-topic-next" title="Next Lesson" class="w-7 h-7 rounded-full border flex items-center justify-center text-xs shrink-0" style="background-color: var(--panel-bg); border-color: var(--border-subtle);">›</button>
                    </div>
                    <button id="bento-browse-topics" class="w-full py-1.5 px-3 rounded-full border text-[11px] font-medium flex items-center justify-center gap-1.5 transition-all"
                            style="background-color: var(--panel-bg); border-color: var(--border-subtle);">
                        <span>📚</span><span>Browse All Lessons</span>
                    </button>
                </div>

                <!-- RIGHT CARD 2: Overall Mastery Semi-Circular SVG Arc Gauge + DeepTutor Weak Review -->
                <div class="rounded-[20px] border p-3.5 flex flex-col items-center gap-1.5" style="background-color: var(--panel-bg-subtle); border-color: var(--border-subtle);">
                    <div class="w-full flex items-center justify-between text-[11px]">
                        <span class="font-medium">Progress</span>
                        <span class="text-[10px] font-mono opacity-70">${count} / ${total} done</span>
                    </div>
                    <div class="relative flex flex-col items-center justify-center my-1">
                        <svg viewBox="0 0 200 108" class="w-36 h-20 overflow-visible">
                            <path d="M 20 96 A 80 80 0 0 1 180 96" fill="none" stroke="rgba(148,163,184,0.18)" stroke-width="9" stroke-linecap="round"/>
                            <path d="M 20 96 A 80 80 0 0 1 180 96" fill="none" stroke="var(--accent-secondary)" stroke-width="9" stroke-linecap="round"
                                  stroke-dasharray="251.2" stroke-dashoffset="${arcOffset}" class="transition-all duration-500"/>
                        </svg>
                        <div class="absolute bottom-1 flex items-baseline gap-0.5">
                            <span class="text-xl font-semibold font-mono leading-none">${masteryPct}</span>
                            <span class="text-[10px] font-mono" style="color: var(--accent-secondary);">%</span>
                        </div>
                    </div>
                    ${rpg.weakIds.length > 0 ? `
                        <button id="bento-review-weak" class="w-full py-1.5 px-3 rounded-full border text-[10px] font-mono font-bold transition-all"
                                style="background-color: rgba(244,63,94,0.12); border-color: #fb7185; color: #fb7185;">
                            🎯 Review Weak Topic (${rpg.weakIds.length})
                        </button>
                    ` : ''}
                    ${dueIds.length > 0 ? `
                        <button id="bento-review-due" class="w-full py-1.5 px-3 rounded-full border text-[10px] font-mono font-bold transition-all"
                                style="background-color: rgba(56,189,248,0.12); border-color: var(--accent-secondary); color: var(--accent-secondary);">
                            🔁 SM-2 Due Review (${dueIds.length})
                        </button>
                    ` : ''}
                </div>
            `}
        `;

        bento.querySelector('#btn-kids-shop-toggle')?.addEventListener('click', () => {
            kidsShopOpen = !kidsShopOpen;
            updateKidsRailActive();
            renderZoneBlueBento('kids', openReaderFn);
        });
        bento.querySelector('#bento-topic-prev')?.addEventListener('click', () => cycleKidsTopic(-1));
        bento.querySelector('#bento-topic-next')?.addEventListener('click', () => cycleKidsTopic(1));
        bento.querySelector('#bento-browse-topics')?.addEventListener('click', openKidsCurriculumModal);
        bento.querySelector('#bento-review-weak')?.addEventListener('click', () => {
            const weakId = rpg.weakIds[0];
            const weakTopic = kidsTopics && kidsTopics.find(t => t.id === weakId);
            if (weakTopic) {
                kidsSelectedId = weakTopic.id;
                kidsStudioMode = 'quiz';
                kidsTutorTurns = [];
                updateKidsRailActive();
                renderKidsTopics();
                renderKidsTopicDetail(weakTopic);
                renderZoneBlueBento('kids', openReaderFn);
            }
        });
        bento.querySelector('#bento-review-due')?.addEventListener('click', () => {
            const dueId = dueIds[0];
            const dueTopic = kidsTopics && kidsTopics.find(t => t.id === dueId);
            if (dueTopic) {
                kidsSelectedId = dueTopic.id;
                kidsStudioMode = 'recall';
                kidsTutorTurns = [];
                updateKidsRailActive();
                renderKidsTopics();
                renderKidsTopicDetail(dueTopic);
                renderZoneBlueBento('kids', openReaderFn);
            }
        });
        bento.querySelectorAll('[data-shop-id]').forEach(btn => {
            btn.addEventListener('click', () => {
                const item = KIDS_SHOP_ITEMS.find(i => i.id === btn.dataset.shopId);
                if (!item) return;
                const curr = getKidsRpg();
                if (curr.unlockedBadges.includes(item.id)) {
                    curr.equippedBadge = (curr.equippedBadge === item.id) ? '' : item.id;
                    saveKidsRpg(curr);
                    renderZoneBlueBento('kids', openReaderFn);
                } else if (curr.gold >= item.cost) {
                    curr.gold -= item.cost;
                    curr.unlockedBadges = [...curr.unlockedBadges, item.id];
                    curr.equippedBadge = item.id;
                    saveKidsRpg(curr);
                    playHarmonicChime([523.25, 659.25, 783.99, 1046.5]);
                    updateKidsBottomDock();
                    renderZoneBlueBento('kids', openReaderFn);
                }
            });
        });
        bento.querySelector('#btn-kids-lock')?.addEventListener('click', () => {
            kidsLockActive = !kidsLockActive;
            document.querySelectorAll('.nav-deck-item').forEach(c => {
                if (c.getAttribute('data-view') !== 'kids') c.classList.toggle('hidden', kidsLockActive);
            });
            document.getElementById('kiosk-lock-btn')?.classList.toggle('hidden', kidsLockActive);
            renderZoneBlueBento('kids', openReaderFn);
        });
    }
}

window.__MAZZAROTH_CONSTELLATIONS = CONSTELLATIONS_CATALOG;






