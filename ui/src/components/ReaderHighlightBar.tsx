import React from 'react';
import { playToggle } from '../utils/sfx';

export type HighlightColorId = 'gold' | 'teal' | 'rose';

const TOOLS: { id: HighlightColorId; label: string; swatch: string }[] = [
  { id: 'gold', label: 'GOLD', swatch: 'bg-[#F3C64F]' },
  { id: 'teal', label: 'TEAL', swatch: 'bg-[#4ECDC4]' },
  { id: 'rose', label: 'ALERT', swatch: 'bg-[#E87A90]' },
];

export const ReaderHighlightBar: React.FC<{
  activeColor: HighlightColorId;
  onSelectColor: (c: HighlightColorId) => void;
  isCream: boolean;
  label?: string;
  leftSlot?: React.ReactNode;
}> = ({ activeColor, onSelectColor, isCream, label = 'CLICK TEXT TO HIGHLIGHT:', leftSlot }) => (
  <div
    className={`border p-2.5 flex flex-wrap items-center justify-between gap-2 sticky top-0 z-20 ${
      isCream ? 'border-[#2B241C]/45 bg-[#EAD9B7]/95 text-[#221C16]' : 'border-[#EBE4D6]/25 bg-[#18161E]/95 text-[#F2ECE1]'
    }`}
  >
    {leftSlot || <span className="text-[10px] font-mono uppercase tracking-wider opacity-75">{label}</span>}
    <div className="flex flex-wrap items-center gap-1.5">
      {leftSlot && <span className="text-[10px] font-mono uppercase tracking-wider opacity-70 mr-1">{label}</span>}
      {TOOLS.map((tool) => (
        <button
          key={tool.id}
          onClick={() => {
            playToggle();
            onSelectColor(tool.id);
          }}
          className={`px-2 py-0.5 text-[10px] font-mono uppercase border flex items-center gap-1.5 transition-colors ${
            activeColor === tool.id
              ? isCream ? 'bg-[#D7C094] border-[#2B241C] font-bold' : 'bg-[#22202B] border-[#F0CC66] text-white font-bold'
              : isCream ? 'bg-[#EFE1C6] border-[#2B241C]/35 opacity-75' : 'bg-[#141218] border-[#EBE4D6]/20 opacity-75'
          }`}
        >
          <span className={`w-2 h-2 ${tool.swatch}`} />
          {tool.label}
        </button>
      ))}
    </div>
  </div>
);
