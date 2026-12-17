import React, { Suspense, useEffect, useState } from 'react';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from './ArchitecturalFrame';
import { playClick } from '../utils/sfx';
import type { UserTier } from '../types';

const TIER_RANK: Record<UserTier, number> = { kid: 0, casual: 1, pro: 2 };

export interface PillarTab {
  id: string;
  label: string;
  trial?: boolean;
  minTier?: UserTier;
  render: () => React.ReactNode;
}

export const PillarShell: React.FC<{
  pillarName: string;
  tabs: PillarTab[];
  requestedTab?: string;
}> = ({ pillarName, tabs, requestedTab }) => {
  const { theme, userTier } = useSuite();
  const isCream = theme === 'cream';
  const visibleTabs = tabs.filter((t) => TIER_RANK[t.minTier || 'kid'] <= TIER_RANK[userTier]);
  const [activeId, setActiveId] = useState<string>(() => requestedTab || visibleTabs[0]?.id || '');

  useEffect(() => {
    if (requestedTab && visibleTabs.some((t) => t.id === requestedTab)) {
      setActiveId(requestedTab);
    }
  }, [requestedTab]);

  useEffect(() => {
    if (!visibleTabs.some((t) => t.id === activeId) && visibleTabs[0]) {
      setActiveId(visibleTabs[0].id);
    }
  }, [userTier, activeId]);

  const current = visibleTabs.find((t) => t.id === activeId) || visibleTabs[0];

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <div
        className={`px-4 py-1.5 border-b flex flex-wrap items-center justify-between gap-2 shrink-0 ${
          isCream
            ? 'bg-[#EAD9B7]/95 border-[#2B241C]/45 text-[#221C16]'
            : 'bg-[#18151F]/95 border-[#EBE4D6]/20 text-[#F2ECE1]'
        }`}
      >
        <div
          className={`relative inline-flex flex-wrap border ${
            isCream ? 'border-[#2B241C]/50 bg-[#EFE0BF]/80' : 'border-[#EBE4D6]/25 bg-[#1C1922]'
          }`}
        >
          <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
          {visibleTabs.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                playClick();
                setActiveId(t.id);
              }}
              className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase transition-colors inline-flex items-center gap-1.5 ${
                current?.id === t.id
                  ? isCream
                    ? 'bg-[#2B241C] text-[#EFE1C6]'
                    : 'bg-[#F0CC66] text-[#141218]'
                  : 'opacity-70 hover:opacity-100'
              }`}
            >
              <span>{t.label}</span>
              {t.trial && (
                <span className={`px-1 py-[1px] text-[8px] border font-mono uppercase ${current?.id === t.id ? 'border-current/40 opacity-85' : 'border-amber-400/50 text-amber-300'}`}>
                  TRIAL
                </span>
              )}
            </button>
          ))}
        </div>
        <span className="font-mono text-[0.58rem] opacity-70 uppercase tracking-widest">
          {pillarName} · TIER: {userTier.toUpperCase()}
        </span>
      </div>

      <Suspense
        fallback={
          <div className="flex-1 flex items-center justify-center bg-[#07050c] font-mono text-xs text-[#988eb0]">
            Loading {current?.label || pillarName}...
          </div>
        }
      >
        {current?.render()}
      </Suspense>
    </div>
  );
};
