import React, { useEffect, useState } from 'react';
import { ArchitecturalCrosshairs } from './ArchitecturalFrame';
import { playClick, playSuccess } from '../utils/sfx';
import type { UserTier } from '../types';

interface Props {
  open: boolean;
  isCream: boolean;
  onClose: () => void;
  onApplyPreset: (preset: { tier: UserTier; perf: 'ultra' | 'balanced' | 'eco'; theme: 'cream' | 'royal' }) => void;
}

export const FirstRunWizard: React.FC<Props> = ({ open, isCream, onClose, onApplyPreset }) => {
  const [step, setStep] = useState<1 | 2 | 3>(2);
  const [status, setStatus] = useState<any>(null);
  const [llm, setLlm] = useState<any>(null);
  const [chosen, setChosen] = useState<'kid' | 'family' | 'homestead'>('family');

  useEffect(() => {
    if (!open) return;
    fetch('/api/status').then((r) => (r.ok ? r.json() : null)).then((d) => d && setStatus(d)).catch(() => {});
    fetch('/api/llm/status').then((r) => (r.ok ? r.json() : null)).then((d) => d && setLlm(d)).catch(() => {});
  }, [open]);

  if (!open) return null;

  const cardCls = 'relative border border-[var(--mz-border)] bg-[var(--mz-surface)] text-[var(--mz-ink)]';
  const btnCls = isCream ? 'border-[#2B241C]/35 hover:bg-[#2B241C]/10' : 'border-[var(--mz-border)] hover:bg-white/10';

  const applyAndFinish = () => {
    playSuccess();
    if (chosen === 'kid') {
      onApplyPreset({ tier: 'kid', perf: 'balanced', theme: 'cream' });
    } else if (chosen === 'homestead') {
      onApplyPreset({ tier: 'pro', perf: 'eco', theme: 'royal' });
    } else {
      onApplyPreset({ tier: 'casual', perf: 'balanced', theme: 'royal' });
    }
    try { localStorage.setItem('mazzaroth_setup_done_v1', '1'); } catch {}
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[95] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className={`w-full max-w-xl p-6 space-y-4 shadow-2xl ${cardCls}`}>
        <ArchitecturalCrosshairs isDark={!isCream} arm={5} />
        <div className="flex items-center justify-between border-b border-current/15 pb-3">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-[#F0CC66]">
              MAZZAROTH · FIRST-RUN SETUP WIZARD (STEP {step}/3)
            </div>
            <h2 className="text-xl font-extrabold mt-0.5">
              {step === 1 ? '1. Offline System & Pack Check' : step === 2 ? '2. Choose Your Station Preset' : '3. Ready to Launch'}
            </h2>
          </div>
          <button onClick={() => { try { localStorage.setItem('mazzaroth_setup_done_v1', '1'); } catch {}; onClose(); }} className={`px-2.5 py-1 border font-mono text-xs ${btnCls}`}>
            ✕
          </button>
        </div>

        {step === 1 && (
          <div className="space-y-2.5 font-mono text-xs">
            <div className="p-3 border border-current/20 flex justify-between">
              <span>SQLite Knowledge Vault</span>
              <strong className="text-emerald-400">
                {status ? `✓ ${status.total_documents} Docs · ${status.total_chunks} Chunks` : 'Checking…'}
              </strong>
            </div>
            <div className="p-3 border border-current/20 flex justify-between">
              <span>Offline Vector Maps (PMTiles)</span>
              <strong className={status?.total_maps > 0 ? 'text-emerald-400' : 'text-amber-400'}>
                {status ? `${status.total_maps} Region(s) Installed` : 'Checking…'}
              </strong>
            </div>
            <div className="p-3 border border-current/20 flex justify-between">
              <span>Local AI (`llama-server` / `.gguf` / Ollama)</span>
              <strong className={status?.llm_online || llm?.llama_cpp_online ? 'text-emerald-400' : 'text-amber-400'}>
                {status?.llm_online || llm?.llama_cpp_online
                  ? '✓ ONLINE'
                  : llm?.models?.length
                    ? `${llm.models.length} GGUF Ready`
                    : 'Optional (Drop .gguf in data/models/)'}
              </strong>
            </div>
            <p className="text-[11px] opacity-75 leading-relaxed pt-1">
              Mazzaroth works 100% offline even without an AI model — Bible, EGW, JYM, Maps, Astronomy, Solar, Music, and Inventory tools run natively on CPU.
            </p>
          </div>
        )}

        {step === 2 && (
          <div className="grid grid-cols-1 gap-2.5">
            {([
              { id: 'kid', title: 'Kid Explorer Preset', desc: 'Kid Access Tier (No AI / Nova), Cream Parchment theme, Balanced 30 FPS — safe & focused for children.' },
              { id: 'family', title: 'Family Study Preset', desc: 'Casual Access Tier (Vesper, Athenaeum, Orion, Astrolabe, Cadence, Ledger, Helios), Night theme, 30 FPS.' },
              { id: 'homestead', title: 'Homestead & Pro Off-Grid Preset', desc: 'Full 18-App Pro Tier (Spectra, Pyxis, Nebula, LoRa), Eco 15 FPS battery-saver governor for SBCs/laptops.' },
            ] as const).map((p) => (
              <button
                key={p.id}
                onClick={() => { playClick(); setChosen(p.id); }}
                className={`p-3.5 border text-left transition-colors ${
                  chosen === p.id ? 'border-[#F0CC66] bg-[#F0CC66]/15' : btnCls
                }`}
              >
                <div className="font-mono text-xs font-bold uppercase text-[#F0CC66]">{p.title}</div>
                <div className="text-xs opacity-85 mt-0.5">{p.desc}</div>
              </button>
            ))}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3 text-xs leading-relaxed">
            <div className="p-4 border border-[#4ECDC4]/50 bg-[#4ECDC4]/10 font-mono space-y-1">
              <div className="font-bold text-[#4ECDC4]">SELECTED PRESET: {chosen.toUpperCase()}</div>
              <div>• Multi-profile SQLite sync ready (`PARENT / KID 1 / KID 2`)</div>
              <div>• Press `⌘K` anytime to jump to any verse, star, or app</div>
              <div>• Click `? GUIDE` in the top bar anytime for the interactive tour</div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-current/15 font-mono text-xs">
          <button
            disabled={step === 1}
            onClick={() => { playClick(); setStep((s) => (s === 3 ? 2 : 1)); }}
            className={`px-3 py-1.5 border disabled:opacity-35 ${btnCls}`}
          >
            ← BACK
          </button>
          {step === 1 ? (
            <button
              onClick={() => { playClick(); setStep(2); }}
              className="px-4 py-1.5 border border-[#F0CC66] bg-[#F0CC66] text-[#141218] font-bold"
            >
              NEXT →
            </button>
          ) : (
            <div className="flex items-center gap-2">
              {step === 2 && (
                <button
                  onClick={() => { playClick(); setStep(3); }}
                  className={`px-3 py-1.5 border ${btnCls}`}
                >
                  SUMMARY →
                </button>
              )}
              <button
                onClick={applyAndFinish}
                className="px-4 py-1.5 border border-[#4ECDC4] bg-[#4ECDC4] text-[#141218] font-bold"
              >
                ✓ APPLY &amp; LAUNCH
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
