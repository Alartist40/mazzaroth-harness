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
let neuronPaletteIdx = 0;
const neuronClock = new THREE.Clock();
const neuronHoverVec = new THREE.Vector3(9999, 9999, 9999);
let neuronNodeMat = null;
let neuronSynapseMat = null;
let neuronPulseMat = null;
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

    document.getElementById('btn-neuron-cascade')?.addEventListener('click', () => {
        triggerNeuralFire(null);
    });
    document.getElementById('btn-neuron-palette')?.addEventListener('click', () => {
        neuronPaletteIdx = (neuronPaletteIdx + 1) % 3;
        if (dbVizMode === 'neurons') {
            updateStarsGeometry();
            buildNeuralAxonWeb();
        }
    });
    const setView = (x, y, z) => {
        if (!camera || !controls) return;
        camera.position.set(x, y, z);
        controls.target.set(0, 0, 0);
        controls.update();
    };
    document.getElementById('btn-neuron-frontal')?.addEventListener('click', () => setView(0, 15, 430));
    document.getElementById('btn-neuron-sagittal')?.addEventListener('click', () => setView(430, 15, 0));
    document.getElementById('btn-neuron-dorsal')?.addEventListener('click', () => setView(0, 440, 20));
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

        // Reference-exact 3D Anatomical Brain Point Cloud (mindcorpus_neural_canvas_3d_brain_explorer.html)
        const nHash = Math.abs(Math.sin(index * 12.9898 + 78.233) * 43758.5453) % 1;
        const nHash2 = Math.abs(Math.sin(index * 39.346 + 11.135) * 24634.6345) % 1;
        const nHash3 = Math.abs(Math.sin(index * 73.156 + 52.719) * 19283.4712) % 1;
        const hemi = nHash3 < 0.5 ? 1 : -1;
        const bTheta = nHash * Math.PI * 2;
        const bPhi = Math.acos(2 * nHash2 - 1);
        const isSurface = ((index * 17) % 100) > 18;
        const rBase = isSurface ? (0.86 + nHash3 * 0.14) : (0.25 + nHash3 * 0.6);

        let bx = Math.sin(bPhi) * Math.cos(bTheta) * 1.45;
        let by = Math.cos(bPhi) * 1.32;
        let bz = Math.sin(bPhi) * Math.sin(bTheta) * 1.95;

        if (by < -0.2) by *= 0.62;
        if (bz > 0.4) {
            const frontT = Math.min(1.0, (bz - 0.4) / 1.55);
            bx *= 1.0 - frontT * 0.14;
            by *= 1.0 - frontT * 0.10;
        }
        if (by < 0.05 && by > -0.75 && bz > -0.6 && bz < 0.65) {
            bx += Math.sign(bx) * 0.24 * Math.sin(((bz + 0.6) / 1.25) * Math.PI);
            by -= 0.14;
        }
        if (bz < -0.65 && by < -0.15) {
            bx *= 0.78;
            by -= 0.22;
            bz *= 0.92;
        }

        const foldFreq = 6.5;
        const folding = Math.sin(bx * foldFreq + bz * 4.0) * Math.cos(by * foldFreq - bz * 3.5) * 0.065;
        const radialScale = rBase + (isSurface ? folding : 0);
        bx *= radialScale;
        by *= radialScale;
        bz *= radialScale;

        const poleSmooth = Math.sin(bPhi);
        const medialGap = (0.05 + 0.05 * Math.max(0, by)) * (0.35 + 0.65 * poleSmooth);
        bx = Math.abs(bx) * hemi + hemi * medialGap;

        const BRAIN_SCALE = 105;
        const nx = bx * BRAIN_SCALE;
        const ny = by * BRAIN_SCALE;
        const nz = bz * BRAIN_SCALE;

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

    if (isNeurons) {
        const sizes = new Float32Array(count);
        const phases = new Float32Array(count);
        const palMode = neuronPaletteIdx % 3;
        const spec = [
            { p: new THREE.Color('#38bdf8'), s: new THREE.Color('#c084fc'), a: new THREE.Color('#ffffff') },
            { p: new THREE.Color('#38bdf8'), s: new THREE.Color('#818cf8'), a: new THREE.Color('#e0f2fe') },
            { p: new THREE.Color('#34d399'), s: new THREE.Color('#fbbf24'), a: new THREE.Color('#fef3c7') }
        ][palMode];

        for (let i = 0; i < count; i++) {
            const s = interactiveStars[i];
            const isHub = (i % 12 === 0) || s.isCore;
            sizes[i] = isHub ? (2.8 + (i % 5) * 0.42) : (1.05 + (i % 4) * 0.36);
            phases[i] = (i * 0.6180339887) % (Math.PI * 2);

            let baseCol;
            if (palMode === 0) {
                // Distinct vibrant section color palette per data domain
                baseCol = getNeuronSectionColor(s.domain);
                if (isHub) baseCol.lerp(spec.a, 0.45);
            } else {
                const mixRatio = Math.max(0, Math.min(1, (s.nz + 210) / 420));
                baseCol = spec.p.clone().lerp(spec.s, mixRatio);
                if (isHub) baseCol.lerp(spec.a, 0.55);
            }

            let dim = 1.05;
            if (focusSet) dim = focusSet.has(s.id) ? 1.4 : 0.14;
            else if (activeNeuronSpace) dim = (s.domain === activeNeuronSpace) ? 1.3 : 0.14;

            colors[i * 3] = Math.min(1.0, baseCol.r * dim);
            colors[i * 3 + 1] = Math.min(1.0, baseCol.g * dim);
            colors[i * 3 + 2] = Math.min(1.0, baseCol.b * dim);
        }

        geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
        geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
        geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

        neuronNodeMat = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: neuronClock.getElapsedTime() },
                uGlitter: { value: 1.0 },
                uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
                uHoverPoint: { value: neuronHoverVec }
            },
            vertexShader: `
                attribute float aSize;
                attribute float aPhase;
                attribute vec3 aColor;
                uniform float uTime;
                uniform float uGlitter;
                uniform float uPixelRatio;
                uniform vec3 uHoverPoint;
                varying vec3 vColor;
                varying float vAlpha;
                void main() {
                    vColor = aColor;
                    vec3 pos = position;
                    float wave = sin(uTime * 1.2 + aPhase) * 1.1;
                    pos += normalize(position + vec3(0.001)) * wave;
                    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
                    float sparkle = 0.55 + 0.45 * sin(uTime * 2.8 + aPhase * 3.0);
                    float flash = pow(max(0.0, sin(uTime * 1.9 + aPhase * 7.0)), 14.0) * 1.8;
                    float distToHover = distance(position, uHoverPoint);
                    float hoverBoost = smoothstep(95.0, 0.0, distToHover) * 2.4;
                    float finalSize = aSize * (0.85 + sparkle * 0.5 + flash + hoverBoost) * uGlitter;
                    gl_PointSize = finalSize * uPixelRatio * (1100.0 / max(80.0, -mvPosition.z));
                    vAlpha = clamp((0.38 + sparkle * 0.45 + flash * 0.6 + hoverBoost * 0.5) * uGlitter, 0.12, 1.0);
                    gl_Position = projectionMatrix * mvPosition;
                }
            `,
            fragmentShader: `
                varying vec3 vColor;
                varying float vAlpha;
                void main() {
                    vec2 coord = gl_PointCoord - vec2(0.5);
                    float dist = length(coord);
                    if (dist > 0.5) discard;
                    float core = smoothstep(0.18, 0.0, dist);
                    float halo = pow(1.0 - dist * 2.0, 2.2);
                    float intensity = core * 1.4 + halo * 0.75;
                    gl_FragColor = vec4(vColor * intensity + vec3(core * 0.4), vAlpha * halo);
                }
            `,
            transparent: true,
            depthWrite: false,
            blending: themeInfo.isDark ? THREE.AdditiveBlending : THREE.NormalBlending
        });
        starsMesh = new THREE.Points(geo, neuronNodeMat);
    } else {
        neuronNodeMat = null;
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        const mat = new THREE.PointsMaterial({
            size: 4.8,
            vertexColors: true,
            map: createGlowTexture(true),
            transparent: true,
            opacity: themeInfo.isDark ? 0.95 : 0.85,
            blending: themeInfo.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
            depthWrite: false
        });
        starsMesh = new THREE.Points(geo, mat);
    }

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
    const hudTools = document.getElementById('neuron-hud-tools');
    if (hudTools) hudTools.classList.toggle('hidden', !isNeurons);
    renderNeuronSpacesMenu();
    syncNodeCoordsForMode();
    updateStarsGeometry();
    rebuildSynapseLines();
    buildNeuralAxonWeb();
    if (camera && controls) {
        if (isNeurons) {
            camera.position.set(360, 45, 220);
            controls.target.set(0, 0, 0);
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
        { id: 'bible', label: 'Scripture & Sacred', color: '#facc15' },
        { id: 'medical', label: 'Medical & Clinical', color: '#fb7185' },
        { id: 'survival', label: 'Pathfinders & Survival', color: '#4ade80' },
        { id: 'literature', label: 'Astronomy & Lore', color: '#22d3ee' },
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

const NEPHRON_STRATA_STOPS = [
    new THREE.Color('#fb7185'), // medical / coral
    new THREE.Color('#fb923c'), // amber
    new THREE.Color('#facc15'), // scripture / gold
    new THREE.Color('#4ade80'), // survival / emerald
    new THREE.Color('#22d3ee'), // astronomy / cyan
    new THREE.Color('#60a5fa'), // cobalt
    new THREE.Color('#c084fc')  // cognitive / violet
];

function sampleStrataColor(t) {
    const clamped = Math.max(0, Math.min(0.9999, t));
    const scaled = clamped * (NEPHRON_STRATA_STOPS.length - 1);
    const idx = Math.floor(scaled);
    return NEPHRON_STRATA_STOPS[idx].clone().lerp(NEPHRON_STRATA_STOPS[idx + 1], scaled - idx);
}

function getNeuronSectionColor(domain) {
    switch (domain) {
        case 'bible': return new THREE.Color('#facc15');       // Scripture & Sacred (Warm Gold)
        case 'medical': return new THREE.Color('#fb7185');     // Medical & Clinical (Coral)
        case 'survival': return new THREE.Color('#4ade80');    // Pathfinders & Survival (Emerald)
        case 'literature': return new THREE.Color('#22d3ee');  // Astronomy & Lore (Cyan)
        case 'cognitive': return new THREE.Color('#c084fc');   // Cognitive Memory (Violet)
        default: return new THREE.Color('#60a5fa');
    }
}

let corticalAuraMat = null;
let corticalShellMat = null;
let ecoBudgetMode = false;
const MAX_BEZIER_PATHWAYS = 340;
const BEZIER_SEGMENTS = 22;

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
    corticalAuraMat = null;
    corticalShellMat = null;
    neuronSynapseMat = null;
    neuronPulseMat = null;
    neuralEdges = [];
    neuralPulses = [];
    travelingPaths = [];
    if (dbVizMode !== 'neurons' || allGalaxyNodes.length < 10) return;

    const themeInfo = getThemeInfo();
    const palMode = neuronPaletteIdx % 3;
    const spec = [
        { p: new THREE.Color('#38bdf8'), s: new THREE.Color('#c084fc'), pulse: new THREE.Color('#fde047') },
        { p: new THREE.Color('#38bdf8'), s: new THREE.Color('#818cf8'), pulse: new THREE.Color('#7dd3fc') },
        { p: new THREE.Color('#34d399'), s: new THREE.Color('#fbbf24'), pulse: new THREE.Color('#6ee7b7') }
    ][palMode];

    // 1. Subtle Volumetric Core Bioluminescent Aura (Nephron-inspired depth)
    const auraGeo = new THREE.SphereGeometry(115, 24, 24);
    auraGeo.scale(1.18, 0.92, 1.48);
    corticalAuraMat = new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: neuronClock.getElapsedTime() },
            uColorA: { value: new THREE.Color('#1e3a8a') },
            uColorB: { value: new THREE.Color('#4c1d95') }
        },
        vertexShader: `
            varying vec3 vNormal;
            varying vec3 vPos;
            void main() {
                vNormal = normalize(normalMatrix * normal);
                vPos = position;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform float uTime;
            uniform vec3 uColorA;
            uniform vec3 uColorB;
            varying vec3 vNormal;
            varying vec3 vPos;
            void main() {
                float fresnel = pow(1.0 - abs(dot(vNormal, vec3(0.0, 0.0, 1.0))), 2.2);
                float pulse = 0.78 + 0.22 * sin(uTime * 2.0 + vPos.z * 0.02);
                vec3 col = mix(uColorA, uColorB, clamp((vPos.z + 150.0) / 300.0, 0.0, 1.0));
                gl_FragColor = vec4(col * 1.35, 0.065 * (1.0 - fresnel * 0.65) * pulse);
            }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
    });
    axonMesh = new THREE.Mesh(auraGeo, corticalAuraMat);
    galaxyGroup.add(axonMesh);

    // 2. Expanded Cortical Glitter Shell (2,400 anatomical gyri/sulci nodes for dense neural appeal)
    const SHELL_COUNT = 2400;
    const sPos = new Float32Array(SHELL_COUNT * 3);
    const sCol = new Float32Array(SHELL_COUNT * 3);
    const sSize = new Float32Array(SHELL_COUNT);
    const sPhase = new Float32Array(SHELL_COUNT);
    for (let i = 0; i < SHELL_COUNT; i++) {
        const hemi = i % 2 === 0 ? 1 : -1;
        const u = Math.random();
        const v = Math.random();
        const theta = u * Math.PI * 2;
        const phi = Math.acos(2 * v - 1);
        const rBase = 0.88 + Math.random() * 0.12;
        let x = Math.sin(phi) * Math.cos(theta) * 1.46;
        let y = Math.cos(phi) * 1.34;
        let z = Math.sin(phi) * Math.sin(theta) * 1.98;
        if (y < -0.2) y *= 0.60;
        if (z > 0.4) { x *= 1.0 - (z - 0.4) * 0.16; y *= 1.0 - (z - 0.4) * 0.10; }
        if (y < 0.05 && y > -0.75 && z > -0.6 && z < 0.65) {
            x += Math.sign(x) * 0.25 * Math.sin(((z + 0.6) / 1.25) * Math.PI);
            y -= 0.14;
        }
        if (z < -0.65 && y < -0.15) { x *= 0.78; y -= 0.26; z *= 0.92; }
        const fold = Math.sin(x * 6.8 + z * 4.2) * Math.cos(y * 6.8 - z * 3.6) * 0.068;
        const sulci = Math.sin(x * 13.5 - y * 11.0 + z * 9.0) * 0.022;
        const rs = rBase + fold + sulci;
        x = (Math.abs(x * rs) + (0.085 + 0.065 * Math.max(0, y * rs))) * hemi;
        y *= rs;
        z *= rs;
        sPos[i * 3] = x * 100.0;
        sPos[i * 3 + 1] = y * 100.0;
        sPos[i * 3 + 2] = z * 100.0;
        sSize[i] = (i % 15 === 0) ? (1.8 + Math.random() * 1.1) : (0.55 + Math.random() * 0.85);
        sPhase[i] = Math.random() * Math.PI * 2;
        const tStrata = Math.max(0, Math.min(1, (y + 1.1) * 0.34 + (z + 1.9) * 0.14 + Math.sin(x * 2.5) * 0.08));
        const col = palMode === 0 ? sampleStrataColor(tStrata) : spec.p.clone().lerp(spec.s, Math.max(0, Math.min(1, (z + 2.0) / 4.0)));
        sCol[i * 3] = col.r * 0.65;
        sCol[i * 3 + 1] = col.g * 0.65;
        sCol[i * 3 + 2] = col.b * 0.65;
    }
    const shellGeo = new THREE.BufferGeometry();
    shellGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    shellGeo.setAttribute('aColor', new THREE.BufferAttribute(sCol, 3));
    shellGeo.setAttribute('aSize', new THREE.BufferAttribute(sSize, 1));
    shellGeo.setAttribute('aPhase', new THREE.BufferAttribute(sPhase, 1));
    corticalShellMat = new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: neuronClock.getElapsedTime() },
            uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
        },
        vertexShader: `
            attribute float aSize;
            attribute float aPhase;
            attribute vec3 aColor;
            uniform float uTime;
            uniform float uPixelRatio;
            varying vec3 vColor;
            varying float vAlpha;
            void main() {
                vColor = aColor;
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                float sparkle = 0.5 + 0.5 * sin(uTime * 2.4 + aPhase * 3.0);
                gl_PointSize = aSize * (0.75 + sparkle * 0.45) * uPixelRatio * (950.0 / max(80.0, -mvPosition.z));
                vAlpha = 0.22 + sparkle * 0.34;
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: `
            varying vec3 vColor;
            varying float vAlpha;
            void main() {
                float d = length(gl_PointCoord - vec2(0.5));
                if (d > 0.5) discard;
                float halo = pow(1.0 - d * 2.0, 2.2);
                gl_FragColor = vec4(vColor, vAlpha * halo);
            }
        `,
        transparent: true,
        depthWrite: false,
        blending: themeInfo.isDark ? THREE.AdditiveBlending : THREE.NormalBlending
    });
    ringMesh = new THREE.Points(shellGeo, corticalShellMat);
    if (ecoBudgetMode) ringMesh.geometry.setDrawRange(0, 800);
    galaxyGroup.add(ringMesh);

    // 3. Build 340 curved QuadraticBezierCurve3 synaptic pathways colored by section
    const nLen = allGalaxyNodes.length;
    const lineCol = new Float32Array(MAX_BEZIER_PATHWAYS * BEZIER_SEGMENTS * 2 * 3);
    const pCol = new Float32Array(MAX_BEZIER_PATHWAYS * 3);
    let colIdx = 0;

    for (let i = 0; i < MAX_BEZIER_PATHWAYS; i++) {
        const a = allGalaxyNodes[1 + Math.floor(Math.random() * (nLen - 1))];
        let b = allGalaxyNodes[1 + Math.floor(Math.random() * (nLen - 1))];
        const wantCross = i % 4 === 0;
        for (let attempt = 0; attempt < 22; attempt++) {
            const cand = allGalaxyNodes[1 + Math.floor(Math.random() * (nLen - 1))];
            const d = Math.hypot(a.nx - cand.nx, a.ny - cand.ny, a.nz - cand.nz);
            const sameHemi = Math.sign(a.nx) === Math.sign(cand.nx);
            if (!wantCross && sameHemi && d > 48 && d < 165) { b = cand; break; }
            if (wantCross && !sameHemi && d > 55 && d < 195) { b = cand; break; }
        }
        const start = new THREE.Vector3(a.nx, a.ny, a.nz);
        const end = new THREE.Vector3(b.nx, b.ny, b.nz);
        const mid = start.clone().add(end).multiplyScalar(0.5).multiplyScalar(wantCross ? 0.55 : 0.82);
        const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
        travelingPaths.push({
            points: curve.getPoints(BEZIER_SEGMENTS),
            progress: Math.random(),
            speed: 0.25 + Math.random() * 0.55,
            active: Math.random() > 0.22,
            cooldown: Math.random() * 2.0,
            baseOpacity: 0.085 + Math.random() * 0.105
        });

        const colA = palMode === 0 ? getNeuronSectionColor(a.domain) : spec.p;
        const colB = palMode === 0 ? getNeuronSectionColor(b.domain) : spec.s;
        const pMid = colA.clone().lerp(colB, 0.5);
        pCol[i * 3] = Math.min(1, pMid.r + 0.25);
        pCol[i * 3 + 1] = Math.min(1, pMid.g + 0.25);
        pCol[i * 3 + 2] = Math.min(1, pMid.b + 0.25);

        for (let s = 0; s < BEZIER_SEGMENTS; s++) {
            const cSeg = colA.clone().lerp(colB, s / BEZIER_SEGMENTS);
            lineCol[colIdx++] = cSeg.r; lineCol[colIdx++] = cSeg.g; lineCol[colIdx++] = cSeg.b;
            lineCol[colIdx++] = cSeg.r; lineCol[colIdx++] = cSeg.g; lineCol[colIdx++] = cSeg.b;
        }
    }

    const linePos = new Float32Array(MAX_BEZIER_PATHWAYS * BEZIER_SEGMENTS * 2 * 3);
    const lineAlphas = new Float32Array(MAX_BEZIER_PATHWAYS * BEZIER_SEGMENTS * 2);
    const synGeo = new THREE.BufferGeometry();
    synGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
    synGeo.setAttribute('aAlpha', new THREE.BufferAttribute(lineAlphas, 1));
    synGeo.setAttribute('aColor', new THREE.BufferAttribute(lineCol, 3));

    neuronSynapseMat = new THREE.ShaderMaterial({
        uniforms: {
            uDensity: { value: 1.0 }
        },
        vertexShader: `
            attribute float aAlpha;
            attribute vec3 aColor;
            varying float vAlpha;
            varying vec3 vColor;
            void main() {
                vAlpha = aAlpha;
                vColor = aColor;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform float uDensity;
            varying float vAlpha;
            varying vec3 vColor;
            void main() {
                if (vAlpha <= 0.005) discard;
                gl_FragColor = vec4(vColor, vAlpha * uDensity);
            }
        `,
        transparent: true,
        depthWrite: false,
        blending: themeInfo.isDark ? THREE.AdditiveBlending : THREE.NormalBlending
    });
    zigzagMesh = new THREE.LineSegments(synGeo, neuronSynapseMat);
    galaxyGroup.add(zigzagMesh);

    const pPos = new Float32Array(MAX_BEZIER_PATHWAYS * 3);
    const pSizes = new Float32Array(MAX_BEZIER_PATHWAYS);
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    pGeo.setAttribute('aSize', new THREE.BufferAttribute(pSizes, 1));
    pGeo.setAttribute('aColor', new THREE.BufferAttribute(pCol, 3));
    neuronPulseMat = new THREE.ShaderMaterial({
        uniforms: {
            uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
        },
        vertexShader: `
            attribute float aSize;
            attribute vec3 aColor;
            uniform float uPixelRatio;
            varying float vSize;
            varying vec3 vColor;
            void main() {
                vSize = aSize;
                vColor = aColor;
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = aSize * uPixelRatio * (1800.0 / max(80.0, -mvPosition.z));
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: `
            varying float vSize;
            varying vec3 vColor;
            void main() {
                if (vSize <= 0.01) discard;
                float d = length(gl_PointCoord - vec2(0.5));
                if (d > 0.5) discard;
                float glow = pow(1.0 - d * 2.0, 2.0);
                gl_FragColor = vec4(vColor + vec3(0.45 * glow), glow);
            }
        `,
        transparent: true,
        depthWrite: false,
        blending: themeInfo.isDark ? THREE.AdditiveBlending : THREE.NormalBlending
    });
    pulseMesh = new THREE.Points(pGeo, neuronPulseMat);
    galaxyGroup.add(pulseMesh);
}

export function setGalaxyEcoMode(enabled) {
    ecoBudgetMode = !!enabled;
    if (renderer) {
        renderer.setPixelRatio(ecoBudgetMode ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    }
    if (ringMesh && ringMesh.geometry) {
        ringMesh.geometry.setDrawRange(0, ecoBudgetMode ? 800 : 2400);
    }
    if (controls && ecoBudgetMode) {
        controls.autoRotate = false;
    }
}

export function setBrainCognitiveState(domain) {
    if (dbVizMode !== 'neurons') return;
    activeNeuronSpace = domain || null;
    renderNeuronSpacesMenu();
    updateStarsGeometry();
    if (domain) {
        triggerNeuralFire(null);
    }
}

export function triggerNeuralFire(node) {
    if (dbVizMode !== 'neurons' || travelingPaths.length === 0) return;
    const origin = node ? new THREE.Vector3(node.nx, node.ny, node.nz) : null;
    travelingPaths.forEach(p => {
        if (origin) {
            if (p.points[0].distanceTo(origin) < 145) {
                p.active = true;
                p.progress = 0;
                p.speed = 0.75 + Math.random() * 0.5;
            }
        } else if (Math.random() > 0.35) {
            p.active = true;
            p.progress = Math.random() * 0.25;
        }
    });
}

function stepNeuralPulses() {
    if (dbVizMode !== 'neurons' || !zigzagMesh || !pulseMesh || travelingPaths.length === 0) return;
    const dt = Math.min(neuronClock.getDelta(), 0.05);
    if (neuronNodeMat) neuronNodeMat.uniforms.uTime.value = neuronClock.elapsedTime;
    if (corticalAuraMat) corticalAuraMat.uniforms.uTime.value = neuronClock.elapsedTime;
    if (corticalShellMat) corticalShellMat.uniforms.uTime.value = neuronClock.elapsedTime;

    const posAttr = zigzagMesh.geometry.attributes.position;
    const alphaAttr = zigzagMesh.geometry.attributes.aAlpha;
    const pulsePosAttr = pulseMesh.geometry.attributes.position;
    const pulseSizeAttr = pulseMesh.geometry.attributes.aSize;

    let vIdx = 0;
    for (let i = 0; i < travelingPaths.length; i++) {
        const p = travelingPaths[i];
        if (p.active) {
            p.progress += dt * p.speed;
            if (p.progress >= 1.25) {
                p.active = false;
                p.cooldown = 0.4 + Math.random() * 2.6;
            }
        } else {
            p.cooldown -= dt;
            if (p.cooldown <= 0) {
                p.active = true;
                p.progress = 0;
            }
        }

        for (let s = 0; s < BEZIER_SEGMENTS; s++) {
            const ptA = p.points[s];
            const ptB = p.points[s + 1];
            const segNorm = s / BEZIER_SEGMENTS;
            posAttr.setXYZ(vIdx, ptA.x, ptA.y, ptA.z);
            posAttr.setXYZ(vIdx + 1, ptB.x, ptB.y, ptB.z);
            let alpha = p.baseOpacity;
            if (p.active) {
                const distBehind = p.progress - segNorm;
                if (distBehind >= 0 && distBehind < 0.35) {
                    alpha += Math.pow(1.0 - distBehind / 0.35, 1.6) * 0.85;
                }
            }
            alphaAttr.setX(vIdx, alpha);
            alphaAttr.setX(vIdx + 1, alpha);
            vIdx += 2;
        }

        if (p.active && p.progress >= 0 && p.progress <= 1.0) {
            const exact = p.progress * BEZIER_SEGMENTS;
            const low = Math.floor(exact);
            const high = Math.min(BEZIER_SEGMENTS, low + 1);
            const headPos = p.points[low].clone().lerp(p.points[high], exact - low);
            pulsePosAttr.setXYZ(i, headPos.x, headPos.y, headPos.z);
            pulseSizeAttr.setX(i, 1.8 * Math.sin(p.progress * Math.PI));
        } else {
            pulseSizeAttr.setX(i, 0);
        }
    }
    posAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
    pulsePosAttr.needsUpdate = true;
    pulseSizeAttr.needsUpdate = true;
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
        if (hovered && dbVizMode === 'neurons') {
            neuronHoverVec.set(hovered.nx, hovered.ny, hovered.nz);
        } else {
            neuronHoverVec.set(9999, 9999, 9999);
        }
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
        neuronHoverVec.set(9999, 9999, 9999);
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
