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
  { code: '..-. .- .. - ....', ans: 'FAITH', hint: 'Substance of things hoped for (Heb 11:1)' },
  { code: '--. .-. .- -.-. .', ans: 'GRACE', hint: 'Unmerited favor of God' },
  { code: '- .-. ..- - ....', ans: 'TRUTH', hint: 'Thy word is ___ (John 17:17)' },
  { code: '.- .-. -.-', ans: 'ARK', hint: 'Vessel of Noah or Covenant chest' },
  { code: '... .. -. .- ..', ans: 'SINAI', hint: 'Mountain of the Ten Commandments' },
  { code: '...- . --. .-', ans: 'VEGA', hint: 'Zero-magnitude star in Lyra' },
  { code: '- . -. -', ans: 'TENT', hint: 'Wilderness shelter' },
  { code: '.-. --- .--. .', ans: 'ROPE', hint: 'Cordage for lashings and knots' },
  { code: '.... . .-.. .--.', ans: 'HELP', hint: 'Emergency assistance call' },
  { code: '.-.. .- -- .--.', ans: 'LAMP', hint: 'Thy word is a ___ unto my feet' },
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
  { plant: 'German Chamomile (Matricaria chamomilla)', kind: 'Medicinal' as const, clue: 'Hollow conical gold flower center; gentle calming tea.' },
  { plant: 'Water Hemlock (Cicuta maculata)', kind: 'Toxic' as const, clue: 'Wetland umbel with chambered rootstock — violently toxic.' },
  { plant: 'Wood Sorrel (Oxalis acetosella)', kind: 'Edible' as const, clue: 'Heart-shaped shamrock leaflets with lemony tartness in small amounts.' },
  { plant: 'Peppermint (Mentha × piperita)', kind: 'Medicinal' as const, clue: 'Square stem, opposite leaves, cooling menthol aroma for digestion.' },
  { plant: 'Death Camas (Zigadenus venenosus)', kind: 'Toxic' as const, clue: 'Onion-like bulb WITHOUT onion smell — deadly alkaloid lookalike.' },
  { plant: 'Chickweed (Stellaria media)', kind: 'Edible' as const, clue: 'Single line of fine hairs switching sides at each stem node.' },
  { plant: 'Calendula (Calendula officinalis)', kind: 'Medicinal' as const, clue: 'Resinous golden-orange petals used in skin-healing salves.' },
  { plant: 'Castor Bean (Ricinus communis)', kind: 'Toxic' as const, clue: 'Spiny capsules holding mottled seeds containing lethal ricin.' },
  { plant: 'Wild Blackberry (Rubus fruticosus)', kind: 'Edible' as const, clue: 'Thorny bramble canes bearing aggregate dark summer berries.' },
  { plant: 'Oleander (Nerium oleander)', kind: 'Toxic' as const, clue: 'Evergreen shrub; even smoke from burning branches is poisonous.' },
];

export const TIMELINE_EVENTS_EXT = [
  { id: 'e1', year: -4004, label: 'Creation & Eden (Gen 1)' },
  { id: 'e2', year: -2348, label: 'Noah’s Ark & Rainbow Covenant (Gen 9)' },
  { id: 'e2b', year: -2091, label: 'Abraham Called from Ur (Gen 12)' },
  { id: 'e2c', year: -1876, label: 'Joseph Preserves Egypt in Famine (Gen 45)' },
  { id: 'e3', year: -1446, label: 'Exodus & Mount Sinai (Exod 20)' },
  { id: 'e3b', year: -1406, label: 'Joshua Crosses the Jordan (Josh 3)' },
  { id: 'e4', year: -1000, label: 'King David & Jerusalem (2 Sam 5)' },
  { id: 'e4b', year: -966, label: 'Solomon Builds the First Temple (1 Kgs 6)' },
  { id: 'e4c', year: -850, label: 'Elijah on Mount Carmel (1 Kgs 18)' },
  { id: 'e5', year: -605, label: 'Daniel in Babylon (Dan 1–2)' },
  { id: 'e5b', year: -457, label: 'Artaxerxes Decree & Ezra/Nehemiah (Dan 9:25)' },
  { id: 'e5c', year: -4, label: 'Birth of Jesus in Bethlehem (Luke 2)' },
  { id: 'e6', year: 31, label: 'Resurrection & Pentecost (Acts 2)' },
  { id: 'e7', year: 95, label: 'John on Patmos (Rev 1)' },
  { id: 'e7b', year: 1517, label: 'Reformation Sola Scriptura Renewal' },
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
  { q: 'Which three items were kept inside the Ark of the Covenant?', opts: ['Manna, Rod, Tablets', 'Crown, Sword, Cup', 'Scroll, Ring, Harp', 'Oil, Bread, Salt'], ans: 0, sub: 'bible' as const },
  { q: 'What does the S.T.O.P. survival acronym stand for when lost?', opts: ['Sprint, Turn, Shout, Pray', 'Sit, Think, Observe, Plan', 'Sleep, Tent, Orient, Pack', 'Signal, Track, Climb, Pace'], ans: 1, sub: 'jym' as const },
  { q: 'Which star in Orion’s Belt rises nearly due East everywhere on Earth?', opts: ['Betelgeuse', 'Rigel', 'Mintaka', 'Aldebaran'], ans: 2, sub: 'astronomy' as const },
  { q: 'How many parallel veins typically run through a Broadleaf Plantain leaf?', opts: ['1 central only', '5 to 7 parallel', '20 net veins', 'None'], ans: 1, sub: 'botany' as const },
  { q: 'In what year did Artaxerxes issue the decree anchoring Daniel 9:25?', opts: ['605 BC', '538 BC', '457 BC', '331 BC'], ans: 2, sub: 'bible' as const },
  { q: 'Which EGW classic begins "Nature and revelation alike testify of God’s love"?', opts: ['Steps to Christ', 'Ministry of Healing', 'Child Guidance', 'Evangelism'], ans: 0, sub: 'egw' as const },
  { q: 'Which friction hitch tensions a tent guyline and slides to adjust?', opts: ['Bowline', 'Taut-Line Hitch', 'Sheet Bend', 'Overhand'], ans: 1, sub: 'jym' as const },
  { q: 'Which planet has the most prominent water-ice ring system?', opts: ['Mars', 'Mercury', 'Saturn', 'Venus'], ans: 2, sub: 'astronomy' as const },
  { q: 'On which island did the Apostle John write the Book of Revelation?', opts: ['Cyprus', 'Crete', 'Patmos', 'Malta'], ans: 2, sub: 'bible' as const },
  { q: 'What stem shape is characteristic of the Mint family (Lamiaceae)?', opts: ['Square 4-angled', 'Hollow round', 'Triangular', 'Flat ribbon'], ans: 0, sub: 'botany' as const },
  { q: 'How many sharp whistle blasts signal universal backcountry distress?', opts: ['One long', 'Two short', 'Three sharp blasts', 'Five rapid'], ans: 2, sub: 'jym' as const },
  { q: 'Which book of EGW outlines the 8 natural remedies (NEWSTART principles)?', opts: ['The Ministry of Healing', 'Acts of the Apostles', 'Prophets and Kings', 'Story of Redemption'], ans: 0, sub: 'egw' as const },
];

export const BIBLE_BOOK_CANON = [
  'Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'Ruth',
  '1 Samuel', '2 Samuel', '1 Kings', '2 Kings', 'Ezra', 'Nehemiah', 'Esther', 'Job',
  'Psalms', 'Proverbs', 'Ecclesiastes', 'Isaiah', 'Jeremiah', 'Daniel', 'Jonah', 'Micah',
  'Matthew', 'Mark', 'Luke', 'John', 'Acts', 'Romans', '1 Corinthians', 'Ephesians',
  'Philippians', 'Hebrews', 'James', '1 Peter', '1 John', 'Revelation',
];

export const SURVIVAL_BLITZ_DRILLS = [
  { scenario: 'Rescue loop around waist that will NOT slip under load?', opts: ['Bowline', 'Square Knot', 'Clove Hitch'], ans: 0, sub: 'jym' as const },
  { scenario: 'Separated from patrol in thick mountain fog?', opts: ['Run downhill fast', 'S.T.O.P. & 3 whistle blasts', 'Climb steepest cliff'], ans: 1, sub: 'jym' as const },
  { scenario: 'Boiling stream water at 2,400m alpine camp?', opts: ['30 seconds', '3 full minutes', 'Warm to 60°C'], ans: 1, sub: 'jym' as const },
  { scenario: 'Bee sting on trail — safe parallel-veined poultice leaf?', opts: ['Broadleaf Plantain', 'Poison Hemlock', 'Foxglove'], ans: 0, sub: 'botany' as const },
  { scenario: 'Clear winter night — find Northern latitude angle?', opts: ['Measure Polaris altitude', 'Follow Venus', 'Track Moon phase'], ans: 0, sub: 'astronomy' as const },
  { scenario: 'Start a square lashing on a vertical timber spar?', opts: ['Clove Hitch', 'Granny Knot', 'Overhand'], ans: 0, sub: 'jym' as const },
  { scenario: 'Severe limb arterial bleeding in backcountry?', opts: ['Proximal windlass tourniquet', 'Cold river soak', 'Loose bandana'], ans: 0, sub: 'jym' as const },
  { scenario: 'Which sanctuary vessel held the Manna and Ten Commandments?', opts: ['Table of Showbread', 'Ark of the Covenant', 'Bronze Laver'], ans: 1, sub: 'bible' as const },
  { scenario: 'Hypothermic hiker shivering uncontrollably in wet cotton?', opts: ['Dry wool + insulated vapor wrap', 'Rub snow on skin', 'Walk faster in rain'], ans: 0, sub: 'jym' as const },
  { scenario: 'White umbrella flower with purple-blotched smooth hollow stem?', opts: ['DO NOT TOUCH (Hemlock)', 'Brew tea', 'Salad green'], ans: 0, sub: 'botany' as const },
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
