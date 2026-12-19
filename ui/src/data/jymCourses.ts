// TYPES & INTERFACES (Ready for your Offline / Backend API integration)
// ============================================================================

export type ScoutRankId = 'adventurer' | 'friend-companion' | 'explorer-ranger' | 'voyager-guide';

export interface ScoutRank {
  id: ScoutRankId;
  name: string;
  ageRange: string;
  code: string;
  description: string;
}

export interface ContentBlock {
  id: string;
  type: 'heading' | 'paragraph' | 'image' | 'callout';
  content: string;
  caption?: string;
}

export interface HighlightItem {
  id: string;
  blockId: string;
  text: string;
  color: 'gold' | 'teal' | 'rose';
  note?: string;
}

export interface ModuleItem {
  id: string;
  number: string;
  title: string;
  duration: string;
  completed: boolean;
  badgeTitle: string;
  blocks: ContentBlock[];
}

export interface Course {
  id: string;
  rankId: ScoutRankId;
  title: string;
  category: 'Fieldcraft' | 'Navigation' | 'First Aid' | 'Pioneering' | 'Nature' | 'Leadership';
  description: string;
  instructor: string;
  instructorRole: string;
  totalModules: number;
  completedModules: number;
  estimatedHours: number;
  difficulty: 'Tier I // Basic' | 'Tier II // Field' | 'Tier III // Master';
  accentColor: string;
  badgeColor: string;
  iconType: 'tent' | 'compass' | 'heart' | 'wrench' | 'flame' | 'shield';
  isBookmarked: boolean;
  badgeName: string;
  modules: ModuleItem[];
}

export type NavTab = 'explore' | 'my-learning' | 'bookmarks' | 'badges' | 'manuals' | 'settings';

// ============================================================================
// SCOUT RANK LEVELS (Age-Group Progression Structure)
// ============================================================================

export const SCOUT_RANKS: ScoutRank[] = [
  {
    id: 'adventurer',
    name: 'Adventurer',
    ageRange: 'Ages 6–9',
    code: 'GRD.01',
    description: 'Busy Bee, Sunbeam, Builder & Helping Hand — creation wonder, Bible basics, and family care.',
  },
  {
    id: 'friend-companion',
    name: 'Friend & Companion',
    ageRange: 'Ages 10–11',
    code: 'GRD.02',
    description: 'Friend & Companion — foundational knots, campcraft, Mark & Exodus study, and first aid.',
  },
  {
    id: 'explorer-ranger',
    name: 'Explorer & Ranger',
    ageRange: 'Ages 12–13',
    code: 'GRD.03',
    description: 'Explorer & Ranger — backcountry navigation, water purification, pioneering, and Daniel/Revelation.',
  },
  {
    id: 'voyager-guide',
    name: 'Voyager & Guide',
    ageRange: 'Ages 14–16+',
    code: 'GRD.04',
    description: 'Voyager, Guide & Master Guide — health principles, expedition leadership, teaching honors, and mission.',
  },
];

// ============================================================================
// MOCK DATA PLACEHOLDERS (Offline Handbook Chapters, Images & Merit Badges)
// ============================================================================

export const INITIAL_COURSES: Course[] = [
  {
    id: 'course-1',
    rankId: 'adventurer',
    title: 'Backyard Trail Signs & Safe Knots',
    category: 'Fieldcraft',
    description:
      'Learn how to tie essential starter knots, read natural trail markers, and pack a day-hike kit safely.',
    instructor: 'Pack Leader Rowan',
    instructorRole: 'Cubmaster',
    totalModules: 3,
    completedModules: 2,
    estimatedHours: 3,
    difficulty: 'Tier I // Basic',
    accentColor: 'border-[#F3C64F]/40 text-[#F3C64F] bg-[#F3C64F]/10',
    badgeColor: 'border-[#F3C64F]/40 text-[#F3C64F] bg-[#F3C64F]/10',
    iconType: 'tent',
    isBookmarked: true,
    badgeName: 'Trailblazer Cub',
    modules: [
      {
        id: 'm1',
        number: '01',
        title: 'The Square Knot & Overhand Loop',
        duration: '20 min',
        completed: true,
        badgeTitle: 'Knot Novice',
        blocks: [
          {
            id: 'b1-1',
            type: 'heading',
            content: '1. Understanding Rope Anatomy',
          },
          {
            id: 'b1-2',
            type: 'paragraph',
            content:
              'Every piece of cordage has two primary parts: the standing part (the long inactive section) and the working end (the active end used to form bends and loops). Before tying any knot, inspect the sheath for fraying or moisture damage.',
          },
          {
            id: 'b1-3',
            type: 'image',
            content: 'DIAGRAM_SLOT // SQUARE_KNOT_STEP_BY_STEP.SVG',
            caption: 'Fig 1.1 — Right over left, then left over right. Notice how both working ends exit parallel.',
          },
          {
            id: 'b1-4',
            type: 'callout',
            content:
              'FIELD RULE: A proper Square Knot (Reef Knot) lies completely flat. If the loops twist vertically, you have tied a Granny Knot, which can slip under tension.',
          },
        ],
      },
      {
        id: 'm2',
        number: '02',
        title: 'Reading Sticks, Stones & Trail Cairns',
        duration: '25 min',
        completed: true,
        badgeTitle: 'Tracker Eye',
        blocks: [
          {
            id: 'b2-1',
            type: 'heading',
            content: 'Leaving Leave-No-Trace Directional Markers',
          },
          {
            id: 'b2-2',
            type: 'paragraph',
            content:
              'Scouts communicate silently along forest paths using natural materials placed deliberately at eye-catching junctions. Always dismantle temporary trail signs once the last patrol member passes.',
          },
          {
            id: 'b2-3',
            type: 'image',
            content: 'PHOTO_SLOT // STONE_CAIRN_SIGNALS.JPG',
            caption: 'Fig 2.1 — Three stacked stones indicate "This is the trail"; a small stone to the right signals a turn.',
          },
        ],
      },
      {
        id: 'm3',
        number: '03',
        title: 'The Cub Scout Six Essentials Pack',
        duration: '15 min',
        completed: false,
        badgeTitle: 'Prepared Hiker',
        blocks: [
          {
            id: 'b3-1',
            type: 'heading',
            content: 'Packing Light & Smart',
          },
          {
            id: 'b3-2',
            type: 'paragraph',
            content:
              'Never step onto a trail without your six core items: filled water bottle, trail first-aid pouch, whistle for signaling, flashlight, sun protection, and high-energy trail snacks.',
          },
        ],
      },
    ],
  },
  {
    id: 'course-2',
    rankId: 'friend-companion',
    title: 'Topographic Maps & Compass Bearings',
    category: 'Navigation',
    description:
      'Master contour lines, magnetic declination, triangulation, and dead-reckoning navigation without GPS.',
    instructor: 'Ranger Elena Vance',
    instructorRole: 'Navigation Lead',
    totalModules: 4,
    completedModules: 2,
    estimatedHours: 6,
    difficulty: 'Tier II // Field',
    accentColor: 'border-[#4ECDC4]/40 text-[#4ECDC4] bg-[#4ECDC4]/10',
    badgeColor: 'border-[#4ECDC4]/40 text-[#4ECDC4] bg-[#4ECDC4]/10',
    iconType: 'compass',
    isBookmarked: true,
    badgeName: 'Pathfinder Navigator',
    modules: [
      {
        id: 'm2-1',
        number: '01',
        title: 'Reading Elevation & Contour Intervals',
        duration: '30 min',
        completed: true,
        badgeTitle: 'Terrain Reader',
        blocks: [
          {
            id: 'b21-1',
            type: 'heading',
            content: 'How 2D Lines Reveal 3D Terrain',
          },
          {
            id: 'b21-2',
            type: 'paragraph',
            content:
              'Contour lines connect points of equal elevation above sea level. When lines are packed tightly together, the slope is steep cliff or ridge. Widely spaced lines indicate gentle meadows or valley floors.',
          },
          {
            id: 'b21-3',
            type: 'image',
            content: 'DIAGRAM_SLOT // TOPO_CONTOUR_SADDLE_RIDGE.SVG',
            caption: 'Fig 1.4 — Identifying spurs, draws, saddles, and peak summits on a 1:24,000 scale map.',
          },
          {
            id: 'b21-4',
            type: 'callout',
            content:
              'RULE OF V’S: Contour lines form a sharp "V" pointing uphill when crossing a stream valley or drainage gully.',
          },
        ],
      },
      {
        id: 'm2-2',
        number: '02',
        title: 'Baseplate Compass & Azimuth Bearings',
        duration: '35 min',
        completed: true,
        badgeTitle: 'Bearing Specialist',
        blocks: [
          {
            id: 'b22-1',
            type: 'heading',
            content: 'Aligning True North vs. Magnetic North',
          },
          {
            id: 'b22-2',
            type: 'paragraph',
            content:
              'Place the straight edge of your baseplate compass between your current position and your target landmark. Rotate the bezel until the orienting lines align with the map’s north-south grid lines, then adjust for local declination.',
          },
          {
            id: 'b22-3',
            type: 'image',
            content: 'PHOTO_SLOT // BASEPLATE_COMPASS_BEZEL.JPG',
            caption: 'Fig 2.2 — "Red in the Shed": aligning the magnetic needle inside the orienting arrow.',
          },
        ],
      },
      {
        id: 'm2-3',
        number: '03',
        title: 'Triangulation & Resection in Fog',
        duration: '40 min',
        completed: false,
        badgeTitle: 'Mist Walker',
        blocks: [
          {
            id: 'b23-1',
            type: 'heading',
            content: 'Pinpointing Your Exact Coordinates',
          },
          {
            id: 'b23-2',
            type: 'paragraph',
            content:
              'By taking magnetic bearings to two or three visible distant peaks and drawing back-azimuth lines on your map, the intersection triangle reveals your exact location.',
          },
          {
            id: 'b23-3',
            type: 'paragraph',
            content:
              'To compute a back-azimuth without errors: add 180° if your forward bearing is less than 180°, or subtract 180° if your forward bearing is 180° or greater. Apply local magnetic declination before plotting on true-north grid lines.',
          },
          {
            id: 'b23-4',
            type: 'callout',
            content:
              'FIELD RULE: Aim for landmarks separated by 60° to 120° of horizon angle. Narrow angles below 20° create long, unreliable error slivers.',
          },
        ],
      },
      {
        id: 'm2-4',
        number: '04',
        title: 'Pace Counting & Night Navigation',
        duration: '30 min',
        completed: false,
        badgeTitle: 'Night Tracker',
        blocks: [
          {
            id: 'b24-1',
            type: 'heading',
            content: 'Measuring Distance on Foot',
          },
          {
            id: 'b24-2',
            type: 'paragraph',
            content:
              'Calibrate your 100-meter pace count on flat ground, uphill slopes, and dense brush so you always know how far your patrol has traveled. Count every time your left foot strikes the ground (a double-step), typically 62–68 double-paces per 100 meters.',
          },
          {
            id: 'b24-3',
            type: 'paragraph',
            content:
              'At night or in whiteout fog, use "handrail" features (streams, ridgelines) and "aiming off" — deliberately aiming 5° left or right of a bridge on a river so when you hit the bank you know with 100% certainty which direction to turn.',
          },
          {
            id: 'b24-4',
            type: 'callout',
            content:
              'NIGHT VISION: Protect dark adaptation (rhodopsin takes 25 minutes to peak) by reading maps strictly under dim red LED light.',
          },
        ],
      },
    ],
  },
  {
    id: 'course-3',
    rankId: 'friend-companion',
    title: 'Campfire Craft & Leave No Trace',
    category: 'Nature',
    description:
      'Construct teepee and log-cabin fire lays, identify dry tinder species, and restore fire scars completely.',
    instructor: 'Warden Marcus Holt',
    instructorRole: 'Forestry Instructor',
    totalModules: 3,
    completedModules: 3,
    estimatedHours: 4,
    difficulty: 'Tier II // Field',
    accentColor: 'border-[#E0A96D]/40 text-[#E0A96D] bg-[#E0A96D]/10',
    badgeColor: 'border-[#E0A96D]/40 text-[#E0A96D] bg-[#E0A96D]/10',
    iconType: 'flame',
    isBookmarked: false,
    badgeName: 'Firewarden Merit',
    modules: [
      {
        id: 'm3-1',
        number: '01',
        title: 'Tinder, Kindling & Fuelwood Grading',
        duration: '25 min',
        completed: true,
        badgeTitle: 'Tinder Finder',
        blocks: [
          {
            id: 'b31-1',
            type: 'heading',
            content: 'The Three Stages of Combustion',
          },
          {
            id: 'b31-2',
            type: 'paragraph',
            content:
              'Gather dead, downed wood only—never strip bark from living trees. Organize three distinct piles before striking a single spark: matchstick-thin kindling, thumb-thick fuel, and wrist-thick logs.',
          },
          {
            id: 'b31-3',
            type: 'image',
            content: 'DIAGRAM_SLOT // TEEPEE_VS_LOGCABIN_LAY.SVG',
            caption: 'Fig 1.1 — Airflow channels inside a Teepee structure compared to a heat-retaining Log Cabin.',
          },
        ],
      },
      {
        id: 'm3-2',
        number: '02',
        title: 'Ferrocerium Rod & Wet-Weather Ignition',
        duration: '30 min',
        completed: true,
        badgeTitle: 'Spark Maker',
        blocks: [
          {
            id: 'b32-1',
            type: 'heading',
            content: 'Creating Feather Sticks in Rain',
          },
          {
            id: 'b32-2',
            type: 'paragraph',
            content:
              'Split damp branches to expose the dry heartwood core, then shave thin curls along the grain to catch 3,000°C ferrocerium sparks. Anchor the spine of your fixed-blade knife against your shin or chest and pull the ferro rod backward so you never knock your tinder bundle over.',
          },
          {
            id: 'b32-3',
            type: 'callout',
            content:
              'WET-GROUND BASE: Always lay a wrist-thick platform of green or split bark beneath your tinder nest so snowmelt and mud cannot wick heat away.',
          },
        ],
      },
      {
        id: 'm3-3',
        number: '03',
        title: 'Cold-Out Protocol & Ash Scatter',
        duration: '20 min',
        completed: true,
        badgeTitle: 'Steward Badge',
        blocks: [
          {
            id: 'b33-1',
            type: 'heading',
            content: 'Leaving Zero Trace Behind',
          },
          {
            id: 'b33-2',
            type: 'paragraph',
            content:
              'Douse coals with water, stir the slurry with a stick, and test with the back of your hand until completely cold to the touch. Never bury live embers under soil—roots and peat duff can smolder underground for days and ignite a crown wildfire.',
          },
          {
            id: 'b33-3',
            type: 'paragraph',
            content:
              'Once 100% cold, scatter pulverized ash broadly away from streams and replace leaf litter over mound-fire sites so the clearing looks untouched.',
          },
        ],
      },
    ],
  },
  {
    id: 'course-4',
    rankId: 'explorer-ranger',
    title: 'Timber Pioneering & Bridge Lashings',
    category: 'Pioneering',
    description:
      'Engineer load-bearing tripods, A-frame towers, and rope bridges using square, diagonal, and shear lashings.',
    instructor: 'Chief Pioneer Kenji Sato',
    instructorRole: 'Structural Scout Lead',
    totalModules: 3,
    completedModules: 1,
    estimatedHours: 8,
    difficulty: 'Tier III // Master',
    accentColor: 'border-[#6BA4FF]/40 text-[#6BA4FF] bg-[#6BA4FF]/10',
    badgeColor: 'border-[#6BA4FF]/40 text-[#6BA4FF] bg-[#6BA4FF]/10',
    iconType: 'wrench',
    isBookmarked: true,
    badgeName: 'Master Pioneer',
    modules: [
      {
        id: 'm4-1',
        number: '01',
        title: 'Clove Hitch & Square Lashing Tension',
        duration: '35 min',
        completed: true,
        badgeTitle: 'Rigger I',
        blocks: [
          {
            id: 'b41-1',
            type: 'heading',
            content: 'Frapping Turns Lock the Structure',
          },
          {
            id: 'b41-2',
            type: 'paragraph',
            content:
              'Begin every square lashing with a tight clove hitch around the vertical spar. After three wrapping turns, pull two tight frapping turns perpendicular between the poles to cinch the fibers rigid.',
          },
          {
            id: 'b41-3',
            type: 'image',
            content: 'DIAGRAM_SLOT // SQUARE_LASHING_FRAPPING.SVG',
            caption: 'Fig 4.1 — Wrapping turns bind the spars together; frapping turns remove slack.',
          },
        ],
      },
      {
        id: 'm4-2',
        number: '02',
        title: 'Tripod Lashing & Signal Tower Assembly',
        duration: '45 min',
        completed: false,
        badgeTitle: 'Tower Builder',
        blocks: [
          {
            id: 'b42-1',
            type: 'heading',
            content: 'Figure-Eight Weaving on Three Spars',
          },
          {
            id: 'b42-2',
            type: 'paragraph',
            content:
              'Lay three equal-length spars side by side with alternating butts, weave loose figure-eight turns, and twist the outer legs outward to self-lock the apex. Keep 1–2 cm of spacing between spars before frapping so crossing the legs does not snap your cordage.',
          },
          {
            id: 'b42-3',
            type: 'callout',
            content:
              'SAFETY CHECK: Tie horizontal ledger poles across the base triangle before anyone climbs; unbraced tripods can splay on wet grass.',
          },
        ],
      },
      {
        id: 'm4-3',
        number: '03',
        title: 'Monkey Bridge Tension & Anchor Deadmen',
        duration: '50 min',
        completed: false,
        badgeTitle: 'Bridge Engineer',
        blocks: [
          {
            id: 'b43-1',
            type: 'heading',
            content: 'Anchoring Heavy Spans Safely',
          },
          {
            id: 'b43-2',
            type: 'paragraph',
            content:
              'Distribute foot-rope tension across buried log deadmen and double A-frame shear legs. Dig the deadman trench at least 75 cm deep perpendicular to the rope pull, cutting a narrow rope slot sloped toward the bridge.',
          },
          {
            id: 'b43-3',
            type: 'paragraph',
            content:
              'Use a 3-2-1 picket anchor system on firm turf when digging is prohibited, lashing top-of-front stakes to bottom-of-rear stakes with Spanish windlass tension.',
          },
        ],
      },
    ],
  },
  {
    id: 'course-5',
    rankId: 'explorer-ranger',
    title: 'Wilderness First Aid & Triage Protocol',
    category: 'First Aid',
    description:
      'Assess backcountry injuries, improvise traction splints, treat hypothermia, and execute patient evacuation.',
    instructor: 'Dr. Clara Lindqvist',
    instructorRole: 'Wilderness EMT',
    totalModules: 3,
    completedModules: 0,
    estimatedHours: 10,
    difficulty: 'Tier III // Master',
    accentColor: 'border-[#E87A90]/40 text-[#E87A90] bg-[#E87A90]/10',
    badgeColor: 'border-[#E87A90]/40 text-[#E87A90] bg-[#E87A90]/10',
    iconType: 'heart',
    isBookmarked: false,
    badgeName: 'Field Medic',
    modules: [
      {
        id: 'm5-1',
        number: '01',
        title: 'Scene Size-Up & ABCDE Primary Survey',
        duration: '30 min',
        completed: false,
        badgeTitle: 'First Responder',
        blocks: [
          {
            id: 'b51-1',
            type: 'heading',
            content: 'Checking Scene Safety Before Approach',
          },
          {
            id: 'b51-2',
            type: 'paragraph',
            content:
              'Evaluate rockfall, swift water, or weather hazards first. Stabilize the cervical spine while checking Airway, Breathing, Circulation, Disability, and Environment.',
          },
          {
            id: 'b51-3',
            type: 'image',
            content: 'DIAGRAM_SLOT // PATIENT_ASSESSMENT_FLOWCHART.SVG',
            caption: 'Fig 5.1 — Wilderness Primary & Secondary Survey Checklist.',
          },
        ],
      },
      {
        id: 'm5-2',
        number: '02',
        title: 'Improvised Splints & Hypothermia Wraps',
        duration: '40 min',
        completed: false,
        badgeTitle: 'Trauma Care',
        blocks: [
          {
            id: 'b52-1',
            type: 'heading',
            content: 'Building a Burrito Hypothermia Wrap',
          },
          {
            id: 'b52-2',
            type: 'paragraph',
            content:
              'Insulate the patient from cold ground using closed-cell foam pads, dry sleeping bags, and a waterproof vapor-barrier tarp. Remove soaking cotton clothes gently, cover the head and neck, and place warm (not scalding, ~40°C) water bottles wrapped in socks at the armpits and chest—never on frostbitten extremities.',
          },
          {
            id: 'b52-3',
            type: 'callout',
            content:
              'HANDLE GENTLY: Severe hypothermia patients (stopped shivering, altered mental status) have irritable cardiac tissue—keep horizontal and avoid rough jostling.',
          },
        ],
      },
      {
        id: 'm5-3',
        number: '03',
        title: 'Litter Carry & Rescue Signaling',
        duration: '35 min',
        completed: false,
        badgeTitle: 'Evac Lead',
        blocks: [
          {
            id: 'b53-1',
            type: 'heading',
            content: 'Six-Person Coordinated Litter Carry',
          },
          {
            id: 'b53-2',
            type: 'paragraph',
            content:
              'Construct a rigid pole-and-jacket stretcher by turning two sturdy parkas inside-out with sleeves zipped inside, threading two 2.2 m hardwood poles through the sleeves. Test the stretcher with an uninjured patrol member before loading the casualty.',
          },
          {
            id: 'b53-3',
            type: 'paragraph',
            content:
              'Carry feet-first downhill (unless head injury requires level head-up positioning), with one dedicated leader at the patient’s head calling every lift, halt, and bearer rotation.',
          },
        ],
      },
    ],
  },
  {
    id: 'course-6',
    rankId: 'voyager-guide',
    title: 'Expedition Command & Patrol Leadership',
    category: 'Leadership',
    description:
      'Lead multi-day backcountry expeditions, manage risk matrices, mentor younger patrols, and coordinate SAR.',
    instructor: 'Commander Henrik Solberg',
    instructorRole: 'Rover Council',
    totalModules: 3,
    completedModules: 1,
    estimatedHours: 12,
    difficulty: 'Tier III // Master',
    accentColor: 'border-[#A78BFA]/40 text-[#A78BFA] bg-[#A78BFA]/10',
    badgeColor: 'border-[#A78BFA]/40 text-[#A78BFA] bg-[#A78BFA]/10',
    iconType: 'shield',
    isBookmarked: false,
    badgeName: 'Expedition Leader',
    modules: [
      {
        id: 'm6-1',
        number: '01',
        title: 'Dynamic Risk Assessment & Weather Windows',
        duration: '35 min',
        completed: true,
        badgeTitle: 'Risk Strategist',
        blocks: [
          {
            id: 'b61-1',
            type: 'heading',
            content: 'Turnaround Times & Objective Hazards',
          },
          {
            id: 'b61-2',
            type: 'paragraph',
            content:
              'Establish non-negotiable turnaround times before leaving basecamp. Monitor barometric drops, cloud build-up, and patrol fatigue levels continuously.',
          },
          {
            id: 'b61-3',
            type: 'image',
            content: 'DIAGRAM_SLOT // EXPEDITION_RISK_MATRIX.SVG',
            caption: 'Fig 6.1 — Balancing environmental exposure against patrol skill and gear readiness.',
          },
        ],
      },
      {
        id: 'm6-2',
        number: '02',
        title: 'Search & Rescue Grid Patterns',
        duration: '45 min',
        completed: false,
        badgeTitle: 'SAR Coordinator',
        blocks: [
          {
            id: 'b62-1',
            type: 'heading',
            content: 'Hasty Search vs. Containment Line',
          },
          {
            id: 'b62-2',
            type: 'paragraph',
            content:
              'Deploy fast two-person teams along high-probability trails while establishing perimeter containment boundaries. Mark the Point Last Seen (PLS) visibly so track traps around soft mud and stream crossings are not trampled by eager searchers.',
          },
          {
            id: 'b62-3',
            type: 'callout',
            content:
              'LOST PERSON RULE: Teach every Adventurer and Pathfinder the S.T.O.P. protocol—Sit, Think, Observe, Plan—and blow three sharp whistle blasts every five minutes.',
          },
        ],
      },
      {
        id: 'm6-3',
        number: '03',
        title: 'Mentoring Patrol Leaders & After-Action Reviews',
        duration: '30 min',
        completed: false,
        badgeTitle: 'Troop Mentor',
        blocks: [
          {
            id: 'b63-1',
            type: 'heading',
            content: 'Structured Debriefing Without Blame',
          },
          {
            id: 'b63-2',
            type: 'paragraph',
            content:
              'Guide junior patrols through four calm questions around the evening lantern: (1) What did we intend to accomplish? (2) What actually happened? (3) What went well and why? (4) What one habit do we upgrade tomorrow?',
          },
          {
            id: 'b63-3',
            type: 'paragraph',
            content:
              'True servant leadership models calm composure in rain and fatigue, delegating real responsibility so younger scouts earn confidence rather than watching from the sidelines.',
          },
        ],
      },
    ],
  },
  {
    id: 'course-7',
    rankId: 'adventurer',
    title: 'Creation Wonders: Stars, Seeds & Critters',
    category: 'Nature',
    description:
      'Explore the seven days of Creation outdoors—sprout seeds, spot Orion and the Big Dipper, and build a pollinator garden.',
    instructor: 'Teacher Naomi Chen',
    instructorRole: 'Adventurer Nature Lead',
    totalModules: 3,
    completedModules: 1,
    estimatedHours: 3,
    difficulty: 'Tier I // Basic',
    accentColor: 'border-[#6FE0A4]/40 text-[#6FE0A4] bg-[#6FE0A4]/10',
    badgeColor: 'border-[#6FE0A4]/40 text-[#6FE0A4] bg-[#6FE0A4]/10',
    iconType: 'flame',
    isBookmarked: true,
    badgeName: 'Creation Explorer',
    modules: [
      {
        id: 'm7-1',
        number: '01',
        title: 'Seeds, Roots & Sunlight (Day 3)',
        duration: '20 min',
        completed: true,
        badgeTitle: 'Seed Sprouter',
        blocks: [
          { id: 'b71-1', type: 'heading', content: 'How a Tiny Seed Wakes Up' },
          { id: 'b71-2', type: 'paragraph', content: 'Inside every bean or sunflower seed sleeps a baby plant (embryo) with its own lunchbox (cotyledon). Warmth and clean water soften the seed coat so the root reaches downward while green leaves unfold toward the light.' },
          { id: 'b71-3', type: 'callout', content: 'HANDS-ON ACTIVITY: Place three bean seeds against damp paper towel inside a clear glass jar by a sunny window and sketch root growth each morning for 7 days.' },
        ],
      },
      {
        id: 'm7-2',
        number: '02',
        title: 'Finding the Big Dipper & Orion (Day 4)',
        duration: '20 min',
        completed: false,
        badgeTitle: 'Star Watcher',
        blocks: [
          { id: 'b72-1', type: 'heading', content: 'Reading God’s Night-Sky Clock' },
          { id: 'b72-2', type: 'paragraph', content: 'In Genesis 1:14 and Job 38:31, scripture names the stars as faithful markers of seasons. Look north for the seven bright stars of the Big Dipper; trace the two outer cup stars five lengths to spot steady Polaris.' },
          { id: 'b72-3', type: 'paragraph', content: 'On crisp winter evenings, look south for Orion’s three-star belt, warm orange Betelgeuse on his shoulder, and blue-white Rigel at his knee.' },
        ],
      },
      {
        id: 'm7-3',
        number: '03',
        title: 'Honeybees, Birds & Gentle Stewardship (Days 5–6)',
        duration: '20 min',
        completed: false,
        badgeTitle: 'Kindness Keeper',
        blocks: [
          { id: 'b73-1', type: 'heading', content: 'Caring for Pollinators & Songbirds' },
          { id: 'b73-2', type: 'paragraph', content: 'Bees visit thousands of blossoms daily, carrying golden pollen that turns flowers into apples, berries, and squash. Set out a shallow dish of clean water with pebbles so thirsty bees can land safely without drowning.' },
        ],
      },
    ],
  },
  {
    id: 'course-8',
    rankId: 'friend-companion',
    title: 'Terra Silvae Botany & Herbal Safety',
    category: 'Nature',
    description:
      'Identify beneficial field plants using leaf venation and flower families while avoiding toxic lookalikes with 100% certainty.',
    instructor: 'Botanist Haruka Sato',
    instructorRole: 'Silvae Curator',
    totalModules: 3,
    completedModules: 0,
    estimatedHours: 5,
    difficulty: 'Tier II // Field',
    accentColor: 'border-[#4ade80]/40 text-[#4ade80] bg-[#4ade80]/10',
    badgeColor: 'border-[#4ade80]/40 text-[#4ade80] bg-[#4ade80]/10',
    iconType: 'heart',
    isBookmarked: false,
    badgeName: 'Field Botanist',
    modules: [
      {
        id: 'm8-1',
        number: '01',
        title: 'Leaf Margins, Arrangement & Parallel Veins',
        duration: '30 min',
        completed: false,
        badgeTitle: 'Leaf Detective',
        blocks: [
          { id: 'b81-1', type: 'heading', content: 'Opposite, Alternate, or Whorled?' },
          { id: 'b81-2', type: 'paragraph', content: 'Never identify a plant by color alone. Inspect three structural traits first: (1) whether leaves grow opposite in pairs (like Maple and Mint/Lamiaceae) or alternate up the stem, (2) smooth vs. toothed margins, and (3) branching vs. parallel veins.' },
          { id: 'b81-3', type: 'paragraph', content: 'Broadleaf Plantain (Plantago major) reveals 5 to 7 tough, stringy parallel veins when a leaf stem is snapped gently—a classic soothing trail poultice for insect stings.' },
        ],
      },
      {
        id: 'm8-2',
        number: '02',
        title: 'Yarrow vs. Poison Hemlock: Deadly Lookalikes',
        duration: '35 min',
        completed: false,
        badgeTitle: 'Safety Sentinel',
        blocks: [
          { id: 'b82-1', type: 'heading', content: 'The Carrot Family (Apiaceae) Warning' },
          { id: 'b82-2', type: 'paragraph', content: 'Yarrow (Achillea millefolium, Asteraceae) has feathery fern-like leaves, fine woolly stem hairs, a pleasant resinous aroma, and flat-topped composite flower heads. Poison Hemlock (Conium maculatum) has a completely hairless, hollow stem blotched with purple spots and a musty odor.' },
          { id: 'b82-3', type: 'callout', content: 'NON-NEGOTIABLE RULE: Never taste, brew, or apply any wild white-umbel plant unless verified across three anatomical markers by a trained adult.' },
        ],
      },
      {
        id: 'm8-3',
        number: '03',
        title: 'Pressing a Field Herbarium Voucher',
        duration: '25 min',
        completed: false,
        badgeTitle: 'Herbarium Scribe',
        blocks: [
          { id: 'b83-1', type: 'heading', content: 'Documenting Habitat, Season & Ethics' },
          { id: 'b83-2', type: 'paragraph', content: 'Follow the 1-in-20 ethical harvest rule: never collect if fewer than twenty healthy plants stand in sight, and never disturb rare Red-List flora. Record GPS coordinates, elevation, soil moisture, and companion trees alongside your sketch.' },
        ],
      },
    ],
  },
  {
    id: 'course-9',
    rankId: 'explorer-ranger',
    title: 'Celestial Astrometry & Star Navigation',
    category: 'Navigation',
    description:
      'Find true azimuth, local latitude, and solar time without electronics using Polaris, the Southern Cross, and shadow sticks.',
    instructor: 'Capt. Elias Vance',
    instructorRole: 'Astrometry Officer',
    totalModules: 3,
    completedModules: 0,
    estimatedHours: 6,
    difficulty: 'Tier II // Field',
    accentColor: 'border-[#38bdf8]/40 text-[#38bdf8] bg-[#38bdf8]/10',
    badgeColor: 'border-[#38bdf8]/40 text-[#38bdf8] bg-[#38bdf8]/10',
    iconType: 'compass',
    isBookmarked: true,
    badgeName: 'Star Navigator',
    modules: [
      {
        id: 'm9-1',
        number: '01',
        title: 'Polaris, Cassiopeia & Observer Latitude',
        duration: '30 min',
        completed: false,
        badgeTitle: 'North Finder',
        blocks: [
          { id: 'b91-1', type: 'heading', content: 'Measuring Latitude With Your Outstretched Hand' },
          { id: 'b91-2', type: 'paragraph', content: 'Polaris sits within 0.7° of the North Celestial Pole. Its altitude angle above a level horizon equals your northern latitude (e.g., ~35.7° in Tokyo, ~31.8° in Jerusalem). At arm’s length, a closed fist spans ~10° and three fingers span ~5°.' },
          { id: 'b91-3', type: 'paragraph', content: 'When Ursa Major dips behind trees, use the W-shape of Cassiopeia on the opposite side of Polaris to bisect true north.' },
        ],
      },
      {
        id: 'm9-2',
        number: '02',
        title: 'East-West Orion Belt & Southern Cross',
        duration: '30 min',
        completed: false,
        badgeTitle: 'Equatorial Guide',
        blocks: [
          { id: 'b92-1', type: 'heading', content: 'Mintaka Rises Due East Everywhere on Earth' },
          { id: 'b92-2', type: 'paragraph', content: 'Mintaka (the westernmost star of Orion’s Belt) lies almost exactly on the celestial equator (declination −0°18′), meaning it rises within half a degree of true East and sets due West from any habitable latitude.' },
          { id: 'b92-3', type: 'paragraph', content: 'South of the equator, extend the long axis of Crux (the Southern Cross) 4.5 times past Acrux to locate the South Celestial Pole, then drop straight down to the horizon for true South.' },
        ],
      },
      {
        id: 'm9-3',
        number: '03',
        title: 'Solar Noon Shadow-Stick Meridian',
        duration: '25 min',
        completed: false,
        badgeTitle: 'Solar Surveyor',
        blocks: [
          { id: 'b93-1', type: 'heading', content: 'True East-West Line in 20 Minutes' },
          { id: 'b93-2', type: 'paragraph', content: 'Plant a straight 1-meter vertical stick on level dirt. Mark the shadow tip with a pebble (West), wait 20 minutes, and mark the new shadow tip (East). A line through the two pebbles runs West-to-East; standing with West at your left foot faces you due North.' },
        ],
      },
    ],
  },
  {
    id: 'course-10',
    rankId: 'explorer-ranger',
    title: 'Off-Grid Water Purification & Sanitation',
    category: 'Fieldcraft',
    description:
      'Purify turbid surface water, construct bio-sand pre-filters, and maintain disease-free expedition hygiene (FM 21-10).',
    instructor: 'Eng. Samuel Boateng',
    instructorRole: 'WASH Specialist',
    totalModules: 3,
    completedModules: 0,
    estimatedHours: 5,
    difficulty: 'Tier II // Field',
    accentColor: 'border-[#34d399]/40 text-[#34d399] bg-[#34d399]/10',
    badgeColor: 'border-[#34d399]/40 text-[#34d399] bg-[#34d399]/10',
    iconType: 'wrench',
    isBookmarked: false,
    badgeName: 'Water Guardian',
    modules: [
      {
        id: 'm10-1',
        number: '01',
        title: 'Pre-Filtration, Boiling & Altitude Rules',
        duration: '25 min',
        completed: false,
        badgeTitle: 'Thermal Purifier',
        blocks: [
          { id: 'b101-1', type: 'heading', content: 'Clarify First, Disinfect Second' },
          { id: 'b101-2', type: 'paragraph', content: 'Cloudy sediment shields Giardia cysts, Cryptosporidium, and enteric viruses from chemical disinfectants. Settle muddy water or strain it through clean tightly woven cloth and layered charcoal/fine sand before treating.' },
          { id: 'b101-3', type: 'callout', content: 'BOILING STANDARD (FM 21-10 / CDC): Bring water to a full rolling boil for 1 full minute—or 3 full minutes at elevations above 2,000 meters (6,562 ft).' },
        ],
      },
      {
        id: 'm10-2',
        number: '02',
        title: 'Chlorine Dosing & SODIS Solar Disinfection',
        duration: '30 min',
        completed: false,
        badgeTitle: 'Field Chemist',
        blocks: [
          { id: 'b102-1', type: 'heading', content: 'Unscented Household Bleach & UV Sunlight' },
          { id: 'b102-2', type: 'paragraph', content: 'Using plain unscented 6% sodium hypochlorite bleach, add 2 drops per liter of clear water (4 drops if cold or slightly cloudy), shake, loosen threads slightly to wet the bottle rim, and wait 30 minutes (60 minutes below 10°C). A faint chlorine scent confirms free residual protection.' },
          { id: 'b102-3', type: 'paragraph', content: 'When fuel and chlorine run low in sunny climates, fill clear ≤2 L PET bottles (never PVC or scratched opaque plastic) and expose horizontally on reflective metal for 6 hours of bright sun (2 full days under 50% cloud cover).' },
        ],
      },
      {
        id: 'm10-3',
        number: '03',
        title: 'Camp Latrine Siting & Oral Rehydration (ORS)',
        duration: '25 min',
        completed: false,
        badgeTitle: 'Hygiene Officer',
        blocks: [
          { id: 'b103-1', type: 'heading', content: 'The 60-Meter Downhill Rule & Emergency ORS' },
          { id: 'b103-2', type: 'paragraph', content: 'Site catholes (15–20 cm deep in active topsoil) and camp latrines at least 60 meters (200 ft) downwind and downhill from all water sources and kitchens. For dehydration emergencies, WHO home ORS mixes 1 liter of safe boiled water with 6 level teaspoons of sugar and 1/2 level teaspoon of table salt—taste like tears, never saltier.' },
        ],
      },
    ],
  },
  {
    id: 'course-11',
    rankId: 'voyager-guide',
    title: 'TCCC Hemorrhage Control & Field Triage',
    category: 'First Aid',
    description:
      'Master the MARCH trauma sequence—stop life-threatening bleeding, pack junctional wounds, and prevent trauma-induced hypothermia.',
    instructor: 'Dr. Clara Lindqvist',
    instructorRole: 'Expedition Trauma Lead',
    totalModules: 3,
    completedModules: 0,
    estimatedHours: 8,
    difficulty: 'Tier III // Master',
    accentColor: 'border-[#f87171]/40 text-[#f87171] bg-[#f87171]/10',
    badgeColor: 'border-[#f87171]/40 text-[#f87171] bg-[#f87171]/10',
    iconType: 'heart',
    isBookmarked: false,
    badgeName: 'MARCH Medic',
    modules: [
      {
        id: 'm11-1',
        number: '01',
        title: 'M — Massive Hemorrhage & Windlass Tourniquets',
        duration: '35 min',
        completed: false,
        badgeTitle: 'Hemorrhage Stop',
        blocks: [
          { id: 'b111-1', type: 'heading', content: 'Why MARCH Replaces ABC in Severe Trauma' },
          { id: 'b111-2', type: 'paragraph', content: 'Arterial extremity bleeding can prove fatal in under 3 minutes—faster than an airway issue. Apply firm direct pressure immediately; for spurting or pooling limb hemorrhage, place a CoTCCC windlass tourniquet 5–8 cm (2–3 inches) proximal to the wound directly over skin (never over a joint or bulky pocket items), pull strap slack out completely, twist the rod until bleeding stops, lock, and write "TK + HH:MM" visibly.' },
        ],
      },
      {
        id: 'm11-2',
        number: '02',
        title: 'A/R — Airway Positioning, Recovery & Chest Seals',
        duration: '30 min',
        completed: false,
        badgeTitle: 'Airway Guardian',
        blocks: [
          { id: 'b112-1', type: 'heading', content: 'Protecting Breathing Without Over-Intervention' },
          { id: 'b112-2', type: 'paragraph', content: 'Allow conscious patients with facial or airway distress to sit upright and lean forward in the position of greatest comfort. Place unconscious breathing patients without suspected spinal trauma into the lateral recovery position so fluids drain safely.' },
        ],
      },
      {
        id: 'm11-3',
        number: '03',
        title: 'C/H — Shock Recognition & The Trauma Triad',
        duration: '30 min',
        completed: false,
        badgeTitle: 'Shock Prevention',
        blocks: [
          { id: 'b113-1', type: 'heading', content: 'Warmth Saves Clotting Factors' },
          { id: 'b113-2', type: 'paragraph', content: 'Even on a 25°C afternoon, blood-loss casualties chill rapidly, impairing clotting enzymes (the lethal triad of hypothermia, acidosis, and coagulopathy). Insulate beneath and above every trauma patient immediately after controlling bleeding.' },
        ],
      },
    ],
  },
  {
    id: 'course-12',
    rankId: 'voyager-guide',
    title: 'Master Guide Sanctuary, Prophecy & Mentorship',
    category: 'Leadership',
    description:
      'Teach the Hebrew Sanctuary blueprint, Daniel & Revelation timelines, and age-appropriate youth ministry methods.',
    instructor: 'Elder Josiah Vance',
    instructorRole: 'Master Guide Director',
    totalModules: 3,
    completedModules: 0,
    estimatedHours: 8,
    difficulty: 'Tier III // Master',
    accentColor: 'border-[#F0CC66]/40 text-[#F0CC66] bg-[#F0CC66]/10',
    badgeColor: 'border-[#F0CC66]/40 text-[#F0CC66] bg-[#F0CC66]/10',
    iconType: 'shield',
    isBookmarked: true,
    badgeName: 'Master Guide Scholar',
    modules: [
      {
        id: 'm12-1',
        number: '01',
        title: 'The Wilderness Sanctuary Blueprint (Exod 25–40)',
        duration: '35 min',
        completed: false,
        badgeTitle: 'Sanctuary Guide',
        blocks: [
          { id: 'b121-1', type: 'heading', content: 'Walking the Gospel Object Lesson' },
          { id: 'b121-2', type: 'paragraph', content: 'Every furnishing in Moses’ Tabernacle illustrated Christ’s redemptive ministry: the Outer Court’s Bronze Altar of Sacrifice and Bronze Laver (justification and cleansing), the Holy Place’s seven-branched Lampstand, Table of Showbread, and Golden Altar of Incense (daily Spirit-led walk, Word, and intercession), and the Most Holy Place’s Ark of the Covenant beneath the Mercy Seat.' },
        ],
      },
      {
        id: 'm12-2',
        number: '02',
        title: 'Historicist Timelines in Daniel 2, 7, 8 & 9',
        duration: '40 min',
        completed: false,
        badgeTitle: 'Prophecy Teacher',
        blocks: [
          { id: 'b122-1', type: 'heading', content: 'Repeat-and-Enlarge Prophetic Structure' },
          { id: 'b122-2', type: 'paragraph', content: 'Daniel 2 establishes the backbone of world empires from Babylon, Medo-Persia, Greece, and Rome to divided nations and God’s eternal kingdom. Daniel 7, 8, and 9 zoom progressively into Christ’s Messiah anointing (the 70 weeks from 457 BC to AD 27/31/34) and the 2,300-year sanctuary restoration culminating in 1844.' },
        ],
      },
      {
        id: 'm12-3',
        number: '03',
        title: 'Experiential Object Lessons for Youth Patrols',
        duration: '30 min',
        completed: false,
        badgeTitle: 'Youth Mentor',
        blocks: [
          { id: 'b123-1', type: 'heading', content: 'Show, Practice, Reflect, Empower' },
          { id: 'b123-2', type: 'paragraph', content: 'Keep spoken intros under 5 minutes for ages 10–13: put rope, compasses, leaves, or Scripture scrolls directly into learners’ hands, pair older Voyagers with younger Friends, and close with one clear personal commitment.' },
        ],
      },
    ],
  },
];

// ============================================================================
// HELPER COMPONENT: COURSE THUMBNAIL PLACEHOLDER + EARNED MERIT STICKER
// ============================================================================

