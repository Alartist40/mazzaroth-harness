import React, { useState } from 'react';
import { useSuite } from '../context/SuiteContext';

export interface MobileTabItem {
  id: 'left' | 'center' | 'right';
  label: string;
}

interface WorkspaceShellProps {
  /** Optional header strip above the 3-zone grid */
  header?: React.ReactNode;
  /** Left zone: Library / Inputs */
  sidebarLeft?: React.ReactNode;
  /** Center zone: Interactive Canvas / Reader */
  children: React.ReactNode;
  /** Right zone: Inspector / AI / Notes */
  sidebarRight?: React.ReactNode;
  /** Responsive mobile tab labels */
  mobileTabs?: MobileTabItem[];
  leftColClass?: string;
  centerColClass?: string;
  rightColClass?: string;
  className?: string;
}

/**
 * Shared 3-Zone Spatial Grammar Shell:
 * Left = Library / Inputs · Center = Canvas / Reader · Right = Inspector / AI / Notes
 * Guarantees zero-scroll viewport lock and consistent mobile tab switching across modules.
 */
export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  header,
  sidebarLeft,
  children,
  sidebarRight,
  mobileTabs,
  leftColClass = 'lg:col-span-3',
  centerColClass,
  rightColClass = 'lg:col-span-3',
  className = '',
}) => {
  const { theme, powerMode } = useSuite();
  const isCream = theme === 'cream';
  const [activeMobile, setActiveMobile] = useState<'left' | 'center' | 'right'>('center');

  const computedCenter =
    centerColClass ||
    (sidebarLeft && sidebarRight
      ? 'lg:col-span-6'
      : sidebarLeft || sidebarRight
      ? 'lg:col-span-9'
      : 'lg:col-span-12');

  const tabs: MobileTabItem[] =
    mobileTabs ||
    [
      ...(sidebarLeft ? [{ id: 'left' as const, label: 'Library' }] : []),
      { id: 'center' as const, label: 'Workspace' },
      ...(sidebarRight ? [{ id: 'right' as const, label: 'Inspector' }] : []),
    ];

  return (
    <div
      className={`h-full flex-1 flex flex-col min-h-0 overflow-hidden ${
        powerMode === 'field' ? 'field-power-mode' : ''
      } ${isCream ? 'bg-[#fbf5e9] text-[#1e1b18]' : 'bg-[#07050c] text-[#f6f3ff]'} ${className}`}
    >
      {header && <div className="shrink-0">{header}</div>}

      {tabs.length > 1 && (
        <div
          className={`lg:hidden flex items-center gap-1 px-3 py-1.5 border-b shrink-0 ${
            isCream ? 'border-[#1e1b18]/15 bg-[#f4ebd9]' : 'border-[#241b38] bg-[#0b0812]'
          }`}
        >
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveMobile(t.id)}
              className={`flex-1 py-1 rounded-lg text-[11px] font-mono font-bold transition-colors ${
                activeMobile === t.id
                  ? isCream
                    ? 'bg-[#f97316] text-white'
                    : 'bg-[#facc15] text-[#07050c]'
                  : 'opacity-70'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
        {sidebarLeft && (
          <aside
            className={`${leftColClass} min-h-0 overflow-hidden flex-col border-b lg:border-b-0 lg:border-r ${
              isCream ? 'border-[#1e1b18]/15 bg-[#f8f0df]' : 'border-[#241b38] bg-[#0b0812]'
            } ${activeMobile === 'left' ? 'flex' : 'hidden lg:flex'}`}
          >
            {sidebarLeft}
          </aside>
        )}

        <main
          className={`${computedCenter} min-h-0 overflow-hidden flex-col relative ${
            activeMobile === 'center' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {children}
        </main>

        {sidebarRight && (
          <aside
            className={`${rightColClass} min-h-0 overflow-hidden flex-col border-t lg:border-t-0 lg:border-l ${
              isCream ? 'border-[#1e1b18]/15 bg-[#f8f0df]' : 'border-[#241b38] bg-[#0b0812]'
            } ${activeMobile === 'right' ? 'flex' : 'hidden lg:flex'}`}
          >
            {sidebarRight}
          </aside>
        )}
      </div>
    </div>
  );
};
