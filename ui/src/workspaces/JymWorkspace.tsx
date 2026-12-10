import React, { useState, useEffect, useMemo } from 'react';
import * as api from '../api';
import { awardHabitsXp } from '../utils/habitsReward';
import { EditorialShell } from '../components/EditorialShell';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { playSuccess, playToggle } from '../utils/sfx';

interface JymClass {
  id: string;
  division: 'adventurer' | 'pathfinder';
  name: string;
  age: string;
  color: string;
  focus: string;
  requirements: string[];
}

const JYM_CLASSES: JymClass[] = [
  {
    id: 'friend',
    division: 'pathfinder',
    name: 'Friend',
    age: 'Age 10',
    color: '#38bdf8',
    focus: 'Foundational Bible study, camping basics, knots, and community service.',
    requirements: ['Memorize the Pathfinder Pledge & Law', 'Read the Gospel of Mark', 'Tie 10 basic knots & build a campfire safely', 'Complete 2 Nature/Outreach honors'],
  },
  {
    id: 'companion',
    division: 'pathfinder',
    name: 'Companion',
    age: 'Age 11',
    color: '#ef4444',
    focus: 'Outdoor survival, first aid, biblical leadership, and teamwork.',
    requirements: ['Read the books of Exodus & Acts', 'Identify 8 constellations & navigate by stars', 'Complete Standard First Aid requirements', 'Plan & lead a Sabbath afternoon outreach'],
  },
  {
    id: 'explorer',
    division: 'pathfinder',
    name: 'Explorer',
    age: 'Age 12',
    color: '#22c55e',
    focus: 'Wilderness expedition, heritage, meteorology, and spiritual gifts.',
    requirements: ['Study the Sermon on the Mount (Matt 5–7)', 'Plan a 15 km hike with map & compass', 'Complete Christian Storytelling or Stars Honor', 'Serve 4 hours in community aid'],
  },
  {
    id: 'ranger',
    division: 'pathfinder',
    name: 'Ranger',
    age: 'Age 13',
    color: '#a855f7',
    focus: 'Backcountry navigation, water purification, and prophetic foundations.',
    requirements: ['Study Daniel & Revelation key chapters', 'Demonstrate emergency shelter & water filtration', 'Complete Pioneering or Orienteering Honor', 'Mentor a younger Friend or Companion'],
  },
  {
    id: 'voyager',
    division: 'pathfinder',
    name: 'Voyager',
    age: 'Age 14',
    color: '#f97316',
    focus: 'Discipleship, health principles, advanced outdoor craft, and mission.',
    requirements: ['Read Romans & Hebrews key themes', 'Lead a multi-day campout devotional series', 'Complete Health & Nutrition Honor', 'Coordinate a youth service project'],
  },
  {
    id: 'guide',
    division: 'pathfinder',
    name: 'Guide',
    age: 'Age 15',
    color: '#facc15',
    focus: 'Master Guide preparation, leadership, and lifelong ministry.',
    requirements: ['Complete personal Bible reading plan', 'Lead a Pathfinder unit through camporee skills', 'Teach 2 honors to junior members', 'Present a personal mission statement'],
  },
  {
    id: 'busy-bee',
    division: 'adventurer',
    name: 'Busy Bee',
    age: 'Age 6',
    color: '#fbbf24',
    focus: 'Creation wonder, obedience, family care, and basic safety.',
    requirements: ['Recite the Adventurer Pledge & Law', 'Tell the story of Creation in 7 days', 'Complete Friend of Jesus & Safety Specialist'],
  },
  {
    id: 'helping-hand',
    division: 'adventurer',
    name: 'Helping Hand',
    age: 'Age 9',
    color: '#ec4899',
    focus: 'Preparation for Pathfinder Friend, stewardship, and outdoor discovery.',
    requirements: ['Learn the 66 books of the Bible in order', 'Complete Caring Friend & Environmentalist awards', 'Prepare a simple outdoor meal with family'],
  },
];

const JymWorkspace: React.FC = () => {
  const { theme, tr } = useSuite();
  const isCream = theme === 'cream';
  const [division, setDivision] = useState<'all' | 'pathfinder' | 'adventurer'>('all');
  const [selectedId, setSelectedId] = useState<string>('friend');
  const [searchQuery, setSearchQuery] = useState('pathfinder');
  const [vaultDocs, setVaultDocs] = useState<api.SearchHit[]>([]);
  const [checkedReqs, setCheckedReqs] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem('mazzaroth_jym_reqs') || '{}');
    } catch {
      return {};
    }
  });

  const filteredClasses = useMemo(
    () => JYM_CLASSES.filter((c) => division === 'all' || c.division === division),
    [division],
  );

  const activeClass = useMemo(
    () => JYM_CLASSES.find((c) => c.id === selectedId) || JYM_CLASSES[0],
    [selectedId],
  );

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setVaultDocs([]);
      return;
    }
    const t = setTimeout(() => {
      api.searchVault(q, 14).then(setVaultDocs).catch(() => setVaultDocs([]));
    }, 220);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const toggleReq = (idx: number, label: string) => {
    const key = `${activeClass.id}-${idx}`;
    const nextVal = !checkedReqs[key];
    const next = { ...checkedReqs, [key]: nextVal };
    setCheckedReqs(next);
    try {
      localStorage.setItem('mazzaroth_jym_reqs', JSON.stringify(next));
    } catch {}
    if (nextVal) {
      playSuccess();
      awardHabitsXp(25, 10, `JYM ${activeClass.name}: ${label.slice(0, 32)}`);
    } else {
      playToggle();
    }
  };

  return (
    <EditorialShell
      brandTitle="JYM"
      brandAccent="#38bdf8"
      activeNav={division}
      onSelectNav={(id) => setDivision(id as typeof division)}
      aiContextPrefix={`JYM (${activeClass.name})`}
      aiPlaceholder="Ask about Pathfinder honors, knots, camping..."
      navItems={[
        {
          id: 'all',
          label: tr('all'),
          icon: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>,
        },
        {
          id: 'pathfinder',
          label: tr('pathfinder'),
          icon: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12 3 21 20 3 20"/><line x1="12" y1="10" x2="12" y2="17"/></svg>,
        },
        {
          id: 'adventurer',
          label: tr('adventurer'),
          icon: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>,
        },
      ]}
    >
      <div className={`flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden ${isCream ? 'bg-[#EFE1C6] text-[#221C16]' : 'bg-[#141218] text-[#F2ECE1]'}`}>
        {/* Left: Classes */}
        <aside className={`lg:col-span-3 border-b lg:border-b-0 lg:border-r p-3.5 flex flex-col gap-3 min-h-0 overflow-hidden ${isCream ? 'border-[#2B241C]/40 bg-[#EAD9B7]/70' : 'border-[#EBE4D6]/20 bg-[#18161E]/85'}`}>
          <div className="flex items-center justify-between">
            <span className={`font-mono text-xs font-bold uppercase ${isCream ? 'text-[#221C16]' : 'text-[#80C6F2]'}`}>{tr('jymClasses')}</span>
            <span className="font-mono text-[10px] opacity-65">{filteredClasses.length}</span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 min-h-0">
            {filteredClasses.map((c) => {
              const doneCount = c.requirements.filter((_, i) => checkedReqs[`${c.id}-${i}`]).length;
              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedId(c.id)}
                  className={`w-full text-left p-2.5 border transition-colors flex items-center justify-between gap-2 ${
                    c.id === activeClass.id
                      ? isCream
                        ? 'border-[#2B241C]/65 bg-[#E4D1AD]'
                        : 'border-[#80C6F2]/70 bg-[#22202B]'
                      : isCream
                        ? 'border-[#2B241C]/30 bg-[#EFE1C6] hover:bg-[#E4D1AD]/60'
                        : 'border-[#EBE4D6]/15 bg-[#141218] hover:border-[#EBE4D6]/40'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold flex items-center gap-2">
                      <span>{c.name}</span>
                      <span className="font-mono text-[10px] opacity-65">{c.age}</span>
                    </div>
                    <div className="font-mono text-[10px] opacity-65 mt-0.5 uppercase">
                      {c.division} · {doneCount}/{c.requirements.length} DONE
                    </div>
                  </div>
                  <span className="w-2.5 h-2.5 shrink-0" style={{ backgroundColor: c.color }} />
                </button>
              );
            })}
          </div>
        </aside>

        {/* Center: Class Curriculum & Interactive Checklist */}
        <main className="lg:col-span-5 p-5 flex flex-col gap-4 min-h-0 overflow-y-auto">
          <div
            className={`relative border p-5 shrink-0 ${
              isCream ? 'border-[#2B241C]/50 bg-[#F3E5C8]/90' : 'border-[#EBE4D6]/25 bg-[#18161E]/90'
            }`}
            style={{ borderTopWidth: '3px', borderTopColor: activeClass.color }}
          >
            <ArchitecturalCrosshairs isDark={!isCream} arm={5} />
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest">
              <span className="font-bold" style={{ color: isCream ? '#221C16' : activeClass.color }}>{activeClass.division} CLASS</span>
              <span className="opacity-65">{activeClass.age}</span>
            </div>
            <h2 className="text-2xl font-extrabold mt-1.5">{activeClass.name} Curriculum</h2>
            <p className="text-xs opacity-80 mt-2 leading-relaxed">{activeClass.focus}</p>
          </div>

          <div className="space-y-2">
            <div className={`font-mono text-[10px] uppercase tracking-wider font-bold ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
              {tr('jymChecklist')}
            </div>
            {activeClass.requirements.map((req, idx) => {
              const done = Boolean(checkedReqs[`${activeClass.id}-${idx}`]);
              return (
                <button
                  key={idx}
                  onClick={() => toggleReq(idx, req)}
                  className={`w-full text-left p-3.5 border flex items-center justify-between gap-3 transition-colors ${
                    done
                      ? isCream
                        ? 'border-[#2F6F4E]/60 bg-[#2F6F4E]/15'
                        : 'border-[#6FE0A4]/60 bg-[#6FE0A4]/10'
                      : isCream
                        ? 'border-[#2B241C]/35 bg-[#F3E5C8]/75 hover:bg-[#E4D1AD]'
                        : 'border-[#EBE4D6]/20 bg-[#18161E] hover:border-[#F0CC66]/50'
                  }`}
                >
                  <span className={`text-xs font-medium ${done ? 'line-through opacity-60' : ''}`}>{req}</span>
                  <span
                    className={`w-5 h-5 border flex items-center justify-center text-xs font-bold shrink-0 ${
                      done
                        ? isCream
                          ? 'border-[#2F6F4E] bg-[#2F6F4E] text-[#EFE1C6]'
                          : 'border-[#6FE0A4] bg-[#6FE0A4] text-[#141218]'
                        : isCream
                          ? 'border-[#2B241C]/40 text-transparent'
                          : 'border-[#EBE4D6]/30 text-transparent'
                    }`}
                  >
                    ✓
                  </span>
                </button>
              );
            })}
          </div>
        </main>

        {/* Right: Live Pathfinder & Honors Vault */}
        <aside className={`lg:col-span-4 border-t lg:border-t-0 lg:border-l p-3.5 flex flex-col gap-3 min-h-0 overflow-hidden ${isCream ? 'border-[#2B241C]/40 bg-[#EAD9B7]/70' : 'border-[#EBE4D6]/20 bg-[#18161E]/85'}`}>
          <div className="flex items-center justify-between shrink-0">
            <span className={`font-mono text-xs font-bold uppercase ${isCream ? 'text-[#2F6F4E]' : 'text-[#6FE0A4]'}`}>{tr('jymArchive')}</span>
            <span className="font-mono text-[10px] opacity-65">{vaultDocs.length} HITS</span>
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Pathfinder honors, knots, camping, stars..."
            className={`h-8 px-3 border text-xs focus:outline-none shrink-0 ${
              isCream
                ? 'bg-[#F3E5C8] border-[#2B241C]/45 focus:border-[#2B241C] text-[#221C16] placeholder-[#221C16]/45'
                : 'bg-[#141218] border-[#EBE4D6]/25 focus:border-[#6FE0A4] text-[#F2ECE1] placeholder-[#F2ECE1]/40'
            }`}
          />
          <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-0">
            {vaultDocs.map((hit) => (
              <div key={hit.chunk_id} className={`p-3 border space-y-1 ${isCream ? 'border-[#2B241C]/35 bg-[#F3E5C8]' : 'border-[#EBE4D6]/20 bg-[#141218]'}`}>
                <div className={`font-mono text-[10px] font-bold truncate ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>{hit.doc_title} · {hit.title_path}</div>
                <p className="text-[11px] opacity-80 line-clamp-3 leading-relaxed">{hit.text.slice(0, 220)}</p>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </EditorialShell>
  );
};

export default JymWorkspace;
