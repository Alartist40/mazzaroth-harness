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
              'Calibrate your 100-meter pace count on flat ground, uphill slopes, and dense brush so you always know how far your patrol has traveled.',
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
              'Split damp branches to expose the dry heartwood core, then shave thin curls along the grain to catch 3,000°C ferrocerium sparks.',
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
              'Douse coals with water, stir the slurry with a stick, and test with the back of your hand until completely cold to the touch.',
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
              'Lay three equal-length spars side by side with alternating butts, weave loose figure-eight turns, and twist the outer legs outward to self-lock the apex.',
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
              'Distribute foot-rope tension across buried log deadmen and double A-frame shear legs.',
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
              'Insulate the patient from cold ground using closed-cell foam pads, dry sleeping bags, and a waterproof vapor-barrier tarp.',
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
              'Construct a rigid pole-and-jacket stretcher and rotate bearers smoothly on steep terrain.',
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
              'Deploy fast two-person teams along high-probability trails while establishing perimeter containment boundaries.',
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
              'Guide junior patrols through What Worked, What Challenged Us, and What We Adjust Next Time.',
          },
        ],
      },
    ],
  },
];

// ============================================================================
// HELPER COMPONENT: COURSE THUMBNAIL PLACEHOLDER + EARNED MERIT STICKER
// ============================================================================

