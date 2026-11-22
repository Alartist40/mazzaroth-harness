// MAZZAROTH 3D/2.5D Volumetric Spiral Galaxy Engine
// 1,105 DB Nodes + Camera-Facing Billboard Sprites + Dense Luminous Center + Zero Flat Strands + Closest Star Raycast
import { getGalaxy, search } from './api.js';

export let HERO_STARS=1105; // /api/search integrated

let scene, camera, renderer, controls;
let galaxyGroup, pointsMesh, starsMesh, coreMesh, linesMesh, axonMesh, pulseMesh, zigzagMesh, ringMesh;
let gCanvas = null;

let allGalaxyNodes = [];
let interactiveStars = [];
let galaxyLinks = [];
let neuralEdges = [];
let neuralPulses = [];
let travelingPaths = [];
let dbVizMode = 'galaxy'; // 'galaxy' | 'neurons'
let activeNeuronSpace = null; // null | 'bible' | 'medical' | 'survival' | 'literature' | 'cognitive'
let selectedNode = null;
let hoveredNode = null;

let densitySetting = 'high';
let showSynapseLines = true;
let activeDomain = 'ALL';

let onSelectNodeCallback = null;
let isDragging = false;
let animFrameId = null;

let isGenesisIgnited = false;
let genesisProgress = 0; // 0 to 1 expansion interpolation
let isPresentationTour = false;
let presentationAngle = 0;

const NUM_ARMS = 5;
const MAX_GALAXY_RADIUS = 480;
const CORE_RADIUS = 26;

export function initGalaxy(canvas, onSelectNode) {
    gCanvas = canvas;
    onSelectNodeCallback = onSelectNode;

    initThree();
    setupCanvasEvents();
    setupGenesisCosmicIgnition();
    setupVizModeButtons();
    loadGalaxyData();
    startAnimationLoop();
}

function setupVizModeButtons() {
    const gBtn = document.getElementById('btn-db-viz-galaxy');
    const nBtn = document.getElementById('btn-db-viz-neurons');
    if (gBtn) gBtn.addEventListener('click', () => setDatabaseVizMode('galaxy'));
    if (nBtn) nBtn.addEventListener('click', () => setDatabaseVizMode('neurons'));
}

export function setupGenesisCosmicIgnition() {
    const veil = document.getElementById('galaxy-genesis-veil');
    const flash = document.getElementById('genesis-flash');
    if (!veil) {
        isGenesisIgnited = true;
        genesisProgress = 1;
        return;
    }

    veil.addEventListener('click', () => {
        if (isGenesisIgnited) return;
        isGenesisIgnited = true;

        if (flash) {
            flash.style.opacity = '1';
            setTimeout(() => {
                flash.style.opacity = '0';
            }, 300);
        }

        veil.style.opacity = '0';
        veil.style.pointerEvents = 'none';
        setTimeout(() => {
            veil.classList.add('hidden');
        }, 1100);

        // Animate expansion from 0 to 1 over 2.4 seconds with cubic ease-out
        const startTime = performance.now();
        const duration = 2400;

        function stepExpansion(now) {
            const elapsed = now - startTime;
            const t = Math.min(1.0, elapsed / duration);
            // Cubic ease out
            genesisProgress = 1 - Math.pow(1 - t, 3);
            if (galaxyGroup) {
                galaxyGroup.scale.set(genesisProgress, genesisProgress, genesisProgress);
            }
            if (t < 1.0) {
                requestAnimationFrame(stepExpansion);
            } else {
                genesisProgress = 1.0;
                if (galaxyGroup) galaxyGroup.scale.set(1, 1, 1);
            }
        }
        requestAnimationFrame(stepExpansion);
    });
}

function getThemeInfo() {
    const theme = document.documentElement.getAttribute('data-theme') || 'midnight-gold';
    const isLight = theme === 'technical-paper' || theme === 'light';
    const rootStyle = getComputedStyle(document.documentElement);
    const bgStr = rootStyle.getPropertyValue('--bg-canvas').trim() || (isLight ? '#dce1e6' : '#07111e');
    const accentPrimary = rootStyle.getPropertyValue('--accent-primary').trim() || '#f59e0b';
    const accentSecondary = rootStyle.getPropertyValue('--accent-secondary').trim() || '#38bdf8';
    const particleRgb = rootStyle.getPropertyValue('--particle-rgb').trim() || (isLight ? '11, 13, 17' : '147, 180, 222');
    const coreStroke = rootStyle.getPropertyValue('--core-disc-stroke').trim() || accentPrimary;

    const parseColor = (str, fallback = 0xffffff) => {
        try {
            if (str.startsWith('#')) return parseInt(str.slice(1), 16);
            const rgbMatch = str.match(/(\d+),\s*(\d+),\s*(\d+)/);
            if (rgbMatch) {
                return (parseInt(rgbMatch[1]) << 16) | (parseInt(rgbMatch[2]) << 8) | parseInt(rgbMatch[3]);
            }
        } catch (e) {}
        return fallback;
    };

    return {
        theme,
        isDark: !isLight,
        bgColor: parseColor(bgStr, isLight ? 0xdce1e6 : 0x07111e),
        accentPrimary: parseColor(accentPrimary, 0xf59e0b),
        accentSecondary: parseColor(accentSecondary, 0x38bdf8),
        particleColor: parseColor(`rgb(${particleRgb})`, isLight ? 0x14171d : 0x93b4de),
        coreColor: parseColor(coreStroke, isLight ? 0x0b0d11 : 0xf59e0b)
    };
}

function initThree() {
    if (!gCanvas || typeof THREE === 'undefined') return;

    const rect = gCanvas.getBoundingClientRect();
    const w = rect.width || window.innerWidth * 0.6;
    const h = rect.height || window.innerHeight * 0.8;

    const themeInfo = getThemeInfo();

    scene = new THREE.Scene();
    scene.background = new THREE.Color(themeInfo.bgColor);

    camera = new THREE.PerspectiveCamera(46, w / h, 1, 10000);
    camera.position.set(0, 380, 500);

    renderer = new THREE.WebGLRenderer({ canvas: gCanvas, antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);

    if (THREE.OrbitControls) {
        controls = new THREE.OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.06;
        controls.maxDistance = 2200;
        controls.minDistance = 40;
        controls.autoRotate = true;
        controls.autoRotateSpeed = 0.4;
        controls.target.set(0, 0, 0);

        controls.addEventListener('start', () => { isDragging = true; });
        controls.addEventListener('end', () => { isDragging = false; });
    }

    galaxyGroup = new THREE.Group();
    const veil = document.getElementById('galaxy-genesis-veil');
    if (veil && !isGenesisIgnited) {
        galaxyGroup.scale.set(0.001, 0.001, 0.001);
    }
    scene.add(galaxyGroup);

    buildCore();
    buildParticleDisc();
}

function createGlowTexture(isSparkle = false) {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');

    if (isSparkle) {
        const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
        grad.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
        grad.addColorStop(0.2, 'rgba(255, 255, 255, 0.85)');
        grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.25)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 64, 64);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.beginPath();
        ctx.moveTo(32, 2);
        ctx.quadraticCurveTo(32, 32, 62, 32);
        ctx.quadraticCurveTo(32, 32, 32, 62);
        ctx.quadraticCurveTo(32, 32, 2, 32);
        ctx.quadraticCurveTo(32, 32, 32, 2);
        ctx.fill();
    } else {
        const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        grad.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
        grad.addColorStop(0.2, 'rgba(255, 255, 255, 0.85)');
        grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.3)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 64, 64);
    }

    const tex = new THREE.CanvasTexture(canvas);
    return tex;
}

function createRingTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 64, 64);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(32, 32, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 1.0)';
    ctx.beginPath();
    ctx.arc(32, 32, 5.5, 0, Math.PI * 2);
    ctx.fill();
    return new THREE.CanvasTexture(canvas);
}

const NEURON_PALETTE = [
    0xfb7185, // Coral Rose
    0xfb923c, // Warm Amber
    0xfacc15, // Golden Yellow
    0x34d399, // Emerald Mint
    0x22d3ee, // Electric Cyan
    0x60a5fa, // Sky Azure
    0xc084fc  // Orchid Violet
];

function getNeuronColorObj(node, isDark) {
    if (!isDark) return getDomainColorObj(node.domain, false);
    const key = String(node.doc_id || node.category || node.id || '');
    let h = 0;
    for (let i = 0; i < key.length; i++) {
        h = ((h << 5) - h + key.charCodeAt(i)) | 0;
    }
    return new THREE.Color(NEURON_PALETTE[Math.abs(h) % NEURON_PALETTE.length]);
}

function disposeMesh(obj) {
    if (!obj) return;
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
        if (Array.isArray(obj.material)) {
            obj.material.forEach(m => {
                if (m.map) m.map.dispose();
                m.dispose();
            });
        } else {
            if (obj.material.map) obj.material.map.dispose();
            obj.material.dispose();
        }
    }
}

function buildCore() {
    if (coreMesh) {
        galaxyGroup.remove(coreMesh);
        disposeMesh(coreMesh);
        coreMesh = null;
    }

    const themeInfo = getThemeInfo();
    const coreColor = themeInfo.coreColor;

    // Smooth central nucleus sphere without ring
    const coreGeo = new THREE.SphereGeometry(12, 32, 32);
    const coreMat = new THREE.MeshBasicMaterial({ color: coreColor });
    coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.userData = { id: "NEXUS-0", name: "Prime Core Nexus", isCore: true };
    galaxyGroup.add(coreMesh);
}

function buildParticleDisc() {
    if (pointsMesh) {
        galaxyGroup.remove(pointsMesh);
        disposeMesh(pointsMesh);
        pointsMesh = null;
    }

    const count = densitySetting === 'high' ? 16000 : (densitySetting === 'med' ? 9000 : 4500);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const themeInfo = getThemeInfo();

    const baseColor = new THREE.Color(themeInfo.particleColor);
    const coreColor = new THREE.Color(themeInfo.accentPrimary);

    for (let i = 0; i < count; i++) {
        // High central density bias
        const bias = Math.pow(Math.random(), 3.0);
        const r = CORE_RADIUS + 2 + bias * MAX_GALAXY_RADIUS;

        const arm = i % NUM_ARMS;
        const baseAngle = (arm * Math.PI * 2) / NUM_ARMS;
        const twist = (r / MAX_GALAXY_RADIUS) * Math.PI * 4.4;
        const noiseAngle = (Math.random() - 0.5) * (0.28 + bias * 1.4);
        const noiseR = (Math.random() - 0.5) * (bias * 30);

        const theta = baseAngle + twist + noiseAngle;
        const finalR = r + noiseR;

        const x = Math.cos(theta) * finalR;
        // Natural spheroidal bulge at center decaying gracefully into thin disk
        const y = (Math.random() - 0.5) * (24 + (1.0 - bias) * 38);
        const z = Math.sin(theta) * finalR;

        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z;

        const c = baseColor.clone().lerp(coreColor, 1.0 - bias);
        colors[i * 3] = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
        size: 3.4,
        vertexColors: true,
        map: createGlowTexture(false),
        transparent: true,
        opacity: themeInfo.isDark ? 0.9 : 0.8,
        blending: themeInfo.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
        depthWrite: false
    });

    pointsMesh = new THREE.Points(geo, mat);
    galaxyGroup.add(pointsMesh);
}

export async function loadGalaxyData() {
    try {
        const data = await getGalaxy();
        const rawNodes = data.nodes || data.bodies || [];
        galaxyLinks = data.links || data.lines || [];
        HERO_STARS = rawNodes.length || 1105;

        buildDatabaseStars(rawNodes);
    } catch (e) {
        console.warn('Fallback galaxy nodes:', e);
        buildDatabaseStars([]);
    }
}

function buildDatabaseStars(rawNodes) {
    if (starsMesh) galaxyGroup.remove(starsMesh);

    const rootNode = {
        id: "NEXUS-0",
        name: "Prime Core Nexus",
        label: "Prime Core Nexus",
        arm: "CORE",
        domain: "cognitive",
        category: "COGNITIVE",
        tags: ["ROOT", "ORIGIN", "INDEX"],
        chapters: [
            "Galactic epicenter of the Mazzaroth repository. This sovereign root node orchestrates cataloged memory stars across 5 logarithmic spiral arms.",
            "Chapter 2: Every star acts as a localized node of memory containing full textual records, telemetry logs, or philosophical manuscripts.",
            "Chapter 3: Verification hash: 0x9B88A4F1. Local integrity validated across all memory blocks."
        ],
        x: 0, y: 0, z: 0,
        gx: 0, gy: 0, gz: 0,
        nx: 0, ny: 18, nz: 0,
        isCore: true,
        connections: []
    };

    allGalaxyNodes = [rootNode];

    const connectionsMap = {};
    galaxyLinks.forEach(l => {
        const s = l.source_id || l.source;
        const t = l.target_id || l.target;
        if (s && t) {
            if (!connectionsMap[s]) connectionsMap[s] = [];
            if (!connectionsMap[t]) connectionsMap[t] = [];
            connectionsMap[s].push(t);
            connectionsMap[t].push(s);
        }
    });

    const starCount = Math.max(rawNodes.length, 1105);

    for (let index = 0; index < starCount; index++) {
        const node = rawNodes[index] || {
            id: `STAR-${String(index + 1).padStart(4, '0')}`,
            label: `Memory Star #${index + 1}`,
            category: (index % 5 === 0) ? 'BIBLE' : (index % 5 === 1 ? 'MEDICAL' : (index % 5 === 2 ? 'SURVIVAL' : (index % 5 === 3 ? 'LITERATURE' : 'COGNITIVE')))
        };

        const arm = index % NUM_ARMS;
        // Smooth continuous radial distribution without grouping banding
        const distFactor = Math.pow(Math.random(), 2.2);
        const r = CORE_RADIUS + 6 + distFactor * (MAX_GALAXY_RADIUS - CORE_RADIUS);
        const baseAngle = (arm * Math.PI * 2) / NUM_ARMS;
        const twist = (r / MAX_GALAXY_RADIUS) * Math.PI * 4.4;
        const noiseAngle = (Math.random() - 0.5) * (0.24 + distFactor * 0.8);
        const theta = baseAngle + twist + noiseAngle;

        const x = Math.cos(theta) * r;
        const y = (Math.random() - 0.5) * (18 + (1.0 - distFactor) * 24);
        const z = Math.sin(theta) * r;

        let domain = 'cognitive';
        const cat = (node.category || node.tier || '').toLowerCase();
        const tags = (node.tags || []).map(t => String(t).toLowerCase());

        if (cat.includes('bible') || cat.includes('scripture') || tags.some(t => t.includes('bible'))) {
            domain = 'bible';
        } else if (cat.includes('med') || cat.includes('health') || tags.some(t => t.includes('med'))) {
            domain = 'medical';
        } else if (cat.includes('surv') || cat.includes('pathfinder') || cat.includes('youth') || tags.some(t => t.includes('surv'))) {
            domain = 'survival';
        } else if (cat.includes('lit') || cat.includes('gutenberg') || cat.includes('astro') || tags.some(t => t.includes('lit'))) {
            domain = 'literature';
        }

        // MindCorpus 3D Anatomical Human Brain (Bi-Hemispheric Cortex + Temporal Bulge + Cerebellum + Short Brainstem)
        const nHash = Math.abs(Math.sin(index * 12.9898 + 78.233) * 43758.5453) % 1;
        const nHash2 = Math.abs(Math.sin(index * 39.346 + 11.135) * 24634.6345) % 1;
        const nHash3 = Math.abs(Math.sin(index * 73.156 + 52.719) * 19283.4712) % 1;
        const side = (nHash3 < 0.5) ? 1 : -1;
        let nx = 0, ny = 0, nz = 0;

        if (nHash < 0.06) {
            // Short tapered Brainstem / Pons tucked under midbrain
            const t = nHash / 0.06;
            ny = -115 + t * 82;
            const rStem = 12 + t * 12 + nHash2 * 5;
            const ang = nHash3 * Math.PI * 2;
            nx = Math.cos(ang) * rStem;
            nz = -12 + Math.sin(ang) * rStem * 0.9 + t * 8;
        } else if (nHash < 0.18) {
            // Cerebellum: twin posterior-inferior lobes under the occipital cortex
            const u = nHash2 * Math.PI * 2;
            const v = Math.acos(2 * ((nHash - 0.06) / 0.12) - 1);
            const rc = 18 + Math.pow(nHash3, 0.5) * 32;
            nx = side * (16 + Math.abs(Math.sin(v) * Math.cos(u)) * rc * 0.95);
            ny = -48 + Math.cos(v) * rc * 0.65;
            nz = -62 + Math.sin(v) * Math.sin(u) * rc * 0.9;
        } else {
            // Cerebral Cortex: Symmetrical Left & Right Hemispheres with frontal taper & temporal lobe
            const u = nHash2 * Math.PI * 2;
            const v = Math.acos(2 * ((nHash - 0.18) / 0.82) - 1);
            const shell = 0.55 + 0.45 * Math.pow(nHash3, 0.42);
            const rx = 86 * shell;
            const ry = 94 * shell;
            const rz = 142 * shell;
            const rawX = Math.abs(Math.sin(v) * Math.cos(u) * rx);
            const rawY = Math.cos(v) * ry;
            const rawZ = Math.sin(v) * Math.sin(u) * rz;
            // Frontal lobe slight taper (z > 0) + temporal lobe downward curve (|x| wide, y < 0)
            const frontalTaper = rawZ > 0 ? (1.0 - (rawZ / 160) * 0.22) : 1.0;
            const temporalDrop = (rawZ > -40 && rawZ < 60 && rawX > 38 && rawY < 10) ? -18 : 0;
            nx = side * (7 + rawX * frontalTaper);
            ny = 28 + rawY + temporalDrop;
            nz = rawZ;
            // Gyri/sulci cortical folding
            const fold = Math.sin(nx * 0.13 + ny * 0.11) * Math.cos(nz * 0.10) * 5.5;
            nx += side * fold * 0.55;
            ny += fold * 0.45;
        }

        const starObj = {
            id: node.id || `NODE-${index}`,
            name: node.label || node.name || node.title || `Memory Star #${index + 1}`,
            label: node.label || node.name || node.title || `Memory Star #${index + 1}`,
            arm: `Arm ${arm + 1}`,
            domain: domain,
            category: (node.category || domain).toUpperCase(),
            tags: node.tags || [domain.toUpperCase()],
            chapters: node.chapters || [
                node.content || `Indexed knowledge entity in sector ${domain.toUpperCase()}. Verified sovereign record.`,
                `Chapter 2: Contextual link associations and telemetry logs established under local authority.`
            ],
            x: x, y: y, z: z,
            gx: x, gy: y, gz: z,
            nx: nx, ny: ny, nz: nz,
            isCore: false,
            connections: connectionsMap[node.id] || ["NEXUS-0"],
            doc_id: node.doc_id || node.id
        };

        allGalaxyNodes.push(starObj);
        if (index < 12) rootNode.connections.push(starObj.id);
    }

    syncNodeCoordsForMode();
    applyDomainFilter();

    selectedNode = allGalaxyNodes[0];
    if (onSelectNodeCallback) onSelectNodeCallback(selectedNode);
    rebuildSynapseLines();
    buildNeuralAxonWeb();
}

function getDomainColorObj(domain, isDark) {
    if (isDark) {
        switch(domain) {
            case 'bible': return new THREE.Color(0xffffff);
            case 'medical': return new THREE.Color(0x38bdf8);
            case 'survival': return new THREE.Color(0x22c55e);
            case 'literature': return new THREE.Color(0xfbbf24);
            case 'cognitive': return new THREE.Color(0xc084fc);
            default: return new THREE.Color(0xe2e8f0);
        }
    } else {
        switch(domain) {
            case 'bible': return new THREE.Color(0x0f172a);
            case 'medical': return new THREE.Color(0x0284c7);
            case 'survival': return new THREE.Color(0x16a34a);
            case 'literature': return new THREE.Color(0xd97706);
            case 'cognitive': return new THREE.Color(0x9333ea);
            default: return new THREE.Color(0x1e293b);
        }
    }
}

function updateStarsGeometry() {
    if (starsMesh) {
        galaxyGroup.remove(starsMesh);
        disposeMesh(starsMesh);
        starsMesh = null;
    }

    const themeInfo = getThemeInfo();
    const isNeurons = dbVizMode === 'neurons';
    const count = interactiveStars.length;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    // Determine focused pathway set in NEURONS mode
    let focusSet = null;
    if (isNeurons && selectedNode && !selectedNode.isCore) {
        focusSet = new Set([selectedNode.id, ...(selectedNode.connections || [])]);
        if (selectedNode.doc_id) {
            interactiveStars.forEach(n => {
                if (n.doc_id === selectedNode.doc_id) focusSet.add(n.id);
            });
        }
    }

    for (let i = 0; i < count; i++) {
        const s = interactiveStars[i];
        positions[i * 3] = s.x;
        positions[i * 3 + 1] = s.y;
        positions[i * 3 + 2] = s.z;

        const c = isNeurons ? getNeuronColorObj(s, themeInfo.isDark) : getDomainColorObj(s.domain, themeInfo.isDark);
        let dim = 1.0;
        if (isNeurons) {
            if (focusSet) {
                dim = focusSet.has(s.id) ? 1.25 : 0.14;
            } else if (activeNeuronSpace) {
                dim = (s.domain === activeNeuronSpace) ? 1.15 : 0.14;
            } else {
                dim = s.isCore ? 0.9 : 0.52;
            }
        }
        colors[i * 3] = Math.min(1.0, c.r * dim);
        colors[i * 3 + 1] = Math.min(1.0, c.g * dim);
        colors[i * 3 + 2] = Math.min(1.0, c.b * dim);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
        size: isNeurons ? 2.6 : 4.8,
        vertexColors: true,
        map: createGlowTexture(true),
        transparent: true,
        opacity: isNeurons ? (themeInfo.isDark ? 0.92 : 0.80) : (themeInfo.isDark ? 0.95 : 0.85),
        blending: themeInfo.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
        depthWrite: false
    });

    starsMesh = new THREE.Points(geo, mat);
    galaxyGroup.add(starsMesh);
}

function rebuildSynapseLines() {
    if (linesMesh) {
        galaxyGroup.remove(linesMesh);
        disposeMesh(linesMesh);
        linesMesh = null;
    }
    if (!showSynapseLines || !selectedNode || dbVizMode === 'neurons') return;

    const themeInfo = getThemeInfo();
    const coords = [];

    const conns = selectedNode.connections || [];
    const starMap = {};
    allGalaxyNodes.forEach(s => { starMap[s.id] = s; });

    conns.forEach(targetId => {
        const target = starMap[targetId];
        if (target) {
            coords.push(selectedNode.x, selectedNode.y, selectedNode.z);
            coords.push(target.x, target.y, target.z);
        }
    });

    if (dbVizMode === 'neurons' && !selectedNode.isCore && selectedNode.doc_id) {
        let added = 0;
        for (let i = 0; i < allGalaxyNodes.length && added < 32; i++) {
            const sib = allGalaxyNodes[i];
            if (sib.id !== selectedNode.id && sib.doc_id === selectedNode.doc_id) {
                coords.push(selectedNode.x, selectedNode.y, selectedNode.z);
                coords.push(sib.x, sib.y, sib.z);
                added++;
            }
        }
    }

    if (coords.length > 0) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));
        const mat = new THREE.LineBasicMaterial({
            color: dbVizMode === 'neurons' ? getDomainColorObj(selectedNode.domain, themeInfo.isDark) : themeInfo.accentPrimary,
            transparent: true,
            opacity: dbVizMode === 'neurons' ? 0.36 : 0.45,
            linewidth: 1
        });
        linesMesh = new THREE.LineSegments(geo, mat);
        galaxyGroup.add(linesMesh);
    }
}

function syncNodeCoordsForMode() {
    const isNeurons = dbVizMode === 'neurons';
    for (let i = 0; i < allGalaxyNodes.length; i++) {
        const n = allGalaxyNodes[i];
        n.x = isNeurons ? n.nx : n.gx;
        n.y = isNeurons ? n.ny : n.gy;
        n.z = isNeurons ? n.nz : n.gz;
    }
    if (pointsMesh) pointsMesh.visible = !isNeurons;
    if (coreMesh) coreMesh.visible = !isNeurons;
    if (axonMesh) axonMesh.visible = isNeurons;
    if (pulseMesh) pulseMesh.visible = isNeurons;
    if (zigzagMesh) zigzagMesh.visible = isNeurons;
    if (ringMesh) ringMesh.visible = isNeurons;
    if (scene && scene.background) {
        const themeInfo = getThemeInfo();
        scene.background.set(isNeurons && themeInfo.isDark ? 0x03050a : themeInfo.bgColor);
    }
}

export function setDatabaseVizMode(mode) {
    dbVizMode = mode === 'neurons' ? 'neurons' : 'galaxy';
    const isNeurons = dbVizMode === 'neurons';
    const gBtn = document.getElementById('btn-db-viz-galaxy');
    const nBtn = document.getElementById('btn-db-viz-neurons');
    if (gBtn && nBtn) {
        gBtn.style.backgroundColor = !isNeurons ? 'var(--contrast-ink)' : 'transparent';
        gBtn.style.color = !isNeurons ? 'var(--contrast-paper)' : 'var(--text-secondary)';
        gBtn.style.opacity = !isNeurons ? '1' : '0.75';
        nBtn.style.backgroundColor = isNeurons ? 'var(--contrast-ink)' : 'transparent';
        nBtn.style.color = isNeurons ? 'var(--contrast-paper)' : 'var(--text-secondary)';
        nBtn.style.opacity = isNeurons ? '1' : '0.75';
    }
    const hudText = document.getElementById('galaxy-hud-text');
    if (hudText) {
        hudText.innerText = isNeurons
            ? 'SECTOR: DATABASE // NEURAL CORTEX'
            : (activeDomain === 'ALL' ? 'SECTOR: DATABASE // GALAXY (5 ARMS)' : `SECTOR: ${activeDomain} DOMAIN`);
    }
    renderNeuronSpacesMenu();
    syncNodeCoordsForMode();
    updateStarsGeometry();
    rebuildSynapseLines();
    buildNeuralAxonWeb();
    if (camera && controls) {
        if (isNeurons) {
            camera.position.set(240, 55, 290);
            controls.target.set(0, 10, 0);
        } else {
            camera.position.set(0, 380, 500);
            controls.target.set(0, 0, 0);
        }
        controls.update();
    }
    if (isNeurons) triggerNeuralFire(selectedNode || allGalaxyNodes[0]);
}

function renderNeuronSpacesMenu() {
    const panel = document.getElementById('neuron-spaces-panel');
    if (!panel) return;
    if (dbVizMode !== 'neurons') {
        panel.classList.add('hidden');
        return;
    }
    panel.classList.remove('hidden');

    const spaces = [
        { id: 'bible', label: 'Scripture & Sacred', color: '#f8fafc' },
        { id: 'medical', label: 'Medical & Clinical', color: '#38bdf8' },
        { id: 'survival', label: 'Pathfinders & Survival', color: '#22c55e' },
        { id: 'literature', label: 'Astronomy & Lore', color: '#fbbf24' },
        { id: 'cognitive', label: 'Cognitive Memory', color: '#c084fc' }
    ];
    const counts = {};
    allGalaxyNodes.forEach(n => {
        if (!n.isCore) counts[n.domain] = (counts[n.domain] || 0) + 1;
    });

    panel.innerHTML = `<div class="flex items-center justify-between pb-1 mb-1 border-b text-[8.5px] opacity-75" style="border-color:var(--border-subtle);">
        <span>SPACES</span><span>NODES</span>
    </div><div data-spaces-list class="flex flex-col gap-0.5"></div>`;
    const list = panel.querySelector('[data-spaces-list]');

    spaces.forEach(sp => {
        const cnt = counts[sp.id] || 0;
        if (cnt === 0) return;
        const isSel = activeNeuronSpace === sp.id;
        const row = document.createElement('button');
        row.className = 'w-full flex items-center justify-between px-1.5 py-0.5 rounded text-left transition-all hover:bg-white/5';
        row.style.backgroundColor = isSel ? 'rgba(255,255,255,0.08)' : 'transparent';
        row.innerHTML = `<span class="flex items-center gap-1.5 truncate"><span class="w-1.5 h-1.5 rounded-full shrink-0" style="background-color:${sp.color}"></span><span class="truncate" style="opacity:${isSel || !activeNeuronSpace ? 0.95 : 0.45};">${sp.label}</span></span><span class="opacity-60 text-[8.5px]">${cnt}</span>`;
        row.addEventListener('click', () => {
            activeNeuronSpace = (activeNeuronSpace === sp.id) ? null : sp.id;
            selectedNode = allGalaxyNodes[0];
            renderNeuronSpacesMenu();
            updateStarsGeometry();
            rebuildSynapseLines();
        });
        list.appendChild(row);
    });

    const resetRow = document.createElement('button');
    resetRow.className = 'w-full text-left px-1.5 pt-1 mt-1 border-t text-[8.5px] opacity-60 hover:opacity-100';
    resetRow.style.borderColor = 'var(--border-subtle)';
    resetRow.innerText = activeNeuronSpace ? 'Show all pathways' : `${allGalaxyNodes.length - 1} total neurons`;
    resetRow.addEventListener('click', () => {
        activeNeuronSpace = null;
        selectedNode = allGalaxyNodes[0];
        renderNeuronSpacesMenu();
        updateStarsGeometry();
        rebuildSynapseLines();
    });
    panel.appendChild(resetRow);
}

function makeZigZagPath(startNode = null) {
    const pool = allGalaxyNodes;
    const n = pool.length;
    if (n < 8) return null;
    const hops = 5 + Math.floor(Math.random() * 2); // 5-6 segments per zig-zag
    const pts = [];
    const cols = [];
    let curr = startNode && !startNode.isCore ? startNode : pool[1 + Math.floor(Math.random() * (n - 1))];
    pts.push(curr);
    cols.push(getNeuronColorObj(curr, true));
    for (let h = 0; h < hops; h++) {
        let best = null;
        let bestScore = Infinity;
        for (let t = 0; t < 18; t++) {
            const cand = pool[1 + Math.floor(Math.random() * (n - 1))];
            if (cand === curr || pts.includes(cand)) continue;
            const d = Math.hypot(cand.nx - curr.nx, cand.ny - curr.ny, cand.nz - curr.nz);
            if (d > 55 && d < 220 && d < bestScore) {
                bestScore = d;
                best = cand;
            }
        }
        if (!best) best = pool[1 + Math.floor(Math.random() * (n - 1))];
        pts.push(best);
        cols.push(getNeuronColorObj(best, true));
        curr = best;
    }
    return { pts, cols, progress: 0.0, speed: 0.009 + Math.random() * 0.007, hold: 1.0 };
}

function buildNeuralAxonWeb() {
    [axonMesh, pulseMesh, zigzagMesh, ringMesh].forEach(m => {
        if (m) {
            galaxyGroup.remove(m);
            disposeMesh(m);
        }
    });
    axonMesh = null;
    pulseMesh = null;
    zigzagMesh = null;
    ringMesh = null;
    neuralEdges = [];
    neuralPulses = [];
    travelingPaths = [];
    if (dbVizMode !== 'neurons' || allGalaxyNodes.length === 0) return;

    const themeInfo = getThemeInfo();
    const coords = [];
    const colors = [];

    // Faint cortical background connectome
    const sampleStep = Math.max(1, Math.floor(allGalaxyNodes.length / 800));
    const sampled = [];
    for (let i = 1; i < allGalaxyNodes.length; i += sampleStep) {
        sampled.push(allGalaxyNodes[i]);
    }
    for (let i = 0; i < sampled.length; i++) {
        const a = sampled[i];
        let bestB = null;
        let bestD = 75 * 75;
        for (let k = 0; k < 22; k++) {
            const j = (i + 1 + k * 9) % sampled.length;
            if (i === j) continue;
            const b = sampled[j];
            const dx = a.nx - b.nx, dy = a.ny - b.ny, dz = a.nz - b.nz;
            const d2 = dx * dx + dy * dy + dz * dz;
            if (d2 > 49 && d2 < bestD) {
                bestD = d2;
                bestB = b;
            }
        }
        if (bestB) {
            const col = getNeuronColorObj(a, themeInfo.isDark);
            neuralEdges.push({ a, b: bestB, r: col.r, g: col.g, bCol: col.b });
            coords.push(a.nx, a.ny, a.nz, bestB.nx, bestB.ny, bestB.nz);
            colors.push(col.r, col.g, col.b, col.r, col.g, col.b);
        }
    }

    if (coords.length > 0) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));
        geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        const mat = new THREE.LineBasicMaterial({
            vertexColors: true,
            transparent: true,
            opacity: themeInfo.isDark ? 0.10 : 0.16,
            blending: themeInfo.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
            depthWrite: false
        });
        axonMesh = new THREE.LineSegments(geo, mat);
        galaxyGroup.add(axonMesh);
    }

    // 10 concurrent MindCorpus multi-hop zig-zag traveling lines (max 6 segments each = 60 segments)
    const numPaths = 10;
    const maxSegs = numPaths * 6;
    for (let i = 0; i < numPaths; i++) {
        const p = makeZigZagPath();
        if (p) {
            p.progress = Math.random();
            travelingPaths.push(p);
        }
    }

    const zPos = new Float32Array(maxSegs * 2 * 3);
    const zCol = new Float32Array(maxSegs * 2 * 3);
    const zGeo = new THREE.BufferGeometry();
    zGeo.setAttribute('position', new THREE.BufferAttribute(zPos, 3));
    zGeo.setAttribute('color', new THREE.BufferAttribute(zCol, 3));
    const zMat = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.92,
        blending: themeInfo.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
        depthWrite: false
    });
    zigzagMesh = new THREE.LineSegments(zGeo, zMat);
    galaxyGroup.add(zigzagMesh);

    // Traveling head dots + Ringed origin/endpoint circles (◎)
    const headPos = new Float32Array(numPaths * 3);
    const headCol = new Float32Array(numPaths * 3);
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(headPos, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(headCol, 3));
    pulseMesh = new THREE.Points(pGeo, new THREE.PointsMaterial({
        size: 5.0,
        vertexColors: true,
        map: createGlowTexture(true),
        transparent: true,
        opacity: 0.95,
        blending: themeInfo.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
        depthWrite: false
    }));
    galaxyGroup.add(pulseMesh);

    const maxRings = numPaths * 2 + 1;
    const rPos = new Float32Array(maxRings * 3);
    const rCol = new Float32Array(maxRings * 3);
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
    rGeo.setAttribute('color', new THREE.BufferAttribute(rCol, 3));
    ringMesh = new THREE.Points(rGeo, new THREE.PointsMaterial({
        size: 16.0,
        vertexColors: true,
        map: createRingTexture(),
        transparent: true,
        opacity: 0.95,
        blending: themeInfo.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
        depthWrite: false
    }));
    galaxyGroup.add(ringMesh);
}

export function triggerNeuralFire(node) {
    if (dbVizMode !== 'neurons' || !node || travelingPaths.length === 0) return;
    const p = makeZigZagPath(node);
    if (p) {
        travelingPaths[0] = p;
    }
}

function stepNeuralPulses() {
    if (dbVizMode !== 'neurons' || !zigzagMesh || !pulseMesh || !ringMesh || travelingPaths.length === 0) return;
    const zPos = zigzagMesh.geometry.attributes.position;
    const zCol = zigzagMesh.geometry.attributes.color;
    const hPos = pulseMesh.geometry.attributes.position;
    const hCol = pulseMesh.geometry.attributes.color;
    const rPos = ringMesh.geometry.attributes.position;
    const rCol = ringMesh.geometry.attributes.color;

    zPos.array.fill(0);
    zCol.array.fill(0);
    rPos.array.fill(0);
    rCol.array.fill(0);

    let segCursor = 0;
    let ringCursor = 0;

    for (let i = 0; i < travelingPaths.length; i++) {
        let path = travelingPaths[i];
        if (path.progress < 1.0) {
            path.progress = Math.min(1.0, path.progress + path.speed);
        } else {
            path.hold -= 0.022;
            if (path.hold <= 0) {
                const next = makeZigZagPath();
                if (next) travelingPaths[i] = next;
                path = travelingPaths[i];
            }
        }

        const fade = path.hold;
        const totalSegs = path.pts.length - 1;
        const scaled = path.progress * totalSegs;
        const activeSeg = Math.min(totalSegs - 1, Math.floor(scaled));
        const segT = scaled - activeSeg;

        // Draw completed zig-zag segments + partial current traveling segment
        for (let s = 0; s <= activeSeg && segCursor < zPos.count / 2; s++) {
            const pA = path.pts[s];
            const pB = path.pts[s + 1];
            const cA = path.cols[s];
            const cB = path.cols[s + 1];
            const t = (s === activeSeg) ? segT : 1.0;
            const ex = pA.nx + (pB.nx - pA.nx) * t;
            const ey = pA.ny + (pB.ny - pA.ny) * t;
            const ez = pA.nz + (pB.nz - pA.nz) * t;

            zPos.setXYZ(segCursor * 2, pA.nx, pA.ny, pA.nz);
            zPos.setXYZ(segCursor * 2 + 1, ex, ey, ez);
            zCol.setXYZ(segCursor * 2, cA.r * fade, cA.g * fade, cA.b * fade);
            zCol.setXYZ(segCursor * 2 + 1, cB.r * fade, cB.g * fade, cB.b * fade);
            segCursor++;

            if (s === activeSeg) {
                hPos.setXYZ(i, ex, ey, ez);
                hCol.setXYZ(i, cB.r * fade, cB.g * fade, cB.b * fade);
            }
        }

        // Origin circle border (◎)
        const startPt = path.pts[0];
        const startCol = path.cols[0];
        rPos.setXYZ(ringCursor, startPt.nx, startPt.ny, startPt.nz);
        rCol.setXYZ(ringCursor, startCol.r * fade, startCol.g * fade, startCol.b * fade);
        ringCursor++;

        // Destination circle border (◎) once path reaches end
        if (path.progress >= 0.98) {
            const endPt = path.pts[path.pts.length - 1];
            const endCol = path.cols[path.cols.length - 1];
            rPos.setXYZ(ringCursor, endPt.nx, endPt.ny, endPt.nz);
            rCol.setXYZ(ringCursor, endCol.r * fade, endCol.g * fade, endCol.b * fade);
            ringCursor++;
        }
    }

    // Ring on currently selected neuron
    if (selectedNode && !selectedNode.isCore && ringCursor < rPos.count) {
        const sc = getNeuronColorObj(selectedNode, true);
        rPos.setXYZ(ringCursor, selectedNode.nx, selectedNode.ny, selectedNode.nz);
        rCol.setXYZ(ringCursor, sc.r, sc.g, sc.b);
    }

    zPos.needsUpdate = true;
    zCol.needsUpdate = true;
    hPos.needsUpdate = true;
    hCol.needsUpdate = true;
    rPos.needsUpdate = true;
    rCol.needsUpdate = true;
}

export function setDomainFilter(domain) {
    activeDomain = domain ? domain.toUpperCase() : 'ALL';
    applyDomainFilter();

    const hudText = document.getElementById('galaxy-hud-text');
    if (hudText) {
        hudText.innerText = activeDomain === 'ALL'
            ? 'SECTOR: GALAXY (5 ARMS)'
            : `SECTOR: ${activeDomain} DOMAIN`;
    }
}

function applyDomainFilter() {
    if (activeDomain === 'ALL') {
        interactiveStars = [...allGalaxyNodes];
    } else {
        const filterKey = activeDomain.toLowerCase();
        interactiveStars = allGalaxyNodes.filter(s => {
            if (s.isCore) return true;
            return s.domain === filterKey || (s.category && s.category.toLowerCase().includes(filterKey));
        });
    }
    updateStarsGeometry();
    rebuildSynapseLines();
}

export function setDensity(setting) {
    densitySetting = setting;
    buildParticleDisc();
}

export function toggleSynapses() {
    showSynapseLines = !showSynapseLines;
    rebuildSynapseLines();
    return showSynapseLines;
}

// Zoom In: Move closer (multiply scalar < 1)
export function zoomGalaxyIn() {
    if (!camera) return;
    camera.position.multiplyScalar(0.8);
}

// Zoom Out: Move further (multiply scalar > 1)
export function zoomGalaxyOut() {
    if (!camera) return;
    camera.position.multiplyScalar(1.25);
}

export function recenterGalaxy() {
    if (!camera || !controls) return;
    camera.position.set(0, 380, 500);
    controls.target.set(0, 0, 0);
}

export function selectGalaxyStar(starId) {
    const star = allGalaxyNodes.find(s => s.id === starId || s.name === starId);
    if (star) {
        selectedNode = star;
        if (onSelectNodeCallback) onSelectNodeCallback(selectedNode);
        updateStarsGeometry();
        rebuildSynapseLines();
        triggerNeuralFire(selectedNode);
    }
}

function setupCanvasEvents() {
    if (!gCanvas) return;

    const tooltip = document.getElementById('galaxy-tooltip');
    let pointerDownPos = { x: 0, y: 0 };

    gCanvas.addEventListener('pointerdown', (e) => {
        pointerDownPos = { x: e.clientX, y: e.clientY };
    });

    // Click anywhere to select closest star (ignored if dragging camera)
    gCanvas.addEventListener('click', (e) => {
        const dragDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
        if (dragDist > 6) return;

        const rect = gCanvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const closest = findClosestStarToScreen(mouseX, mouseY, rect.width, rect.height, 48);
        if (closest) {
            selectedNode = closest;
            if (onSelectNodeCallback) onSelectNodeCallback(selectedNode);
            updateStarsGeometry();
            rebuildSynapseLines();
            triggerNeuralFire(selectedNode);

            // Interactive celestial audio feedback
            if (window.playCelestialStarChime) {
                window.playCelestialStarChime(closest);
            }
        }
    });

    // Hover tooltip HUD
    gCanvas.addEventListener('mousemove', (e) => {
        if (isDragging) {
            if (tooltip) tooltip.classList.add('hidden');
            return;
        }

        const rect = gCanvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const hovered = findClosestStarToScreen(mouseX, mouseY, rect.width, rect.height, 36);
        if (hovered && tooltip) {
            tooltip.innerHTML = `<strong>${escapeHtml(hovered.name)}</strong> <span style="opacity: 0.6;">[${escapeHtml(hovered.category || '')}]</span>`;
            tooltip.style.left = `${e.clientX + 14}px`;
            tooltip.style.top = `${e.clientY - 14}px`;
            tooltip.classList.remove('hidden');
            gCanvas.style.cursor = 'pointer';
        } else {
            if (tooltip) tooltip.classList.add('hidden');
            gCanvas.style.cursor = 'crosshair';
        }
    });

    gCanvas.addEventListener('mouseleave', () => {
        if (tooltip) tooltip.classList.add('hidden');
    });

    // Search Pill
    const searchPill = document.getElementById('pill-search-input');
    if (searchPill) {
        searchPill.addEventListener('keydown', async (e) => {
            if (e.key === 'Enter') {
                const q = searchPill.value.trim();
                if (!q) return;
                try {
                    const hits = await search(q);
                    if (hits && hits.length > 0) {
                        const hit = hits[0];
                        const star = allGalaxyNodes.find(s => s.id === hit.doc_id || s.name.toLowerCase().includes(q.toLowerCase()));
                        if (star) selectGalaxyStar(star.id);
                    } else {
                        const localHit = allGalaxyNodes.find(s => s.name.toLowerCase().includes(q.toLowerCase()));
                        if (localHit) selectGalaxyStar(localHit.id);
                    }
                } catch (err) {
                    console.error('Search error:', err);
                }
            }
        });
    }
}

function findClosestStarToScreen(screenX, screenY, width, height, maxRadius = 48) {
    if (!camera || interactiveStars.length === 0) return null;

    let closest = null;
    let minDistance = maxRadius;

    const tempV = new THREE.Vector3();

    for (let i = 0; i < interactiveStars.length; i++) {
        const star = interactiveStars[i];
        tempV.set(star.x, star.y, star.z);
        tempV.applyMatrix4(galaxyGroup.matrixWorld);
        tempV.project(camera);

        if (tempV.z > 1.0) continue;

        const sx = ((tempV.x + 1) * width) / 2;
        const sy = ((-tempV.y + 1) * height) / 2;

        const dist = Math.hypot(screenX - sx, screenY - sy);
        if (dist < minDistance) {
            minDistance = dist;
            closest = star;
        }
    }

    return closest;
}

export function pauseGalaxyAnimation() {
    if (animFrameId) {
        cancelAnimationFrame(animFrameId);
        animFrameId = null;
    }
}

export function resumeGalaxyAnimation() {
    if (!animFrameId) {
        startAnimationLoop();
    }
}

export function togglePresentationTour() {
    isPresentationTour = !isPresentationTour;
    if (controls) {
        controls.autoRotate = !isPresentationTour;
    }
    return isPresentationTour;
}

function startAnimationLoop() {
    if (animFrameId) cancelAnimationFrame(animFrameId);
    function animate() {
        if (isPresentationTour && camera && controls) {
            presentationAngle += 0.0035;
            const dist = 520 + Math.sin(presentationAngle * 0.7) * 140;
            const elevation = 260 + Math.cos(presentationAngle * 0.5) * 120;
            camera.position.x = Math.sin(presentationAngle) * dist;
            camera.position.z = Math.cos(presentationAngle) * dist;
            camera.position.y = elevation;
            camera.lookAt(0, 0, 0);
            controls.target.set(0, 0, 0);
        } else if (controls) {
            controls.update();
        }

        stepNeuralPulses();

        if (renderer && scene && camera) {
            renderer.render(scene, camera);
        }
        animFrameId = requestAnimationFrame(animate);
    }
    animate();
}

export function renderGalaxy() {
    if (!renderer || !scene || !camera) return;

    const themeInfo = getThemeInfo();
    scene.background.set(themeInfo.bgColor);

    buildCore();
    buildParticleDisc();
    syncNodeCoordsForMode();
    updateStarsGeometry();
    rebuildSynapseLines();
    buildNeuralAxonWeb();
}

export function resizeGalaxy() {
    if (!gCanvas || !renderer || !camera) return;
    const rect = gCanvas.parentElement.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
        camera.aspect = rect.width / rect.height;
        camera.updateProjectionMatrix();
        renderer.setSize(rect.width, rect.height, false);
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.innerText = text || '';
    return div.innerHTML;
}
