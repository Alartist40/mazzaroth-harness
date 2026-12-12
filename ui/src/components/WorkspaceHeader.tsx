import React from 'react';
import { playClick } from '../utils/sfx';

export interface WorkspaceTabItem<T extends string> {
  id: T;
  label: string;
}

export function WorkspaceHeader<T extends string>({
  tabs,
  activeTab,
  onSelect,
  isCream,
  right,
}: {
  tabs: readonly WorkspaceTabItem<T>[];
  activeTab: T;
  onSelect: (id: any) => void;
  isCream: boolean;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
      <div className="flex flex-wrap items-center gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              playClick();
              onSelect(t.id);
            }}
            className={`px-2.5 py-1.5 border font-mono text-[10.5px] font-bold uppercase transition-colors ${
              activeTab === t.id
                ? isCream
                  ? 'bg-[#2B241C] text-[#EFE1C6] border-[#2B241C]'
                  : 'bg-[var(--mz-accent)] text-[#141218] border-[var(--mz-accent)]'
                : isCream
                ? 'border-[#2B241C]/35 hover:bg-[#2B241C]/10'
                : 'border-[var(--mz-border)] hover:bg-white/10'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {right}
    </div>
  );
}
