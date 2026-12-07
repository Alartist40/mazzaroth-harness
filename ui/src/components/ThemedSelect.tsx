import React, { useState, useEffect, useRef } from 'react';

// Reusable Sovereign Theme-Matched Pill Dropdown (replaces native OS <select>)
export const ThemedSelect: React.FC<{
  value: string | number;
  options: { value: string | number; label: string }[];
  onChange: (val: string) => void;
  btnClass?: string;
  menuClass?: string;
  activeClass?: string;
  maxWidth?: string;
  align?: 'left' | 'right';
}> = ({
  value,
  options,
  onChange,
  btnClass = '',
  menuClass = 'bg-[#1a1c20] border-[#2c2f36] text-[#f1efe9]',
  activeClass = 'bg-[#d9a441] text-[#121316]',
  maxWidth = '150px',
  align = 'left',
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const current = options.find((o) => String(o.value) === String(value)) || options[0];

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        style={{ maxWidth }}
        className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer truncate ${btnClass}`}
      >
        <span className="truncate">{current?.label ?? String(value)}</span>
        <span className="text-[10px] opacity-70 shrink-0">▾</span>
      </button>
      {open && (
        <div
          className={`absolute ${align === 'right' ? 'right-0' : 'left-0'} mt-1.5 z-50 min-w-[155px] max-h-60 overflow-y-auto rounded-2xl border p-1 shadow-2xl ${menuClass}`}
        >
          {options.map((opt) => {
            const isSel = String(opt.value) === String(value);
            return (
              <button
                key={String(opt.value)}
                type="button"
                onClick={() => {
                  onChange(String(opt.value));
                  setOpen(false);
                }}
                className={`w-full text-left px-3 py-1.5 rounded-xl text-xs font-medium flex items-center justify-between gap-2 transition-colors ${
                  isSel ? `${activeClass} font-bold` : 'hover:bg-black/10 dark:hover:bg-white/10'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSel && <span className="text-[10px]">✓</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
