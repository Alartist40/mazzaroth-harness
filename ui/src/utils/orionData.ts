export type Subject = 'bible' | 'egw' | 'jym' | 'botany' | 'astronomy';

export interface StudyCard {
  id: string;
  num: string;
  title: string;
  subject: Subject;
  rarity: 'Common' | 'Rare' | 'Gold' | 'Celestial';
  ref: string;
  fact: string;
}

export const RANK_LADDER = [
  { name: 'Initiate', minXp: 0, badge: 'I' },
  { name: 'Seeker', minXp: 100, badge: 'II' },
  { name: 'Ranger', minXp: 250, badge: 'III' },
  { name: 'Pathfinder', minXp: 500, badge: 'IV' },
  { name: 'Voyager', minXp: 850, badge: 'V' },
  { name: 'Star-Tracker', minXp: 1300, badge: 'VI' },
  { name: 'Orion Knight', minXp: 1900, badge: 'VII' },
  { name: 'Master Guide', minXp: 2600, badge: 'VIII' },
] as const;

export function getRankForXp(xp: number) {
  let cur: (typeof RANK_LADDER)[number] = RANK_LADDER[0];
  for (const r of RANK_LADDER) {
    if (xp >= r.minXp) cur = r;
  }
  const idx = RANK_LADDER.indexOf(cur);
  const next = RANK_LADDER[idx + 1] || null;
  return { cur, next };
}

export const EXPANDED_STUDY_CARDS: StudyCard[] = [
  { id: 'c01', num: '#001', title: 'Shepherd’s Harp', subject: 'bible', rarity: 'Common', ref: 'Psalms 23:1', fact: 'The Lord is my shepherd; I shall not want.' },
  { id: 'c02', num: '#002', title: 'Fiery Furnace', subject: 'bible', rarity: 'Rare', ref: 'Daniel 3:25', fact: 'Four men loosed, walking in the midst of the fire.' },
  { id: 'c03', num: '#003', title: 'New Jerusalem', subject: 'bible', rarity: 'Celestial', ref: 'Revelation 21:1', fact: 'Twelve gates of pearl and foundations of precious stone.' },
  { id: 'c04', num: '#004', title: 'Olive Branch', subject: 'egw', rarity: 'Common', ref: 'Steps to Christ', fact: 'Nature and revelation alike testify of God’s love.' },
  { id: 'c05', num: '#005', title: 'Galilean Calm', subject: 'egw', rarity: 'Gold', ref: 'Desire of Ages', fact: 'Peace, be still — the tempestuous sea obeyed.' },
  { id: 'c06', num: '#006', title: 'Bowline Loop', subject: 'jym', rarity: 'Common', ref: 'Pioneering', fact: 'Non-slipping rescue loop that unties cleanly under load.' },
  { id: 'c07', num: '#007', title: 'Compass Bearing', subject: 'jym', rarity: 'Rare', ref: 'Navigation', fact: 'Align orienting arrow with north needle away from metal.' },
  { id: 'c08', num: '#008', title: 'Yarrow Poultice', subject: 'botany', rarity: 'Common', ref: 'Achillea millefolium', fact: 'Feathery-leaved field hemostatic for minor cuts.' },
  { id: 'c09', num: '#009', title: 'Hemlock Warning', subject: 'botany', rarity: 'Gold', ref: 'Conium maculatum', fact: 'Purple-spotted hollow hairless stem — toxic look-alike.' },
  { id: 'c10', num: '#010', title: 'Orion’s Belt', subject: 'astronomy', rarity: 'Rare', ref: 'Job 38:31', fact: 'Alnitak, Alnilam, and Mintaka span the celestial equator.' },
  { id: 'c11', num: '#011', title: 'Polaris Beacon', subject: 'astronomy', rarity: 'Gold', ref: 'Ursa Minor', fact: 'Aligns within 1° of Earth’s north rotational pole.' },
  { id: 'c12', num: '#012', title: 'Vega Zenith', subject: 'astronomy', rarity: 'Celestial', ref: 'Lyra · α Lyr', fact: 'Zero-magnitude summer triangle anchor star 25 ly away.' },
  { id: 'c13', num: '#013', title: 'Noah’s Ark', subject: 'bible', rarity: 'Common', ref: 'Genesis 6:14', fact: 'Gopher wood vessel 300 cubits long.' },
  { id: 'c14', num: '#014', title: 'Sling of Elah', subject: 'bible', rarity: 'Rare', ref: '1 Samuel 17:49', fact: 'David chose five smooth stones from the brook.' },
  { id: 'c15', num: '#015', title: 'Elijah’s Altar', subject: 'bible', rarity: 'Gold', ref: '1 Kings 18:38', fact: 'Twelve stones repaired the altar on Mount Carmel.' },
  { id: 'c16', num: '#016', title: 'Patmos Vision', subject: 'bible', rarity: 'Celestial', ref: 'Revelation 1:10', fact: 'Golden lampstands and seven stars in Christ’s hand.' },
  { id: 'c17', num: '#017', title: 'Rainbow Promise', subject: 'bible', rarity: 'Common', ref: 'Genesis 9:13', fact: 'Token of the everlasting covenant in the cloud.' },
  { id: 'c18', num: '#018', title: 'Morning Watch', subject: 'egw', rarity: 'Common', ref: 'Education', fact: 'Begin each day with quiet scripture reflection.' },
  { id: 'c19', num: '#019', title: 'City on a Hill', subject: 'egw', rarity: 'Rare', ref: 'Mount of Blessing', fact: 'A humble life of service shines brightest in darkness.' },
  { id: 'c20', num: '#020', title: 'Great Controversy', subject: 'egw', rarity: 'Gold', ref: 'Great Controversy', fact: 'The eternal conflict between truth and error ends in peace.' },
  { id: 'c21', num: '#021', title: 'Eight Laws', subject: 'egw', rarity: 'Rare', ref: 'Ministry of Healing', fact: 'Pure air, sunlight, rest, exercise, water, nutrition, temperance, trust.' },
  { id: 'c22', num: '#022', title: 'Square Knot', subject: 'jym', rarity: 'Common', ref: 'Knot Tying', fact: 'Right over left, left over right — joins two equal ropes.' },
  { id: 'c23', num: '#023', title: 'Clove Hitch', subject: 'jym', rarity: 'Rare', ref: 'Pioneering', fact: 'Anchors a line around a post or spar for lashing.' },
  { id: 'c24', num: '#024', title: 'Naismith Rule', subject: 'jym', rarity: 'Gold', ref: 'Hiking', fact: '5 km/h flat pace plus 1 hour per 600 m of ascent.' },
  { id: 'c25', num: '#025', title: 'Morse SOS', subject: 'jym', rarity: 'Common', ref: 'Signaling', fact: 'Three dots, three dashes, three dots (... --- ...).' },
  { id: 'c26', num: '#026', title: 'Broadleaf Plantain', subject: 'botany', rarity: 'Common', ref: 'Plantago major', fact: 'Parallel-veined basal leaves soothe insect stings.' },
  { id: 'c27', num: '#027', title: 'White Pine Tea', subject: 'botany', rarity: 'Common', ref: 'Pinus strobus', fact: 'Steeped 5-needle clusters yield winter Vitamin C.' },
  { id: 'c28', num: '#028', title: 'White Willow Bark', subject: 'botany', rarity: 'Rare', ref: 'Salix alba', fact: 'Natural salicin precursor used for fever and pain.' },
  { id: 'c29', num: '#029', title: 'Stinging Nettle', subject: 'botany', rarity: 'Rare', ref: 'Urtica dioica', fact: 'Boiled spring greens rich in iron and protein.' },
  { id: 'c30', num: '#030', title: 'Cattail Marsh', subject: 'botany', rarity: 'Gold', ref: 'Typha latifolia', fact: 'Edible rhizome starch and dry seed-fluff tinder.' },
  { id: 'c31', num: '#031', title: 'Pleiades Seven', subject: 'astronomy', rarity: 'Rare', ref: 'Job 38:31', fact: 'Open star cluster M45 in Taurus bound by gravity.' },
  { id: 'c32', num: '#032', title: 'Southern Cross', subject: 'astronomy', rarity: 'Gold', ref: 'Crux', fact: 'Points 4.5× its long axis toward the South Celestial Pole.' },
  { id: 'c33', num: '#033', title: 'Sirius Spark', subject: 'astronomy', rarity: 'Common', ref: 'Canis Major', fact: 'Brightest star in Earth’s night sky at magnitude −1.46.' },
  { id: 'c34', num: '#034', title: 'Saturn Rings', subject: 'astronomy', rarity: 'Rare', ref: 'Solar System', fact: 'Water-ice ring particles spanning 282,000 km.' },
  { id: 'c35', num: '#035', title: 'Andromeda M31', subject: 'astronomy', rarity: 'Celestial', ref: 'Deep Sky', fact: 'Nearest spiral galaxy 2.5 million light-years away.' },
  { id: 'c36', num: '#036', title: 'Halley Return', subject: 'astronomy', rarity: 'Gold', ref: 'Comets', fact: 'Periodic comet returning to inner solar system every ~76 years.' },
];

export const MORSE_DRILLS_EXT = [
  { code: '... --- ...', ans: 'SOS', hint: 'International distress signal' },
  { code: '.-. ..- - ....', ans: 'RUTH', hint: 'Book of loyalty in the Old Testament' },
  { code: '--- .-. .. --- -.', ans: 'ORION', hint: 'Winter constellation in Job 38:31' },
  { code: '-.-. .- -- .--.', ans: 'CAMP', hint: 'Pathfinder outdoor base' },
  { code: '... - .- .-.', ans: 'STAR', hint: 'Polaris or Vega' },
  { code: '.-- .- - . .-.', ans: 'WATER', hint: 'First survival priority' },
  { code: '..-. .. .-. .', ans: 'FIRE', hint: 'Warmth and boiling source' },
  { code: '.... --- .--. .', ans: 'HOPE', hint: 'Anchor of the soul' },
  { code: '.--. . .- -.-. .', ans: 'PEACE', hint: 'Calm after the storm' },
  { code: '-.- -. --- -', ans: 'KNOT', hint: 'Bowline or Square' },
  { code: '-- .- .--.', ans: 'MAP', hint: 'Terra navigation chart' },
  { code: '.-.. .. --. .... -', ans: 'LIGHT', hint: 'Created on Day 1' },
];

export const BOTANY_TRIAGE_EXT = [
  { plant: 'Broadleaf Plantain (Plantago major)', kind: 'Medicinal' as const, clue: 'Parallel veins; draws out bee stings & blisters.' },
  { plant: 'Poison Hemlock (Conium maculatum)', kind: 'Toxic' as const, clue: 'Smooth hollow stem with purple blotches & musty odor.' },
  { plant: 'White Pine Needles (Pinus strobus)', kind: 'Edible' as const, clue: 'Soft bundles of 5 needles; rich Vitamin C winter tea.' },
  { plant: 'Foxglove (Digitalis purpurea)', kind: 'Toxic' as const, clue: 'Tall purple bell spikes containing cardiac glycosides.' },
  { plant: 'Yarrow (Achillea millefolium)', kind: 'Medicinal' as const, clue: 'Feathery leaves used as a rapid field hemostatic.' },
  { plant: 'Dandelion (Taraxacum officinale)', kind: 'Edible' as const, clue: 'Hollow single-flower stem with milky sap; edible greens.' },
  { plant: 'White Willow (Salix alba)', kind: 'Medicinal' as const, clue: 'Inner bark contains salicin for pain and fever.' },
  { plant: 'Deadly Nightshade (Atropa belladonna)', kind: 'Toxic' as const, clue: 'Shiny black berries with star-shaped calyx — fatal.' },
  { plant: 'Cattail (Typha latifolia)', kind: 'Edible' as const, clue: 'Marsh plant with starchy root and flash-tinder fluff.' },
  { plant: 'Stinging Nettle (Urtica dioica)', kind: 'Edible' as const, clue: 'Serrated leaves; boiling neutralizes stingers into high-protein greens.' },
];

export const TIMELINE_EVENTS_EXT = [
  { id: 'e1', year: -4004, label: 'Creation & Eden (Gen 1)' },
  { id: 'e2', year: -2348, label: 'Noah’s Ark & Rainbow Covenant (Gen 9)' },
  { id: 'e3', year: -1446, label: 'Exodus & Mount Sinai (Exod 20)' },
  { id: 'e4', year: -1000, label: 'King David & Jerusalem (2 Sam 5)' },
  { id: 'e5', year: -605, label: 'Daniel in Babylon (Dan 1–2)' },
  { id: 'e6', year: 31, label: 'Resurrection & Pentecost (Acts 2)' },
  { id: 'e7', year: 95, label: 'John on Patmos (Rev 1)' },
  { id: 'e8', year: 1844, label: 'Sanctuary & Advent Awakening' },
];

export const FAMILY_QUIZ_EXT = [
  { q: 'Which star lies within 1° of Earth’s north rotational pole?', opts: ['Vega', 'Polaris', 'Sirius', 'Betelgeuse'], ans: 1, sub: 'astronomy' as const },
  { q: 'Which knot forms a non-slipping rescue loop that unties easily after heavy load?', opts: ['Granny Knot', 'Bowline', 'Overhand', 'Slip Knot'], ans: 1, sub: 'jym' as const },
  { q: 'How long should backcountry water be at a rolling boil to disinfect?', opts: ['10 sec', '1 min (3 min high alt)', '15 min', 'No boil needed'], ans: 1, sub: 'botany' as const },
  { q: 'Which prophet interpreted Nebuchadnezzar’s metallic statue dream?', opts: ['Jonah', 'Daniel', 'Amos', 'Hosea'], ans: 1, sub: 'bible' as const },
  { q: 'Which plant has purple-spotted hollow stems and is deadly toxic?', opts: ['Yarrow', 'Plantain', 'Poison Hemlock', 'Dandelion'], ans: 2, sub: 'botany' as const },
  { q: 'Which EGW book focuses on the life and ministry of Jesus Christ?', opts: ['Steps to Christ', 'The Desire of Ages', 'Education', 'Patriarchs'], ans: 1, sub: 'egw' as const },
  { q: 'How many stars form Orion’s Belt?', opts: ['Two', 'Three', 'Five', 'Seven'], ans: 1, sub: 'astronomy' as const },
  { q: 'Which knot joins two ropes of equal thickness?', opts: ['Square Knot', 'Clove Hitch', 'Figure-8', 'Timber Hitch'], ans: 0, sub: 'jym' as const },
  { q: 'Who led Israel across the Jordan River into Canaan?', opts: ['Moses', 'Aaron', 'Joshua', 'Gideon'], ans: 2, sub: 'bible' as const },
  { q: 'Which vitamin is abundant in White Pine needle tea?', opts: ['Vitamin B12', 'Vitamin C', 'Vitamin D', 'Vitamin K'], ans: 1, sub: 'botany' as const },
  { q: 'Which constellation helps locate the South Celestial Pole?', opts: ['Crux (Southern Cross)', 'Ursa Major', 'Lyra', 'Cassiopeia'], ans: 0, sub: 'astronomy' as const },
  { q: 'What is the international Morse distress signal?', opts: ['.- .-.', '... --- ...', '-.- -.-', '--- ... ---'], ans: 1, sub: 'jym' as const },
];

export function playBeatPulse(accent = false) {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = accent ? 'triangle' : 'sine';
    osc.frequency.value = accent ? 660 : 440;
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.09);
    setTimeout(() => ctx.close().catch(() => {}), 150);
  } catch {}
}
