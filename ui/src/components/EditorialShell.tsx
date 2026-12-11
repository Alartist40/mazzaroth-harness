import React, { useState } from 'react';
import * as api from '../api';
import { useSuite } from '../context/SuiteContext';
import { SttMicButton, TtsReadButton, VoicePicker } from './VoiceControls';

export interface RailNavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
}

interface EditorialShellProps {
  brandTitle: string;
  brandAccent: string;
  navItems: RailNavItem[];
  activeNav: string;
  onSelectNav: (id: string) => void;
  aiContextPrefix: string;
  aiPlaceholder?: string;
  /** Optional light/editorial override (e.g. Bible themes or Launcher cream theme) */
  tone?: 'dark' | 'cream';
  children: React.ReactNode;
}

export const EditorialShell: React.FC<EditorialShellProps> = ({
  brandTitle,
  brandAccent,
  navItems,
  activeNav,
  onSelectNav,
  aiContextPrefix,
  aiPlaceholder = 'Ask local AI...',
  tone,
  children,
}) => {
  const suite = useSuite();
  const effectiveTone = tone ?? suite.theme;
  const [aiOpen, setAiOpen] = useState(true);
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [messages, setMessages] = useState<{ role: 'user' | 'ai'; text: string }[]>([
    { role: 'ai', text: `${suite.tr('aiAssistant')}: ${brandTitle}` },
  ]);

  const sendAi = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = aiInput.trim();
    if (!q || aiLoading) return;
    setAiInput('');
    setAiLoading(true);
    setMessages((prev) => [...prev, { role: 'user', text: q }, { role: 'ai', text: '...' }]);
    try {
      let acc = '';
      await api.askVaultStream(`${aiContextPrefix}: ${q}`, {
        onToken: (tok) => {
          acc += tok;
          setMessages((prev) => {
            const copy = [...prev];
            copy[copy.length - 1] = { role: 'ai', text: acc };
            return copy;
          });
        },
      });
      if (!acc) {
        setMessages((prev) => {
          const copy = [...prev];
          copy[copy.length - 1] = { role: 'ai', text: 'No grounded citations found in local SQLite vault.' };
          return copy;
        });
      }
    } catch {
      setMessages((prev) => {
        const copy = [...prev];
        copy[copy.length - 1] = { role: 'ai', text: 'Local AI offline — FTS5 search remains available.' };
        return copy;
      });
    } finally {
      setAiLoading(false);
    }
  };

  const isCream = effectiveTone === 'cream';
  const railCls = isCream
    ? 'bg-[#EAD9B7]/75 border-[#2B241C]/40 text-[#221C16]'
    : 'bg-[#17141E]/88 border-[#EBE4D6]/20 text-[#F2ECE1]';
  const aiPaneCls = isCream
    ? 'bg-[#EAD9B7]/65 border-[#2B241C]/40 text-[#221C16]'
    : 'bg-[#17141E]/88 border-[#EBE4D6]/20 text-[#F2ECE1]';

  return (
    <div className="flex-1 flex min-h-0 overflow-hidden">
      {/* Left Compact Architectural Navigation Rail */}
      <nav className={`w-16 sm:w-[74px] border-r flex flex-col items-center justify-between py-3 px-1.5 shrink-0 ${railCls}`}>
        <div className="flex flex-col items-center gap-2 w-full">
          <div
            style={{ backgroundColor: isCream ? 'rgba(230, 159, 82, 0.45)' : 'rgba(242, 178, 108, 0.22)' }}
            className={`w-9 h-9 border flex items-center justify-center font-mono text-xs font-extrabold mb-1 ${
              isCream ? 'border-[#9E5B14] text-[#221C16]' : 'border-[#F2B26C] text-[#F2B26C]'
            }`}
            title={brandTitle}
          >
            {brandTitle.slice(0, 3).toUpperCase()}
          </div>

          {navItems.map((item) => {
            const active = item.id === activeNav;
            return (
              <button
                key={item.id}
                onClick={() => onSelectNav(item.id)}
                className={`w-full py-2 px-1 border flex flex-col items-center gap-1 transition-all ${
                  active
                    ? isCream
                      ? 'border-[#9E5B14] bg-[#E69F52]/30 text-[#221C16] font-semibold'
                      : 'border-[#F2B26C] bg-[#F2B26C]/15 text-[#F2B26C] font-semibold'
                    : isCream
                    ? 'border-[#2B241C]/20 text-[#221C16]/75 hover:bg-black/5'
                    : 'border-[#EBE4D6]/15 text-[#EBE4D6]/65 hover:text-white hover:bg-white/5'
                }`}
              >
                {item.icon}
                <span className="text-[9px] font-semibold tracking-tight leading-none truncate max-w-full">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Toggle Right AI Study Assistant */}
        <button
          onClick={() => setAiOpen((o) => !o)}
          title="Toggle AI Study Assistant"
          className={`w-full py-2 px-1 rounded-xl flex flex-col items-center gap-1 transition-all ${
            aiOpen
              ? isCream
                ? 'bg-[#1e1b18] text-[#facc15] font-bold'
                : 'bg-[#facc15] text-[#0b0812] font-bold'
              : isCream
              ? 'border border-[#1e1b18]/25 text-[#1e1b18]'
              : 'border border-[#2c2244] text-[#988eb0] hover:text-white'
          }`}
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 3l2.2 5.3L19.5 10l-5.3 1.7L12 17l-2.2-5.3L4.5 10l5.3-1.7z" />
          </svg>
          <span className="text-[9px] font-bold leading-none">{suite.tr('askAi')}</span>
        </button>
      </nav>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">{children}</div>

      {/* Right Compact AI Study Chat Drawer (Image 5 style) */}
      {aiOpen && (
        <aside className={`hidden md:flex w-72 lg:w-80 border-l flex-col min-h-0 overflow-hidden shrink-0 ${aiPaneCls}`}>
          <div className={`px-3.5 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 shrink-0 ${isCream ? 'border-[#1e1b18]/15' : 'border-[#241b38]'}`}>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: brandAccent }} />
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider">{suite.tr('aiAssistant')}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <VoicePicker />
              <button
                onClick={() => setAiOpen(false)}
                className="text-xs opacity-60 hover:opacity-100 px-1.5"
                title="Close AI Assistant"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2.5 min-h-0">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`p-2.5 rounded-2xl text-xs leading-relaxed ${
                  m.role === 'user'
                    ? isCream
                      ? 'bg-[#7c6cc4] text-white ml-6'
                      : 'bg-[#2a2042] text-white ml-6'
                    : isCream
                    ? 'bg-white border border-[#1e1b18]/15 text-[#1e1b18] mr-4 shadow-2xs'
                    : 'bg-[#140f21] border border-[#241b38] text-[#e5def7] mr-4'
                }`}
              >
                <div>{m.text}</div>
                {m.role === 'ai' && m.text && (
                  <div className="mt-1.5 flex justify-end">
                    <TtsReadButton text={m.text} label="LISTEN" lang={suite.lang} />
                  </div>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={sendAi}
            className={`p-2.5 border-t flex items-center gap-1.5 shrink-0 ${isCream ? 'border-[#1e1b18]/15' : 'border-[#241b38]'}`}
          >
            <SttMicButton onTranscript={(t) => setAiInput((cur) => (cur ? `${cur} ${t}` : t))} lang={suite.lang} />
            <input
              type="text"
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              placeholder={aiPlaceholder}
              className={`flex-1 h-8 px-3 rounded-full text-xs focus:outline-none ${
                isCream
                  ? 'bg-white border border-[#1e1b18]/20 text-[#1e1b18]'
                  : 'bg-[#130e20] border border-[#2c2244] text-white'
              }`}
            />
            <button
              type="submit"
              disabled={aiLoading}
              style={{ backgroundColor: brandAccent }}
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#0b0812] font-bold text-xs shrink-0"
              title="Send"
            >
              ➤
            </button>
          </form>
        </aside>
      )}
    </div>
  );
};
