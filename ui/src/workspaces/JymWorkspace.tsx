import React, { useState, useMemo, useEffect } from 'react';
import * as api from '../api';
import {
  SCOUT_RANKS,
  INITIAL_COURSES,
  type ScoutRankId,
  type NavTab,
  type Course,
  type ContentBlock,
  type HighlightItem,
} from '../data/jymCourses';
import { useSuite } from '../context/SuiteContext';
import { usePersistedState } from '../hooks/usePersistedState';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { ReaderHighlightBar } from '../components/ReaderHighlightBar';
import { TtsReadButton, VoicePicker, SttMicButton, AmbientBar } from '../components/VoiceControls';
import { awardHabitsXp, getMasterySeals, recordMasterySeal } from '../utils/habitsReward';
import { awardStudyCard } from '../utils/cardRewards';
import { playClick, playOpen, playSuccess, playToggle } from '../utils/sfx';

const BadgeGlyph: React.FC<{ type: Course['iconType']; className?: string }> = ({ type, className = 'w-6 h-6' }) => {
  switch (type) {
    case 'compass':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="12" cy="12" r="9" />
          <polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5" />
        </svg>
      );
    case 'flame':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M12 3c2 3 5 5.5 5 10a5 5 0 1 1-10 0c0-2.5 1.5-4.5 2.5-6 0 2 1 3 2.5 3.5C11.5 8 12 5.5 12 3z" />
        </svg>
      );
    case 'heart':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6">
          <rect x="4" y="6" width="16" height="14" rx="1" />
          <path d="M9 6V4h6v2M12 10v6M9 13h6" />
        </svg>
      );
    case 'wrench':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M4 12c4-5 12-5 16 0M4 12c4 5 12 5 16 0M9 8l6 8M15 8l-6 8" />
        </svg>
      );
    case 'shield':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6">
          <polygon points="12 3 21 20 3 20" />
          <line x1="12" y1="10" x2="12" y2="20" />
        </svg>
      );
  }
};

const JymWorkspace: React.FC = () => {
  const { theme, tr, lang } = useSuite();
  const isCream = theme === 'cream';
  const jt = {
    en: {
      explore: 'Explore Classes',
      saved: 'My Saved',
      badges: 'Merit Badges',
      fieldTrees: 'Field Decision Trees',
      knotLab: 'Knot-Tying Animator',
      sash: 'Honor Sash Showcase',
      morse: 'Morse & Signal',
      backClasses: '← Back to Classes',
      searchPlaceholder: 'Search merit classes, field skills, or ranks...',
      archive: 'PATHFINDER DB ARCHIVE',
    },
    ja: {
      explore: 'クラス一覧',
      saved: '保存済み',
      badges: '技能章',
      fieldTrees: '野外判断ツリー',
      knotLab: 'ロープ結びアニメ',
      sash: '栄誉サッシュ',
      morse: 'モールス信号',
      backClasses: '← クラス一覧へ戻る',
      searchPlaceholder: '技能章・野外スキル・クラスを検索...',
      archive: 'パスファインダーDB書庫',
    },
    es: {
      explore: 'Explorar Clases',
      saved: 'Guardados',
      badges: 'Especialidades',
      fieldTrees: 'Árboles de Decisión',
      knotLab: 'Animador de Nudos',
      sash: 'Banda de Honores',
      morse: 'Morse y Señales',
      backClasses: '← Volver a Clases',
      searchPlaceholder: 'Buscar clases, habilidades o rangos...',
      archive: 'ARCHIVO BD CONQUISTADORES',
    },
    fr: {
      explore: 'Explorer les Classes',
      saved: 'Enregistrés',
      badges: 'Distinctions',
      fieldTrees: 'Arbres de Décision',
      knotLab: 'Animateur de Nœuds',
      sash: 'Écharpe d’Honneur',
      morse: 'Morse & Signaux',
      backClasses: '← Retour aux Classes',
      searchPlaceholder: 'Rechercher classes ou compétences...',
      archive: 'ARCHIVE BD EXPLORATEURS',
    },
    pt: {
      explore: 'Explorar Classes',
      saved: 'Salvos',
      badges: 'Especialidades',
      fieldTrees: 'Árvores de Decisão',
      knotLab: 'Animador de Nós',
      sash: 'Faixa de Honras',
      morse: 'Morse e Sinais',
      backClasses: '← Voltar às Classes',
      searchPlaceholder: 'Buscar classes, habilidades ou níveis...',
      archive: 'ARQUIVO BD DESBRAVADORES',
    },
  }[lang] || {
    explore: 'Explore Classes',
    saved: 'My Saved',
    badges: 'Merit Badges',
    fieldTrees: 'Field Decision Trees',
    knotLab: 'Knot-Tying Animator',
    sash: 'Honor Sash Showcase',
    morse: 'Morse & Signal',
    backClasses: '← Back to Classes',
    searchPlaceholder: 'Search merit classes, field skills, or ranks...',
    archive: 'PATHFINDER DB ARCHIVE',
  };

  const [completedMap, setCompletedMap] = usePersistedState<Record<string, boolean>>('mazzaroth_jym_mod_done', {
    'c-knots-1': true,
  });
  const [savedMap, setSavedMap] = usePersistedState<Record<string, boolean>>('mazzaroth_jym_saved', {
    'compass-nav': true,
    'wilderness-first-aid': true,
  });
  const [highlights, setHighlights] = usePersistedState<HighlightItem[]>('mazzaroth_jym_highlights', [
    {
      id: 'hl-init-1',
      blockId: 'cn-2-b2',
      text: 'Hold the compass flat in your palm, rotate the bezel until Orienting Arrow aligns with North.',
      color: 'gold',
      note: 'Check magnetic declination before azimuth.',
    },
  ]);

  const [dbCourses, setDbCourses] = useState<Course[]>([]);
  const [loadedDocMods, setLoadedDocMods] = useState<Record<string, Course['modules']>>({});

  useEffect(() => {
    let cancelled = false;
    api.getDocuments().then((docs: any[]) => {
      if (cancelled || !Array.isArray(docs)) return;
      const pfDocs = docs.filter((d) => {
        const id = String(d.id || '').toLowerCase();
        const title = String(d.title || '').toLowerCase();
        return id.startsWith('ted-pathfinder') || id.startsWith('pf-') || title.includes('pathfinder') || title.includes('adventurer');
      });
      const mapped: Course[] = pfDocs.map((d, idx) => {
        const title = String(d.title || d.id);
        const lower = title.toLowerCase();
        const rankId: ScoutRankId = lower.includes('adventurer')
          ? 'adventurer'
          : lower.includes('master guide') || lower.includes('ambassador') || lower.includes('voyager') || lower.includes('leadership')
            ? 'voyager-guide'
            : lower.includes('nature') || lower.includes('outdoor') || lower.includes('recreation')
              ? 'explorer-ranger'
              : 'friend-companion';
        const category: Course['category'] = lower.includes('health') || lower.includes('adra')
          ? 'First Aid'
          : lower.includes('nature')
            ? 'Nature'
            : lower.includes('outdoor') || lower.includes('recreation')
              ? 'Fieldcraft'
              : lower.includes('vocational') || lower.includes('household')
                ? 'Pioneering'
                : 'Leadership';
        const icons: Course['iconType'][] = ['tent', 'compass', 'heart', 'wrench', 'flame', 'shield'];
        return {
          id: `db-${d.id}`,
          rankId,
          title,
          category,
          description: `Official offline archive volume (${d.id}) from mazzaroth.db.`,
          instructor: 'JYM Archive',
          instructorRole: 'Official Curriculum',
          totalModules: 1,
          completedModules: 0,
          estimatedHours: 2,
          difficulty: 'Tier II // Field',
          accentColor: '#F3C64F',
          badgeColor: '#4ECDC4',
          iconType: icons[idx % icons.length],
          isBookmarked: false,
          badgeName: title.split('—')[0].trim().slice(0, 22),
          modules: [
            {
              id: `dbmod-${d.id}-0`,
              number: '01',
              title: 'Full Archive Study Guide',
              duration: '15 min',
              completed: false,
              badgeTitle: 'Archive Scholar',
              blocks: [
                {
                  id: `dbblk-${d.id}-0`,
                  type: 'paragraph',
                  content: 'Loading full curriculum chapters from mazzaroth.db...',
                },
              ],
            },
          ],
        };
      });
      setDbCourses(mapped);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const courses: Course[] = useMemo(
    () =>
      [...INITIAL_COURSES, ...dbCourses].map((c) => {
        const rawMods = loadedDocMods[c.id] || c.modules;
        const modules = rawMods.map((m) => ({ ...m, completed: Boolean(completedMap[m.id] ?? m.completed) }));
        const completedModules = modules.filter((m) => m.completed).length;
        return {
          ...c,
          modules,
          completedModules,
          totalModules: modules.length,
          isBookmarked: Boolean(savedMap[c.id] ?? c.isBookmarked),
        };
      }),
    [completedMap, savedMap, dbCourses, loadedDocMods],
  );

  const [activeNav, setActiveNav] = useState<NavTab>('explore');
  const [selectedRank, setSelectedRank] = useState<ScoutRankId | 'all'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCourseId, setSelectedCourseId] = useState<string>(INITIAL_COURSES[0].id);
  const [readingView, setReadingView] = useState<{ courseId: string; moduleId: string } | null>(null);
  const [showFieldTree, setShowFieldTree] = useState<boolean>(false);
  const [showKnotLab, setShowKnotLab] = useState<boolean>(false);
  const [showSash, setShowSash] = useState<boolean>(false);
  const [showMorse, setShowMorse] = useState<boolean>(false);
  const [morseText, setMorseText] = useState<string>('SOS');
  const [morseSpeed, setMorseSpeed] = useState<number>(170);
  const [showKitBuilder, setShowKitBuilder] = useState<boolean>(false);
  const [kitChecked, setKitChecked] = useState<Record<string, boolean>>({
    water: true,
    first_aid: true,
    compass: true,
    fire: true,
  });
  const [morseLit, setMorseLit] = useState<boolean>(false);
  const [knotTestGranny, setKnotTestGranny] = useState<boolean>(false);
  const [activeTreeId, setActiveTreeId] = useState<'water' | 'splint' | 'compass'>('water');
  const [knotType, setKnotType] = useState<'square' | 'bowline' | 'clove' | 'taut'>('square');
  const [knotStep, setKnotStep] = useState<number>(1);
  const [knotTension, setKnotTension] = useState<number>(45);
  const [treeStep, setTreeStep] = useState<Record<string, number>>({ water: 0, splint: 0, compass: 0 });
  const [activeHighlighterColor, setActiveHighlighterColor] = useState<'gold' | 'teal' | 'rose'>('gold');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [vaultHits, setVaultHits] = useState<api.SearchHit[]>([]);

  useEffect(() => {
    const q = searchQuery.trim().length >= 2
      ? searchQuery.trim()
      : selectedRank === 'adventurer'
        ? 'adventurer'
        : 'pathfinder';
    const timer = setTimeout(() => {
      api.searchVault(q, 8).then(setVaultHits).catch(() => setVaultHits([]));
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery, selectedRank]);

  const categories = ['All', 'Fieldcraft', 'Navigation', 'First Aid', 'Pioneering', 'Nature', 'Leadership'];

  const notify = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage((cur) => (cur === msg ? null : cur)), 2400);
  };

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return courses.filter((c) => {
      const matchesNav =
        activeNav === 'explore'
          ? true
          : activeNav === 'bookmarks'
          ? c.isBookmarked
          : c.completedModules === c.totalModules && c.totalModules > 0;
      const matchesRank = selectedRank === 'all' || c.rankId === selectedRank;
      const matchesCat = selectedCategory === 'All' || c.category === selectedCategory;
      const matchesSearch =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.badgeName.toLowerCase().includes(q);
      return matchesNav && matchesRank && matchesCat && matchesSearch;
    });
  }, [courses, activeNav, selectedRank, selectedCategory, searchQuery]);

  const activeCourse = useMemo(
    () => courses.find((c) => c.id === selectedCourseId) || courses[0],
    [courses, selectedCourseId],
  );

  const activeReadingData = useMemo(() => {
    if (!readingView) return null;
    const course = courses.find((c) => c.id === readingView.courseId);
    if (!course) return null;
    const modIndex = course.modules.findIndex((m) => m.id === readingView.moduleId);
    const mod = modIndex >= 0 ? course.modules[modIndex] : course.modules[0];
    return { course, mod, modIndex: Math.max(0, modIndex) };
  }, [courses, readingView]);

  const stats = useMemo(() => {
    const totalModulesAll = courses.reduce((acc, c) => acc + c.totalModules, 0);
    const completedModulesAll = courses.reduce((acc, c) => acc + c.completedModules, 0);
    const earnedBadgesCount = courses.filter((c) => c.completedModules === c.totalModules && c.totalModules > 0).length;
    const overallPercent = totalModulesAll > 0 ? Math.round((completedModulesAll / totalModulesAll) * 100) : 0;
    return { totalModulesAll, completedModulesAll, earnedBadgesCount, overallPercent };
  }, [courses]);

  const handleOpenModuleReader = (course: Course, moduleId?: string) => {
    playOpen();
    if (course.id.startsWith('db-') && !loadedDocMods[course.id]) {
      const docId = course.id.slice(3);
      api.getDocument(docId).then((res: any) => {
        const chapters: any[] = res?.chapters || [];
        if (!chapters.length) return;
        const mods: Course['modules'] = chapters.slice(0, 12).map((ch, idx) => {
          const blocks: ContentBlock[] = [];
          (ch.sections || []).forEach((sec: any, sIdx: number) => {
            if (sec.title && sec.title !== ch.title) {
              blocks.push({ id: `${docId}-c${idx}-s${sIdx}-h`, type: 'heading', content: sec.title });
            }
            String(sec.text || '')
              .split(/\n{2,}/)
              .filter((p) => p.trim().length > 0)
              .slice(0, 14)
              .forEach((p, pIdx) => {
                blocks.push({ id: `${docId}-c${idx}-s${sIdx}-p${pIdx}`, type: 'paragraph', content: p.trim() });
              });
          });
          return {
            id: `dbmod-${docId}-${idx}`,
            number: String(idx + 1).padStart(2, '0'),
            title: String(ch.title || `Section ${idx + 1}`),
            duration: '12 min',
            completed: false,
            badgeTitle: String(ch.title || `Unit ${idx + 1}`).slice(0, 20),
            blocks: blocks.length ? blocks : [{ id: `${docId}-c${idx}-empty`, type: 'paragraph', content: course.title }],
          };
        });
        setLoadedDocMods((prev) => ({ ...prev, [course.id]: mods }));
        setReadingView({ courseId: course.id, moduleId: mods[0].id });
      }).catch(() => {});
    }
    const targetMod = (moduleId ? course.modules.find((m) => m.id === moduleId) : null) || course.modules[0];
    if (!targetMod) return;
    setSelectedCourseId(course.id);
    setReadingView({ courseId: course.id, moduleId: targetMod.id });
  };

  const handleToggleModuleComplete = (modId: string, badgeTitle: string, courseTitle: string) => {
    const nextVal = !completedMap[modId];
    setCompletedMap((prev) => ({ ...prev, [modId]: nextVal }));
    if (nextVal) {
      playSuccess();
      awardHabitsXp(25, 10, `JYM ${courseTitle}: ${badgeTitle}`);
      awardStudyCard('jym');
      notify(`Sticker Earned: ${badgeTitle} (+25 XP)`);
    } else {
      playToggle();
    }
  };

  const handleToggleBlockHighlight = (block: ContentBlock) => {
    if (!activeReadingData) return;
    const existing = highlights.find((h) => h.blockId === block.id);
    if (existing) {
      playToggle();
      setHighlights((prev) => prev.filter((h) => h.blockId !== block.id));
    } else {
      playSuccess();
      const newHighlight: HighlightItem = {
        id: `hl-${Date.now()}`,
        blockId: block.id,
        text: block.content,
        color: activeHighlighterColor,
      };
      setHighlights((prev) => [newHighlight, ...prev]);
      notify(`Highlighted (${activeHighlighterColor.toUpperCase()})`);
    }
  };

  const surfaceBg = isCream ? 'bg-[#EAD9B7]/75 border-[#2B241C]/40' : 'bg-[#18161E]/90 border-[#EBE4D6]/20';
  const cardBg = isCream ? 'bg-[#F3E5C8]/90 border-[#2B241C]/45' : 'bg-[#18161E]/90 border-[#EBE4D6]/20';
  const accentBg = isCream ? 'bg-[#D7C094] text-[#221C16] border-[#2B241C]/60' : 'bg-[#F0CC66] text-[#141218] border-[#F0CC66]';

  return (
    <div className={`flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden ${isCream ? 'bg-[#EFE1C6] text-[#221C16]' : 'bg-[#141218] text-[#F2ECE1]'}`}>
      {/* Toast Notification */}
      {toastMessage && (
        <div className={`fixed bottom-5 right-5 z-50 px-3.5 py-2 border font-mono text-xs font-bold shadow-xl ${accentBg}`}>
          {toastMessage}
        </div>
      )}

      {/* 1. LEFT SIDEBAR: CLASS DIRECTORY & AGE RANKS */}
      <aside className={`lg:w-64 xl:w-72 border-b lg:border-b-0 lg:border-r flex flex-col justify-between shrink-0 overflow-y-auto ${surfaceBg}`}>
        <div>
          <div className={`px-4 py-3.5 flex items-center justify-between border-b ${isCream ? 'border-[#2B241C]/35' : 'border-[#EBE4D6]/20'}`}>
            <div className="flex items-center gap-2.5">
              <div className={`w-7 h-7 border flex items-center justify-center font-mono text-xs font-bold ${accentBg}`}>
                ▲
              </div>
              <div>
                <span className={`font-mono font-bold text-xs tracking-[0.16em] uppercase block leading-none ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
                  SCOUTMANUAL
                </span>
                <span className="text-[9px] font-mono uppercase tracking-widest opacity-60 mt-1 block">
                  TIRO // YOUTH &amp; PATHFINDER
                </span>
              </div>
            </div>
          </div>

          <nav className="p-3 space-y-1">
            <p className="px-2 pb-1 text-[9px] font-mono uppercase tracking-[0.2em] opacity-55">
              // DIRECTORY
            </p>
            {(
              [
                ['explore', jt.explore],
                ['bookmarks', jt.saved],
                ['badges', jt.badges],
              ] as const
            ).map(([id, label]) => {
              const isActive = activeNav === id && !readingView && !showFieldTree && !showKnotLab && !showSash && !showMorse && !showKitBuilder;
              return (
                <button
                  key={id}
                  onClick={() => {
                    playToggle();
                    setShowFieldTree(false);
                    setShowKnotLab(false);
                    setShowSash(false);
                    setShowMorse(false);
                    setShowKitBuilder(false);
                    setReadingView(null);
                    setActiveNav(id);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 text-xs font-mono uppercase tracking-wider border transition-all ${
                    isActive
                      ? `${accentBg} font-bold`
                      : isCream
                        ? 'border-transparent hover:border-[#2B241C]/40 hover:bg-[#EFE1C6]'
                        : 'border-transparent hover:border-[#EBE4D6]/25 hover:bg-[#141218]'
                  }`}
                >
                  <span>{label}</span>
                  {id === 'badges' && (
                    <span className={`text-[10px] px-1.5 py-0.5 font-mono border ${isCream ? 'border-[#2B241C]/40' : 'border-[#EBE4D6]/25'}`}>
                      {stats.earnedBadgesCount}
                    </span>
                  )}
                </button>
              );
            })}
            <button
              onClick={() => {
                playToggle();
                setReadingView(null);
                setShowKnotLab(false);
                setShowSash(false);
                setShowMorse(false);
                setShowFieldTree((v) => !v);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 text-xs font-mono uppercase tracking-wider border transition-all ${
                showFieldTree
                  ? `${accentBg} font-bold`
                  : isCream
                    ? 'border-transparent hover:border-[#2B241C]/40 hover:bg-[#EFE1C6]'
                    : 'border-transparent hover:border-[#EBE4D6]/25 hover:bg-[#141218]'
              }`}
            >
              <span>{jt.fieldTrees}</span>
              <span className="text-[9px]">3</span>
            </button>
            <button
              onClick={() => {
                playToggle();
                setReadingView(null);
                setShowFieldTree(false);
                setShowSash(false);
                setShowMorse(false);
                setShowKnotLab((v) => !v);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 text-xs font-mono uppercase tracking-wider border transition-all ${
                showKnotLab
                  ? `${accentBg} font-bold`
                  : isCream
                    ? 'border-transparent hover:border-[#2B241C]/40 hover:bg-[#EFE1C6]'
                    : 'border-transparent hover:border-[#EBE4D6]/25 hover:bg-[#141218]'
              }`}
            >
              <span>{jt.knotLab}</span>
              <span className="text-[9px]">4</span>
            </button>
            <button
              onClick={() => {
                playToggle();
                setReadingView(null);
                setShowFieldTree(false);
                setShowKnotLab(false);
                setShowMorse(false);
                setShowSash((v) => !v);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 text-xs font-mono uppercase tracking-wider border transition-all ${
                showSash
                  ? `${accentBg} font-bold`
                  : isCream
                    ? 'border-transparent hover:border-[#2B241C]/40 hover:bg-[#EFE1C6]'
                    : 'border-transparent hover:border-[#EBE4D6]/25 hover:bg-[#141218]'
              }`}
            >
              <span>{jt.sash}</span>
              <span className="text-[9px]">★</span>
            </button>

            <button
              onClick={() => {
                playToggle();
                setReadingView(null);
                setShowFieldTree(false);
                setShowKnotLab(false);
                setShowSash(false);
                setShowKitBuilder(false);
                setShowMorse((v) => !v);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 text-xs font-mono uppercase tracking-wider border transition-all ${
                showMorse
                  ? `${accentBg} font-bold`
                  : isCream
                    ? 'border-transparent hover:border-[#2B241C]/40 hover:bg-[#EFE1C6]'
                    : 'border-transparent hover:border-[#EBE4D6]/25 hover:bg-[#141218]'
              }`}
            >
              <span>Morse &amp; Signal Mirror</span>
              <span className="text-[9px]">···</span>
            </button>
            <button
              onClick={() => {
                playToggle();
                setReadingView(null);
                setShowFieldTree(false);
                setShowKnotLab(false);
                setShowSash(false);
                setShowMorse(false);
                setShowKitBuilder((v) => !v);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 text-xs font-mono uppercase tracking-wider border transition-all ${
                showKitBuilder
                  ? `${accentBg} font-bold`
                  : isCream
                    ? 'border-transparent hover:border-[#2B241C]/40 hover:bg-[#EFE1C6]'
                    : 'border-transparent hover:border-[#EBE4D6]/25 hover:bg-[#141218]'
              }`}
            >
              <span>Survival Kit Builder</span>
              <span className="text-[9px]">KIT</span>
            </button>

            <div className={`pt-4 mt-3 border-t ${isCream ? 'border-[#2B241C]/30' : 'border-[#EBE4D6]/15'}`}>
              <p className="px-2 pb-1.5 text-[9px] font-mono uppercase tracking-[0.2em] opacity-55">
                // AGE RANKS
              </p>
              <div className="space-y-1">
                <button
                  onClick={() => {
                    playToggle();
                    setReadingView(null);
                    setShowFieldTree(false);
                    setShowKnotLab(false);
                    setShowSash(false);
                    setShowMorse(false);
                    setSelectedRank('all');
                  }}
                  className={`w-full flex items-center justify-between px-3 py-1.5 text-[11px] font-mono uppercase border transition-colors ${
                    selectedRank === 'all'
                      ? isCream ? 'bg-[#E4D1AD] border-[#2B241C]/60 font-bold' : 'bg-[#22202B] text-[#F0CC66] border-[#F0CC66]/50 font-bold'
                      : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <span>All Age Divisions</span>
                  <span className="text-[10px]">ALL</span>
                </button>
                {SCOUT_RANKS.map((rank) => (
                  <button
                    key={rank.id}
                    onClick={() => {
                      playToggle();
                      setReadingView(null);
                      setShowFieldTree(false);
                      setShowKnotLab(false);
                      setShowSash(false);
                      setShowMorse(false);
                      setSelectedRank(rank.id);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-1.5 text-[11px] font-mono border transition-colors ${
                      selectedRank === rank.id
                        ? isCream ? 'bg-[#E4D1AD] border-[#2B241C]/60 font-bold' : 'bg-[#22202B] text-[#F0CC66] border-[#F0CC66]/50 font-bold'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <span className="uppercase">{rank.name}</span>
                    <span className="text-[10px] opacity-60">{rank.ageRange}</span>
                  </button>
                ))}
              </div>
            </div>
          </nav>
        </div>

        <div className={`hidden lg:block p-3.5 m-3 border relative ${cardBg}`}>
          <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
          <div className={`flex items-center justify-between text-[10px] font-mono uppercase tracking-widest mb-1 font-bold ${isCream ? 'text-[#2F6F4E]' : 'text-[#4ECDC4]'}`}>
            <span>OFFLINE PACK</span>
            <span className="opacity-65">100% LOCAL</span>
          </div>
          <p className="text-[11px] opacity-75 leading-relaxed">
            All handbooks, diagrams, and highlight notes work with zero signal.
          </p>
        </div>
      </aside>

      {/* 2. MIDDLE MAIN CONTENT: MODULE READER OR DIRECTORY */}
      <main className="flex-1 min-w-0 overflow-y-auto px-4 sm:px-6 py-5 space-y-5">
        {showKitBuilder && !activeReadingData ? (() => {
          const KIT_ITEMS = [
            { id: 'water', name: '2L Water + Purification Tabs', cat: 'Hydration', kg: 2.1 },
            { id: 'first_aid', name: 'Trauma & Bandage First-Aid Kit', cat: 'Medical', kg: 0.65 },
            { id: 'compass', name: 'Baseplate Compass & Paper Map', cat: 'Navigation', kg: 0.18 },
            { id: 'fire', name: 'Ferro Rod + Waterproof Tinder', cat: 'Firecraft', kg: 0.12 },
            { id: 'shelter', name: 'Emergency Tarp + 10m Paracord', cat: 'Shelter', kg: 0.85 },
            { id: 'light', name: 'Headlamp + Spare Batteries', cat: 'Signal', kg: 0.22 },
            { id: 'rations', name: '72h High-Calorie Field Rations', cat: 'Food', kg: 1.4 },
            { id: 'whistle', name: 'Signal Mirror & Storm Whistle', cat: 'Signal', kg: 0.08 },
          ];
          const packed = KIT_ITEMS.filter((it) => kitChecked[it.id]);
          const totalKg = packed.reduce((s, it) => s + it.kg, 0);
          const pct = Math.round((packed.length / KIT_ITEMS.length) * 100);
          return (
            <div className="max-w-3xl mx-auto space-y-4">
              <div className="flex items-center justify-between border-b border-current/20 pb-3">
                <div>
                  <div className={`font-mono text-[10px] font-bold uppercase tracking-widest ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
                    FIELD SURVIVAL &amp; FIRST-AID
                  </div>
                  <h2 className="text-xl font-extrabold mt-0.5">Offline Pack &amp; Emergency Kit Builder</h2>
                </div>
                <button onClick={() => setShowKitBuilder(false)} className={`px-3 py-1 border font-mono text-xs uppercase ${cardBg}`}>
                  {jt.backClasses}
                </button>
              </div>
              <div className={`border p-4 grid grid-cols-3 gap-3 font-mono text-xs ${cardBg}`}>
                <div><div className="opacity-60 text-[10px]">PACK WEIGHT</div><div className="text-lg font-extrabold text-[#F0CC66]">{totalKg.toFixed(2)} kg</div></div>
                <div><div className="opacity-60 text-[10px]">ITEMS PACKED</div><div className="text-lg font-extrabold">{packed.length} / {KIT_ITEMS.length}</div></div>
                <div><div className="opacity-60 text-[10px]">READINESS</div><div className="text-lg font-extrabold text-[#4ECDC4]">{pct}%</div></div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {KIT_ITEMS.map((it) => {
                  const on = !!kitChecked[it.id];
                  return (
                    <button
                      key={it.id}
                      onClick={() => {
                        playToggle();
                        setKitChecked((p) => ({ ...p, [it.id]: !p[it.id] }));
                      }}
                      className={`p-3 border text-left flex items-center justify-between transition-colors ${
                        on ? 'border-[#4ECDC4] bg-[#4ECDC4]/15' : cardBg
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold">{it.name}</div>
                        <div className="font-mono text-[10px] opacity-65">{it.cat} · {it.kg} kg</div>
                      </div>
                      <span className={`font-mono text-xs font-bold ${on ? 'text-[#4ECDC4]' : 'opacity-40'}`}>{on ? '✓ PACKED' : 'ADD'}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })() : showMorse && !activeReadingData ? (() => {
          const MORSE: Record<string, string> = {
            A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---',
            K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-',
            U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..', '0': '-----', '1': '.----', '2': '..---',
          };
          const code = morseText.toUpperCase().split('').map((c) => MORSE[c] || (c === ' ' ? '/' : '')).filter(Boolean).join(' ');
          const playMorse = async () => {
            const Ctx = window.AudioContext || (window as any).webkitAudioContext;
            const ctx = Ctx ? new Ctx() : null;
            for (const ch of code) {
              if (ch === '.' || ch === '-') {
                setMorseLit(true);
                if (ctx) {
                  const o = ctx.createOscillator();
                  const g = ctx.createGain();
                  o.frequency.value = 650;
                  g.gain.value = 0.05;
                  o.connect(g);
                  g.connect(ctx.destination);
                  o.start();
                  await new Promise((r) => setTimeout(r, ch === '.' ? morseSpeed : morseSpeed * 3));
                  o.stop();
                } else {
                  await new Promise((r) => setTimeout(r, ch === '.' ? morseSpeed : morseSpeed * 3));
                }
                setMorseLit(false);
                await new Promise((r) => setTimeout(r, morseSpeed));
              } else {
                await new Promise((r) => setTimeout(r, morseSpeed * 2));
              }
            }
            ctx?.close().catch(() => {});
          };
          return (
            <div className="max-w-3xl mx-auto space-y-4">
              <div className="flex items-center justify-between border-b border-current/20 pb-3">
                <div>
                  <div className={`font-mono text-[10px] font-bold uppercase tracking-widest ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
                    FIELD COMMUNICATIONS
                  </div>
                  <h2 className="text-xl font-extrabold mt-0.5">Morse Code &amp; Signal Mirror Trainer</h2>
                </div>
                <button onClick={() => setShowMorse(false)} className={`px-3 py-1 border font-mono text-xs uppercase ${cardBg}`}>
                  {jt.backClasses}
                </button>
              </div>
              <div className={`border p-5 space-y-4 ${cardBg}`}>
                <div className="flex items-center gap-3">
                  <div className={`w-16 h-16 rounded-full border-2 flex items-center justify-center font-mono text-xs font-bold transition-all ${
                    morseLit ? 'bg-[#F0CC66] border-white text-[#141218] shadow-[0_0_24px_#F0CC66]' : 'border-current/30 opacity-60'
                  }`}>
                    {morseLit ? 'FLASH' : 'MIRROR'}
                  </div>
                  <input
                    value={morseText}
                    onChange={(e) => setMorseText(e.target.value)}
                    placeholder="Type SOS or message..."
                    className="flex-1 h-10 px-3 border border-current/30 bg-transparent font-mono text-sm uppercase focus:outline-none"
                  />
                </div>
                <div className="p-3 border border-current/20 font-mono text-lg tracking-widest">{code || '... --- ...'}</div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-1.5 font-mono text-[10px]">
                    {([['SLOW', 320], ['MED', 170], ['FAST', 85]] as const).map(([lbl, ms]) => (
                      <button key={lbl} onClick={() => setMorseSpeed(ms)} className={`px-2.5 py-1 border ${morseSpeed === ms ? accentBg : 'border-current/25'}`}>
                        {lbl}
                      </button>
                    ))}
                  </div>
                  <button onClick={playMorse} className={`px-4 py-1.5 border font-mono text-xs font-bold uppercase ${accentBg}`}>
                    ▶ TRANSMIT SIGNAL
                  </button>
                </div>
              </div>
            </div>
          );
        })() : showSash && !activeReadingData ? (() => {
          const earned = getMasterySeals().filter((s) => s.app === 'vesper' || s.app === 'astrolabe' || s.app === 'nova');
          return (
            <div className="max-w-3xl mx-auto space-y-4">
              <div className="flex items-center justify-between border-b border-current/20 pb-3">
                <div>
                  <div className={`font-mono text-[10px] font-bold uppercase tracking-widest ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
                    PATHFINDER UNIFORM &amp; HONORS
                  </div>
                  <h2 className="text-xl font-extrabold mt-0.5">Mastery Honor Sash ({earned.length} Pinned)</h2>
                </div>
                <button onClick={() => setShowSash(false)} className={`px-3 py-1 border font-mono text-xs uppercase ${cardBg}`}>
                  {jt.backClasses}
                </button>
              </div>
              <div className="relative border-2 border-[#2F6F4E] bg-gradient-to-br from-[#1b4332] to-[#081c15] text-[#F2ECE1] p-6 space-y-4 shadow-xl">
                <div className="font-mono text-[10px] uppercase tracking-widest text-[#F0CC66]">
                  CLASS RANK: {selectedRank.toUpperCase()} · {stats.earnedBadgesCount} COURSE BADGES
                </div>
                <div className="flex flex-wrap gap-3">
                  {earned.length === 0 ? (
                    <p className="text-xs opacity-75">Complete Knot Animator, Field Decision Trees, Sanctuary 3D, or Sky Logbook to pin badges onto your sash!</p>
                  ) : (
                    earned.map((s) => (
                      <div key={`${s.app}-${s.id}`} className="w-24 h-24 rounded-full border-2 border-[#F0CC66] bg-[#141218]/80 flex flex-col items-center justify-center p-2 text-center shadow-lg">
                        <span className="text-sm text-[#F0CC66]">★</span>
                        <span className="font-mono text-[9px] font-bold leading-tight mt-1">{s.label}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          );
        })() : showKnotLab && !activeReadingData ? (() => {
          const KNOTS = {
            square: {
              name: 'Square Knot (Reef)',
              use: 'Joining two ropes of equal thickness — "Right over Left, Left over Right".',
              steps: [
                'Hold left (gold) and right (teal) ends parallel.',
                'Cross Right working end OVER Left standing line.',
                'Tuck Right end UNDER to form the first half-hitch.',
                'Now cross Left end OVER Right end.',
                'Tuck Left end UNDER through the opposite bight.',
                'Pull both pairs symmetrically — dressed flat Square Knot!',
              ],
            },
            bowline: {
              name: 'Bowline (Rescue Loop)',
              use: 'Non-slip fixed rescue loop — "Rabbit comes out of the hole, around the tree, back down".',
              steps: [
                'Form a small overhand loop ("the rabbit hole") in the standing line.',
                'Bring the working end up through the hole from underneath.',
                'Wrap the working end behind the standing part ("around the tree").',
                'Feed the working end back down into the loop.',
                'Hold the bight and pull the standing line to dress the collar.',
                'Test tension — fixed rescue loop holds under load without jamming!',
              ],
            },
            clove: {
              name: 'Clove Hitch (Pioneering)',
              use: 'Starting and ending timber lashings around a spar or tent stake.',
              steps: [
                'Pass the rope around the spar from front to back.',
                'Cross diagonally over the standing part to form an X.',
                'Wrap a second turn around the spar on the opposite side.',
                'Tuck the working end under the diagonal crossing bridge.',
                'Align both turns neatly around the spar.',
                'Apply tension — friction locks both turns against the timber!',
              ],
            },
            taut: {
              name: 'Taut-Line Hitch (Guyline)',
              use: 'Adjustable tent guyline hitch that slides when pushed and locks under tension.',
              steps: [
                'Pass working end around the tent stake to form a long bight.',
                'Wrap working end TWICE around the standing line inside the bight.',
                'Slide the two coils snug toward the stake.',
                'Bring working end above the coils and wrap ONE half-hitch outside.',
                'Dress all three coils neatly in line.',
                'Slide knot to adjust tension — locks firm when wind pulls the tent!',
              ],
            },
          };
          const activeKnot = KNOTS[knotType];
          const pull = (knotTension - 50) * 0.22;
          return (
            <div className="max-w-4xl mx-auto space-y-4">
              <div className="flex items-center justify-between border-b border-current/20 pb-3">
                <div>
                  <div className={`font-mono text-[10px] font-bold uppercase tracking-widest ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
                    INTERACTIVE PIONEERING LAB
                  </div>
                  <h2 className="text-xl font-extrabold mt-0.5">Knot-Tying Step Animator</h2>
                </div>
                <button
                  onClick={() => setShowKnotLab(false)}
                  className={`px-3 py-1 border font-mono text-xs uppercase ${cardBg}`}
                >
                  {jt.backClasses}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {(['square', 'bowline', 'clove', 'taut'] as const).map((k) => (
                  <button
                    key={k}
                    onClick={() => { playClick(); setKnotType(k); setKnotStep(1); }}
                    className={`px-3 py-1.5 border font-mono text-xs font-bold uppercase ${
                      knotType === k ? accentBg : cardBg
                    }`}
                  >
                    {KNOTS[k].name}
                  </button>
                ))}
              </div>
              <div className={`border p-4 space-y-4 ${cardBg}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-base font-bold">{activeKnot.name}</div>
                    <div className="text-xs opacity-75">{activeKnot.use}</div>
                  </div>
                  <span className={`px-2.5 py-1 border font-mono text-xs font-bold ${accentBg}`}>
                    STEP {knotStep} / 6
                  </span>
                </div>
                <svg viewBox="0 0 420 155" className="w-full h-44 bg-[#0e0c14] border border-current/20">
                  {/* Spar / Stake reference for hitches */}
                  {(knotType === 'clove' || knotType === 'taut') && (
                    <rect x="192" y="10" width="36" height="135" rx="7" fill="#3a2f24" stroke="#8a7256" strokeWidth="1.5" />
                  )}

                  {knotType === 'square' && (() => {
                    const slip = knotTestGranny && knotTension > 60 ? (knotTension - 60) * 0.45 : 0;
                    const lockPull = Math.min(18, pull * 0.6);
                    // Square knot: symmetrical interlocking left (gold) & right (teal) bights.
                    // Granny knot: right bight crosses asymmetrically and slips apart under load!
                    return (
                      <g strokeLinecap="round" strokeLinejoin="round" fill="none">
                        {/* Left Bight (Gold) */}
                        <path
                          d={`M ${24 - lockPull} 56 L 145 56 C ${195 - slip} 56, ${195 - slip} 102, 145 102 L ${24 - lockPull} 102`}
                          stroke="#F0CC66"
                          strokeWidth="8"
                        />
                        {/* Right Bight Under-pass Casing + Rope (Teal) */}
                        {knotStep >= 2 && (
                          <>
                            <path
                              d={
                                knotTestGranny
                                  ? `M ${396 + lockPull} 56 L ${265 + slip} 56 C ${212 + slip} 56, ${212 + slip} 102, ${265 + slip} 102 L ${396 + lockPull} 102`
                                  : `M ${396 + lockPull} 56 L 265 56 C 215 56, 215 102, 265 102 L ${396 + lockPull} 102`
                              }
                              stroke="#0e0c14"
                              strokeWidth="12"
                            />
                            <path
                              d={
                                knotTestGranny
                                  ? `M ${396 + lockPull} 56 L ${265 + slip} 56 C ${212 + slip} 56, ${212 + slip} 102, ${265 + slip} 102 L ${396 + lockPull} 102`
                                  : `M ${396 + lockPull} 56 L 265 56 C 215 56, 215 102, 265 102 L ${396 + lockPull} 102`
                              }
                              stroke="#4ECDC4"
                              strokeWidth="8"
                            />
                          </>
                        )}
                        {/* Interlock Cross-overs (step 3+) */}
                        {knotStep >= 3 && (
                          <>
                            <path
                              d={`M 160 56 C 185 56, 185 102, 160 102`}
                              stroke="#0e0c14"
                              strokeWidth="11"
                            />
                            <path
                              d={`M 160 56 C 185 56, 185 102, 160 102`}
                              stroke="#F0CC66"
                              strokeWidth="8"
                            />
                          </>
                        )}
                        {knotStep >= 5 && !knotTestGranny && (
                          <>
                            <path d="M 250 102 C 225 102, 225 56, 250 56" stroke="#0e0c14" strokeWidth="11" />
                            <path d="M 250 102 C 225 102, 225 56, 250 56" stroke="#4ECDC4" strokeWidth="8" />
                          </>
                        )}
                        {knotStep >= 5 && knotTestGranny && (
                          <path
                            d={`M ${250 + slip} 56 C ${222 + slip} 56, ${222 + slip} 102, ${250 + slip} 102`}
                            stroke="#ef4444"
                            strokeWidth="3"
                            strokeDasharray="3 3"
                          />
                        )}
                      </g>
                    );
                  })()}

                  {knotType === 'bowline' && (
                    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
                      {/* Standing line + Rabbit Hole */}
                      <path d="M 35 78 L 155 78" stroke="#F0CC66" strokeWidth="8" />
                      {knotStep >= 1 && (
                        <circle cx="176" cy="64" r="18" stroke="#F0CC66" strokeWidth="8" />
                      )}
                      {/* Rescue Loop */}
                      {knotStep >= 2 && (
                        <path
                          d={`M 176 82 C 176 132, ${325 + pull * 0.5} 132, ${325 + pull * 0.5} 78 C ${325 + pull * 0.5} 30, 210 30, 195 56`}
                          stroke="#4ECDC4"
                          strokeWidth="8"
                        />
                      )}
                      {/* Around the tree + back down the hole */}
                      {knotStep >= 3 && (
                        <>
                          <path d="M 155 78 L 176 46" stroke="#0e0c14" strokeWidth="11" />
                          <path d="M 155 78 L 176 46" stroke="#F0CC66" strokeWidth="8" />
                        </>
                      )}
                      {knotStep >= 4 && (
                        <>
                          <path d="M 195 56 C 180 60, 174 75, 176 98" stroke="#0e0c14" strokeWidth="11" />
                          <path d="M 195 56 C 180 60, 174 75, 176 98" stroke="#4ECDC4" strokeWidth="8" />
                        </>
                      )}
                    </g>
                  )}

                  {knotType === 'clove' && (
                    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
                      {/* First wrap around spar */}
                      <path d={`M ${48 - pull * 0.4} 58 L 228 58`} stroke="#F0CC66" strokeWidth="8" />
                      {knotStep >= 2 && (
                        <path d="M 192 58 L 228 96" stroke="#0e0c14" strokeWidth="11" />
                      )}
                      {knotStep >= 2 && (
                        <path d="M 192 58 L 228 96" stroke="#F0CC66" strokeWidth="8" />
                      )}
                      {/* Second wrap + tuck under X bridge */}
                      {knotStep >= 3 && (
                        <path d={`M 192 96 L ${372 + pull * 0.4} 96`} stroke="#4ECDC4" strokeWidth="8" />
                      )}
                      {knotStep >= 4 && (
                        <>
                          <path d="M 210 42 L 210 112" stroke="#0e0c14" strokeWidth="10" />
                          <path d="M 210 42 L 210 112" stroke="#4ECDC4" strokeWidth="7" />
                        </>
                      )}
                    </g>
                  )}

                  {knotType === 'taut' && (
                    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
                      {/* Standing guyline */}
                      <path d={`M 38 78 L 192 78`} stroke="#F0CC66" strokeWidth="8" />
                      {/* Guyline bight around stake */}
                      {knotStep >= 1 && (
                        <path d={`M 228 78 L ${365 + pull * 0.4} 78`} stroke="#F0CC66" strokeWidth="8" />
                      )}
                      {/* Two inner coils */}
                      {knotStep >= 2 && (
                        <>
                          <ellipse cx="135" cy="78" rx="9" ry="22" stroke="#0e0c14" strokeWidth="11" />
                          <ellipse cx="135" cy="78" rx="9" ry="22" stroke="#4ECDC4" strokeWidth="7" />
                          <ellipse cx="155" cy="78" rx="9" ry="22" stroke="#0e0c14" strokeWidth="11" />
                          <ellipse cx="155" cy="78" rx="9" ry="22" stroke="#4ECDC4" strokeWidth="7" />
                        </>
                      )}
                      {/* One outer locking half-hitch */}
                      {knotStep >= 4 && (
                        <>
                          <ellipse cx="102" cy="78" rx="8" ry="20" stroke="#0e0c14" strokeWidth="11" />
                          <ellipse cx="102" cy="78" rx="8" ry="20" stroke="#6FE0A4" strokeWidth="7" />
                        </>
                      )}
                    </g>
                  )}

                  {knotStep === 6 && (
                    <circle
                      cx="210"
                      cy="78"
                      r={24}
                      fill="none"
                      stroke={knotType === 'square' && knotTestGranny && knotTension > 60 ? '#ef4444' : '#6FE0A4'}
                      strokeWidth="1.6"
                      strokeDasharray="4 3"
                    />
                  )}
                  <text x="16" y="143" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                    TENSION: {knotTension}% · STEP {knotStep}/6 · {knotType === 'square' ? (knotTestGranny ? 'GRANNY KNOT (UNSAFE)' : 'SQUARE REEF KNOT') : activeKnot.name.toUpperCase()}
                  </text>
                </svg>
                <div className="p-3 border border-current/20 font-mono text-xs">
                  <strong>Step {knotStep}:</strong> {activeKnot.steps[knotStep - 1]}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  <label className="space-y-1 font-mono text-[10px]">
                    <span className="uppercase opacity-75">STEP SCRUBBER (1 → 6)</span>
                    <input
                      type="range"
                      min={1}
                      max={6}
                      value={knotStep}
                      onChange={(e) => {
                        const s = Number(e.target.value);
                        setKnotStep(s);
                        if (s === 6) {
                          playSuccess();
                          recordMasterySeal('vesper', `knot_${knotType}`, `${activeKnot.name}`);
                          awardHabitsXp(15, 5, `Knot Mastered: ${activeKnot.name}`);
                        } else {
                          playClick();
                        }
                      }}
                      className="w-full accent-[#F0CC66]"
                    />
                  </label>
                  <label className="space-y-1 font-mono text-[10px]">
                    <div className="flex items-center justify-between">
                      <span className="uppercase opacity-75">
                        ROPE LOAD ({knotTension}%) · {knotTestGranny && knotTension > 60 ? 'GRANNY SLIPPED!' : 'LOCKED FIRM ✓'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setKnotTestGranny((g) => !g)}
                        className="px-1.5 py-0.5 border border-current/30 uppercase"
                      >
                        {knotTestGranny ? 'MODE: GRANNY' : 'MODE: SQUARE'}
                      </button>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={knotTension}
                      onChange={(e) => setKnotTension(Number(e.target.value))}
                      className="w-full accent-[#4ECDC4]"
                    />
                  </label>
                </div>
              </div>

              {/* Illustrated Knot & Hitch Tutorial Diagrams (EN / 日本語) */}
              {(() => {
                const jp = lang === 'ja';
                const KNOT_DIAGRAMS = [
                  { id: 'square', title: jp ? '本結び (Square Knot)' : 'Square / Reef Knot', file: jp ? 'square_knot_tutorial_diagram_jp.jpeg' : 'square_knot_tutorial_diagram.jpeg' },
                  { id: 'square_vs_granny', title: jp ? '本結び vs 縦結び' : 'Square vs Granny Knot', file: jp ? 'square_vs_granny_knot_jp.jpeg' : 'square_vs_granny_knot.jpeg' },
                  { id: 'bowline', title: jp ? 'もやい結び (Bowline)' : 'Bowline Rescue Loop', file: jp ? 'bowline_knot_tutorial_diagram_jp.jpeg' : 'bowline_knot_tutorial_diagram.jpeg' },
                  { id: 'clove', title: jp ? '巻き結び (Clove Hitch)' : 'Clove Hitch', file: jp ? 'clove_hitch_tutorial_diagram_jp.jpeg' : 'clove_hitch_tutorial_diagram.jpeg' },
                  { id: 'figure8', title: jp ? '8の字結び (Figure-8)' : 'Figure-8 Knot', file: jp ? 'figure_8_knot_tutorial_diagram_jp.jpeg' : 'figure_8_knot_tutorial_diagram.jpeg' },
                  { id: 'overhand', title: jp ? '止め結び (Overhand)' : 'Overhand Knot', file: jp ? 'overhand_knot_tutorial_diagram_jp.jpeg' : 'overhand_knot_tutorial_diagram.jpeg' },
                  { id: 'granny', title: jp ? '縦結び (Granny Knot)' : 'Granny Knot (Unsafe)', file: jp ? 'granny_knot_tutorial_diagram_jp.jpeg' : 'granny_knot_tutorial_diagram.jpeg' },
                  { id: 'timber', title: jp ? '立ち木結び (Timber Hitch)' : 'Timber Hitch', file: jp ? 'timber_hitch_tutorial_diagram_jp.jpeg' : 'timber_hitch_tutorial_diagram.jpeg' },
                  { id: 'two_half', title: jp ? 'ふた結び (Two Half Hitches)' : 'Two Half Hitches', file: jp ? 'two_half_hitches_tutorial_diagram_jp.jpeg' : 'two_half_hitches_tutorial_diagram.jpeg' },
                ];
                return (
                  <div className={`border p-4 space-y-3 ${cardBg}`}>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold uppercase tracking-wider">
                        {jp ? '図解ロープワーク・ノット＆ヒッチ全集 (日本語版)' : 'Illustrated Knot & Hitch Tutorial Diagrams'}
                      </span>
                      <span className="font-mono text-[10px] opacity-70">{KNOT_DIAGRAMS.length} DIAGRAMS · {jp ? 'JP' : 'EN'}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {KNOT_DIAGRAMS.map((d) => (
                        <figure key={d.id} className="border border-current/20 overflow-hidden bg-black/15">
                          <img
                            src={`/resources/educational/${d.file}`}
                            alt={d.title}
                            loading="lazy"
                            className="w-full h-44 object-contain bg-[#F6EFE0]"
                          />
                          <figcaption className="px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase truncate border-t border-current/15">
                            {d.title}
                          </figcaption>
                        </figure>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          );
        })() : showFieldTree && !activeReadingData ? (
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-current/20 pb-3">
              <div>
                <div className={`font-mono text-[10px] font-bold uppercase tracking-widest ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
                  INTERACTIVE FIELD DECISION TREES · HANDS-FREE VOICE COACH
                </div>
                <h2 className="text-xl font-extrabold mt-0.5">Survival &amp; First-Aid Protocols</h2>
              </div>
              <div className="flex items-center gap-2">
                <SttMicButton
                  onTranscript={(cmd) => {
                    const lower = cmd.toLowerCase();
                    if (lower.includes('next')) {
                      const nextIdx = Math.min(2, (treeStep[activeTreeId] || 0) + 1);
                      setTreeStep((p) => ({ ...p, [activeTreeId]: nextIdx }));
                    } else if (lower.includes('water')) setActiveTreeId('water');
                    else if (lower.includes('splint')) setActiveTreeId('splint');
                    else if (lower.includes('compass')) setActiveTreeId('compass');
                  }}
                />
                <TtsReadButton
                  text={
                    activeTreeId === 'water'
                      ? 'Water Purification. Pre-filter turbid water, bring to a rolling boil, then cool in a covered clean vessel.'
                      : activeTreeId === 'splint'
                        ? 'Splint and Bandage. Check pulse and sensation, pad rigid splint, immobilize joints above and below.'
                        : 'Compass Bearing. Hold compass flat, rotate housing to match bearing, follow landmark.'
                  }
                  label="VOICE COACH"
                />
                <button
                  onClick={() => setShowFieldTree(false)}
                  className={`px-3 py-1 border font-mono text-xs uppercase ${cardBg}`}
                >
                  {jt.backClasses}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {([
                {
                  id: 'water',
                  title: 'Water Purification',
                  steps: [
                    '1. Pre-filter turbid water through clean cloth or sand.',
                    '2. Bring to a rolling boil (1 min below 2,000m; 3 min above 2,000m).',
                    '3. Cool in covered clean vessel; store away from direct sun.',
                  ],
                },
                {
                  id: 'splint',
                  title: 'Splint & Bandage',
                  steps: [
                    '1. Immobilize joint above and below suspected fracture without straightening.',
                    '2. Pad rigid splints (sticks/poles) with cloth to prevent pressure points.',
                    '3. Tie snug knots away from injury; check distal pulse & warmth.',
                  ],
                },
                {
                  id: 'compass',
                  title: 'Compass Bearing',
                  steps: [
                    '1. Point Direction-of-Travel arrow at landmark or map azimuth.',
                    '2. Rotate bezel until Orienting Arrow boxes the red Magnetic Needle.',
                    '3. Sight distant terrain marker along bearing and march in segments.',
                  ],
                },
              ]).map((tree) => {
                const cur = treeStep[tree.id] ?? 0;
                return (
                  <div key={tree.id} className={`relative border p-4 flex flex-col justify-between gap-3 ${cardBg}`}>
                    <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                        <span className={isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}>PROTOCOL</span>
                        <span>STEP {cur + 1}/{tree.steps.length}</span>
                      </div>
                      <h3 className="text-sm font-bold">{tree.title}</h3>
                      <div className="space-y-1.5">
                        {tree.steps.map((st, sIdx) => (
                          <button
                            key={sIdx}
                            onClick={() => {
                              playToggle();
                              setTreeStep((p) => ({ ...p, [tree.id]: sIdx }));
                            }}
                            className={`w-full text-left p-2 border text-xs leading-relaxed transition-all ${
                              sIdx === cur
                                ? `${accentBg} font-bold`
                                : sIdx < cur
                                ? 'border-[#4ECDC4]/40 opacity-75'
                                : 'border-current/15 opacity-55'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        if (cur + 1 < tree.steps.length) {
                          playToggle();
                          setTreeStep((p) => ({ ...p, [tree.id]: cur + 1 }));
                        } else {
                          playSuccess();
                          awardHabitsXp(20, 10, `Field Protocol: ${tree.title}`);
                          notify(`Completed ${tree.title} (+20 XP)`);
                          setTreeStep((p) => ({ ...p, [tree.id]: 0 }));
                        }
                      }}
                      className={`w-full py-1.5 border font-mono text-[10px] font-bold uppercase ${accentBg}`}
                    >
                      {cur + 1 < tree.steps.length ? 'NEXT STEP →' : '★ COMPLETE (+20 XP)'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ) : activeReadingData ? (
          /* VIEW A: IMMERSIVE MODULE READER WITH SIDE HIGHLIGHTING */
          <div className="max-w-3xl mx-auto space-y-4">
            <ReaderHighlightBar
              activeColor={activeHighlighterColor}
              onSelectColor={setActiveHighlighterColor}
              isCream={isCream}
              leftSlot={
                <button
                  onClick={() => {
                    playToggle();
                    setReadingView(null);
                  }}
                  className={`px-3 py-1 border text-xs font-mono uppercase tracking-wider font-bold transition-colors ${
                    isCream ? 'border-[#2B241C]/55 bg-[#EFE1C6] hover:bg-[#D7C094]' : 'border-[#EBE4D6]/25 bg-[#141218] hover:border-[#F0CC66]'
                  }`}
                >
                  {jt.backClasses}
                </button>
              }
            />

            <article className={`relative border p-5 sm:p-7 space-y-5 ${cardBg}`}>
              <ArchitecturalCrosshairs isDark={!isCream} arm={5} />
              <header className={`pb-4 border-b space-y-2 ${isCream ? 'border-[#2B241C]/30' : 'border-[#EBE4D6]/20'}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider">
                  <span className={`font-bold ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
                    {activeReadingData.course.title} · MODULE {activeReadingData.mod.number}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <AmbientBar />
                    <VoicePicker />
                    <TtsReadButton
                      text={activeReadingData.mod.blocks.map((b) => b.content).join(' ')}
                      label="TIRO AUDIO"
                    />
                    <span className="opacity-65">{activeReadingData.mod.duration}</span>
                  </div>
                </div>
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                  {activeReadingData.mod.title}
                </h1>
              </header>

              <div className="space-y-4">
                {activeReadingData.mod.blocks.map((block) => {
                  const hl = highlights.find((h) => h.blockId === block.id);
                  const highlightStyle = hl
                    ? hl.color === 'gold'
                      ? 'bg-[#F3C64F]/18 border-l-4 border-[#F3C64F] pl-4 py-2'
                      : hl.color === 'teal'
                      ? 'bg-[#4ECDC4]/18 border-l-4 border-[#4ECDC4] pl-4 py-2'
                      : 'bg-[#E87A90]/18 border-l-4 border-[#E87A90] pl-4 py-2'
                    : 'border-l-2 border-transparent pl-3 hover:border-current/25';

                  if (block.type === 'heading') {
                    return (
                      <h2 key={block.id} className={`text-base font-mono font-bold uppercase tracking-wider pt-2 ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
                        {block.content}
                      </h2>
                    );
                  }
                  if (block.type === 'callout') {
                    return (
                      <div
                        key={block.id}
                        onClick={() => handleToggleBlockHighlight(block)}
                        className={`p-4 border cursor-pointer transition-all ${
                          isCream ? 'bg-[#EFE1C6] border-[#9E5B14]/45' : 'bg-[#141218] border-[#F0CC66]/40'
                        } ${highlightStyle}`}
                      >
                        <p className={`text-xs sm:text-sm font-mono leading-relaxed ${isCream ? 'text-[#9E5B14] font-semibold' : 'text-[#F0CC66]'}`}>
                          {block.content}
                        </p>
                      </div>
                    );
                  }
                  if (block.type === 'image') {
                    const txt = `${block.content} ${activeReadingData.mod.title}`.toLowerCase();
                    const jp = lang === 'ja';
                    const matchedDiagram =
                      txt.includes('granny') && txt.includes('square') ? (jp ? 'square_vs_granny_knot_jp.jpeg' : 'square_vs_granny_knot.jpeg') :
                      txt.includes('bowline') ? (jp ? 'bowline_knot_tutorial_diagram_jp.jpeg' : 'bowline_knot_tutorial_diagram.jpeg') :
                      txt.includes('clove') ? (jp ? 'clove_hitch_tutorial_diagram_jp.jpeg' : 'clove_hitch_tutorial_diagram.jpeg') :
                      txt.includes('figure') ? (jp ? 'figure_8_knot_tutorial_diagram_jp.jpeg' : 'figure_8_knot_tutorial_diagram.jpeg') :
                      txt.includes('timber') ? (jp ? 'timber_hitch_tutorial_diagram_jp.jpeg' : 'timber_hitch_tutorial_diagram.jpeg') :
                      txt.includes('half hitch') ? (jp ? 'two_half_hitches_tutorial_diagram_jp.jpeg' : 'two_half_hitches_tutorial_diagram.jpeg') :
                      txt.includes('granny') ? (jp ? 'granny_knot_tutorial_diagram_jp.jpeg' : 'granny_knot_tutorial_diagram.jpeg') :
                      txt.includes('overhand') ? (jp ? 'overhand_knot_tutorial_diagram_jp.jpeg' : 'overhand_knot_tutorial_diagram.jpeg') :
                      txt.includes('square') || txt.includes('reef') || txt.includes('knot') ? (jp ? 'square_knot_tutorial_diagram_jp.jpeg' : 'square_knot_tutorial_diagram.jpeg') :
                      null;
                    return (
                      <figure key={block.id} className={`my-4 border p-4 space-y-2 ${isCream ? 'bg-[#EFE1C6] border-[#2B241C]/40' : 'bg-[#141218] border-[#EBE4D6]/20'}`}>
                        {matchedDiagram ? (
                          <img
                            src={`/resources/educational/${matchedDiagram}`}
                            alt={block.content}
                            className="w-full max-h-80 object-contain bg-[#F6EFE0] border border-current/15"
                          />
                        ) : (
                          <div className="h-36 border border-dashed border-current/25 flex flex-col items-center justify-center text-center px-4">
                            <span className="text-xs font-mono uppercase tracking-widest font-bold">{block.content}</span>
                          </div>
                        )}
                        {block.caption && (
                          <figcaption className="text-xs font-mono opacity-75 border-l-2 border-[#F0CC66] pl-2.5">
                            {block.caption}
                          </figcaption>
                        )}
                      </figure>
                    );
                  }
                  return (
                    <div
                      key={block.id}
                      onClick={() => handleToggleBlockHighlight(block)}
                      className={`cursor-pointer transition-all py-1.5 ${highlightStyle}`}
                    >
                      <p className="text-sm sm:text-[15px] leading-7 opacity-95">{block.content}</p>
                      {hl && (
                        <div className={`mt-1 flex items-center justify-between text-[10px] font-mono uppercase tracking-wider ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
                          <span>HIGHLIGHTED ({hl.color})</span>
                          <span className="opacity-65">[CLICK TO REMOVE]</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <footer className={`pt-5 border-t flex flex-wrap items-center justify-between gap-3 ${isCream ? 'border-[#2B241C]/30' : 'border-[#EBE4D6]/20'}`}>
                <button
                  onClick={() =>
                    handleToggleModuleComplete(
                      activeReadingData.mod.id,
                      activeReadingData.mod.badgeTitle,
                      activeReadingData.course.title,
                    )
                  }
                  className={`px-4 py-2.5 text-xs font-mono font-bold uppercase tracking-wider border transition-all ${
                    activeReadingData.mod.completed
                      ? isCream ? 'bg-[#2F6F4E]/15 text-[#2F6F4E] border-[#2F6F4E]' : 'bg-[#4ECDC4]/15 text-[#4ECDC4] border-[#4ECDC4]'
                      : accentBg
                  }`}
                >
                  {activeReadingData.mod.completed
                    ? `✓ Sticker "${activeReadingData.mod.badgeTitle}" Earned`
                    : `Complete & Claim "${activeReadingData.mod.badgeTitle}" Sticker`}
                </button>

                {activeReadingData.modIndex + 1 < activeReadingData.course.modules.length && (
                  <button
                    onClick={() => {
                      playOpen();
                      setReadingView({
                        courseId: activeReadingData.course.id,
                        moduleId: activeReadingData.course.modules[activeReadingData.modIndex + 1].id,
                      });
                    }}
                    className={`px-4 py-2.5 border text-xs font-mono uppercase tracking-wider font-bold ${
                      isCream ? 'border-[#2B241C]/55 bg-[#EFE1C6] hover:bg-[#D7C094]' : 'border-[#EBE4D6]/25 bg-[#141218] hover:border-[#F0CC66]'
                    }`}
                  >
                    Next Module →
                  </button>
                )}
              </footer>
            </article>
          </div>
        ) : (
          /* VIEW B: RANK PROGRESSION & MERIT BADGE CLASSES */
          <>
            <header className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b ${isCream ? 'border-[#2B241C]/35' : 'border-[#EBE4D6]/20'}`}>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={jt.searchPlaceholder}
                className={`flex-1 max-w-xl h-9 px-3.5 border text-xs font-mono focus:outline-none ${
                  isCream
                    ? 'bg-[#F3E5C8] border-[#2B241C]/45 text-[#221C16] placeholder-[#221C16]/45'
                    : 'bg-[#18161E] border-[#EBE4D6]/25 text-[#F2ECE1] placeholder-[#F2ECE1]/45'
                }`}
              />
              <div className={`px-3 py-1.5 border text-[10px] font-mono uppercase tracking-wider font-bold ${isCream ? 'border-[#2F6F4E]/50 text-[#2F6F4E]' : 'border-[#4ECDC4]/40 text-[#4ECDC4]'}`}>
                ● OFFLINE_HANDBOOK // READY
              </div>
            </header>

            <section className="space-y-2.5">
              <div className={`text-[10px] font-mono uppercase tracking-[0.18em] font-bold ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
                // SELECT SCOUT AGE DIVISION
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                {SCOUT_RANKS.map((rank) => {
                  const isSelected = selectedRank === rank.id;
                  const rankCourses = courses.filter((c) => c.rankId === rank.id);
                  const doneBadges = rankCourses.filter((c) => c.completedModules === c.totalModules).length;
                  return (
                    <button
                      key={rank.id}
                      onClick={() => {
                        playToggle();
                        setSelectedRank(isSelected ? 'all' : rank.id);
                      }}
                      className={`text-left p-3 border transition-all ${
                        isSelected
                          ? isCream ? 'bg-[#E4D1AD] border-[#2B241C]' : 'bg-[#22202B] border-[#F0CC66]'
                          : `${cardBg} hover:opacity-100`
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono uppercase mb-1">
                        <span className={`font-bold ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>{rank.code}</span>
                        <span className="opacity-65">{rank.ageRange}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wide">{rank.name}</h3>
                        <span className={`text-[10px] font-mono font-bold ${isCream ? 'text-[#2F6F4E]' : 'text-[#4ECDC4]'}`}>
                          {doneBadges}/{rankCourses.length} BADGES
                        </span>
                      </div>
                      <p className="text-[11px] opacity-70 mt-1 line-clamp-2">{rank.description}</p>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="space-y-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => {
                      playToggle();
                      setSelectedCategory(cat);
                    }}
                    className={`px-2.5 py-1 border font-mono text-[10px] uppercase tracking-wider transition-colors ${
                      selectedCategory === cat
                        ? `${accentBg} font-bold`
                        : isCream ? 'border-[#2B241C]/35 bg-[#F3E5C8]/60 opacity-75 hover:opacity-100' : 'border-[#EBE4D6]/20 bg-[#18161E] opacity-75 hover:opacity-100'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-2.5">
                {filteredCourses.map((course) => {
                  const pct = course.totalModules ? Math.round((course.completedModules / course.totalModules) * 100) : 0;
                  const isEarned = course.completedModules === course.totalModules && course.totalModules > 0;
                  const isActive = activeCourse.id === course.id;
                  return (
                    <article
                      key={course.id}
                      onClick={() => setSelectedCourseId(course.id)}
                      className={`relative border p-3 flex flex-col justify-between gap-2 cursor-pointer transition-all ${
                        isActive
                          ? isCream ? 'bg-[#E4D1AD]/90 border-[#2B241C]' : 'bg-[#22202B] border-[#F0CC66]'
                          : cardBg
                      }`}
                    >
                      <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
                      <div>
                        <div className="flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-current/15 font-mono text-[9px]">
                          <span className={`uppercase font-bold truncate ${
                            isEarned
                              ? isCream ? 'text-[#2F6F4E]' : 'text-[#4ECDC4]'
                              : 'opacity-75'
                          }`}>
                            {isEarned ? `★ ${course.badgeName}` : course.category}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="opacity-60">{course.estimatedHours}H</span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSavedMap((prev) => ({ ...prev, [course.id]: !course.isBookmarked }));
                              }}
                              className={`px-1 border ${course.isBookmarked ? accentBg : 'border-current/25 opacity-60'}`}
                            >
                              {course.isBookmarked ? '★' : '☆'}
                            </button>
                          </div>
                        </div>

                        <div className="flex items-start gap-2.5">
                          <div className={`w-8 h-8 border flex items-center justify-center shrink-0 ${
                            isEarned
                              ? isCream ? 'border-[#2F6F4E] bg-[#2F6F4E]/15 text-[#2F6F4E]' : 'border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4]'
                              : isCream ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#9E5B14]' : 'border-[#EBE4D6]/25 bg-[#141218] text-[#F0CC66]'
                          }`}>
                            <BadgeGlyph type={course.iconType} className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-xs font-bold leading-tight truncate">{course.title}</h3>
                            <p className="text-[11px] opacity-75 line-clamp-2 mt-0.5 leading-snug">{course.description}</p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-center justify-between font-mono text-[9px] opacity-75">
                          <span>{course.completedModules}/{course.totalModules} MODS</span>
                          <span>{pct}%</span>
                        </div>
                        <div className={`h-1 w-full overflow-hidden ${isCream ? 'bg-[#2B241C]/15' : 'bg-[#EBE4D6]/15'}`}>
                          <div
                            className={`h-full transition-all ${isEarned ? 'bg-[#4ECDC4]' : isCream ? 'bg-[#9E5B14]' : 'bg-[#F0CC66]'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenModuleReader(course);
                          }}
                          className={`w-full py-1 border font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] transition-colors ${accentBg}`}
                        >
                          {tr('readBook')}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </main>

      {/* 3. RIGHT CONTEXTUAL PANEL: LOGBOOK, CLICKABLE MODULES & HIGHLIGHTS */}
      <aside className={`lg:w-80 xl:w-92 border-t lg:border-t-0 lg:border-l p-4 flex flex-col justify-between shrink-0 overflow-y-auto space-y-5 ${surfaceBg}`}>
        <div className="space-y-4">
          <div className={`flex items-center justify-between pb-3 border-b ${isCream ? 'border-[#2B241C]/35' : 'border-[#EBE4D6]/20'}`}>
            <div className="flex items-center gap-2.5">
              <div className={`w-8 h-8 border font-mono font-bold flex items-center justify-center text-xs ${accentBg}`}>
                SC
              </div>
              <div>
                <h2 className="text-xs font-mono uppercase tracking-wider font-bold">SCOUT_CADET // 04</h2>
                <p className="text-[10px] font-mono opacity-60">Troop Offline Logbook</p>
              </div>
            </div>
            <span className={`px-2 py-0.5 border text-[10px] font-mono uppercase font-bold ${isCream ? 'border-[#9E5B14]/50 text-[#9E5B14]' : 'border-[#F0CC66]/50 text-[#F0CC66]'}`}>
              {stats.earnedBadgesCount} BADGES
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className={`p-2.5 border ${cardBg}`}>
              <div className="text-[9px] font-mono uppercase opacity-65">MODULES DONE</div>
              <p className="text-base font-mono font-bold mt-0.5">
                {stats.completedModulesAll}<span className="text-xs opacity-55">/{stats.totalModulesAll}</span>
              </p>
            </div>
            <div className={`p-2.5 border ${cardBg}`}>
              <div className="text-[9px] font-mono uppercase opacity-65">RANK PROGRESS</div>
              <p className={`text-base font-mono font-bold mt-0.5 ${isCream ? 'text-[#2F6F4E]' : 'text-[#4ECDC4]'}`}>
                {stats.overallPercent}%
              </p>
            </div>
          </div>

          <div className={`pt-2 border-t ${isCream ? 'border-[#2B241C]/30' : 'border-[#EBE4D6]/15'}`}>
            <div className="flex items-center justify-between mb-1">
              <span className={`text-[10px] font-mono uppercase tracking-[0.16em] font-bold ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
                // CLASS MODULES (READ)
              </span>
              <span className="text-[10px] font-mono opacity-60">{activeCourse.totalModules} MODS</span>
            </div>
            <h3 className="text-xs font-bold">{activeCourse.title}</h3>

            <div className="mt-2.5 space-y-1.5 max-h-[280px] overflow-y-auto pr-1">
              {activeCourse.modules.map((mod) => {
                const isReading = readingView?.courseId === activeCourse.id && readingView?.moduleId === mod.id;
                return (
                  <div
                    key={mod.id}
                    onClick={() => handleOpenModuleReader(activeCourse, mod.id)}
                    className={`p-2.5 border flex items-start gap-2.5 cursor-pointer transition-all ${
                      isReading
                        ? isCream ? 'bg-[#E4D1AD] border-[#2B241C]' : 'bg-[#22202B] border-[#F0CC66]'
                        : mod.completed
                        ? isCream ? 'bg-[#2F6F4E]/10 border-[#2F6F4E]/45' : 'bg-[#4ECDC4]/10 border-[#4ECDC4]/40'
                        : cardBg
                    }`}
                  >
                    <span className={`text-xs font-mono font-bold mt-0.5 ${mod.completed ? (isCream ? 'text-[#2F6F4E]' : 'text-[#4ECDC4]') : (isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]')}`}>
                      {mod.number}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium leading-snug">{mod.title}</p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span className="text-[9px] font-mono opacity-60">{mod.duration}</span>
                        <span className={`px-1.5 text-[9px] font-mono font-bold uppercase border ${
                          mod.completed ? accentBg : 'border-current/20 opacity-65'
                        }`}>
                          {mod.completed ? `★ ${mod.badgeTitle}` : mod.badgeTitle}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleModuleComplete(mod.id, mod.badgeTitle, activeCourse.title);
                      }}
                      className={`w-5 h-5 border flex items-center justify-center text-[10px] font-bold shrink-0 ${
                        mod.completed
                          ? isCream ? 'border-[#2F6F4E] bg-[#2F6F4E] text-[#EFE1C6]' : 'border-[#4ECDC4] bg-[#4ECDC4] text-[#141218]'
                          : 'border-current/30 text-transparent hover:border-current'
                      }`}
                    >
                      ✓
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className={`pt-2 border-t space-y-2 ${isCream ? 'border-[#2B241C]/30' : 'border-[#EBE4D6]/15'}`}>
            <span className={`text-[10px] font-mono uppercase tracking-[0.16em] font-bold block ${isCream ? 'text-[#2F6F4E]' : 'text-[#4ECDC4]'}`}>
              // SAVED HIGHLIGHTS ({highlights.length})
            </span>
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {highlights.slice(0, 4).map((hl) => (
                <div key={hl.id} className={`p-2 border-l-2 border-[#F3C64F] border text-[11px] ${cardBg}`}>
                  <p className="line-clamp-2 italic">"{hl.text}"</p>
                </div>
              ))}
            </div>
          </div>

          <div className={`pt-2 border-t space-y-2 ${isCream ? 'border-[#2B241C]/30' : 'border-[#EBE4D6]/15'}`}>
            <span className={`text-[10px] font-mono uppercase tracking-[0.16em] font-bold block ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
              // {jt.archive} ({vaultHits.length})
            </span>
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {vaultHits.map((hit) => (
                <div key={hit.chunk_id} className={`p-2 border text-[10.5px] space-y-0.5 ${cardBg}`}>
                  <div className={`font-mono text-[9.5px] font-bold truncate ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
                    {hit.doc_title} · {hit.title_path}
                  </div>
                  <p className="line-clamp-2 opacity-75">{hit.text.slice(0, 160)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};

export default JymWorkspace;
