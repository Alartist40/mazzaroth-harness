import React, { useEffect, useRef, useState } from 'react';
import {
  POCKET_VOICES,
  cloneVoiceSample,
  fetchTtsVoices,
  getSelectedVoice,
  setSelectedVoice,
  speakOffline,
  stopSpeech,
} from '../api';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { WorkspaceHeader } from '../components/WorkspaceHeader';
import { SttMicButton, encodeWav16k } from '../components/VoiceControls';
import { playClick, playSuccess, playToggle } from '../utils/sfx';

const LyraWorkspace: React.FC = () => {
  const { theme, lang } = useSuite();
  const isCream = theme === 'cream';
  const [voices, setVoices] = useState<{ id: string; label: string; engine?: string }[]>(() => [...POCKET_VOICES]);
  const [activeVoice, setActiveVoice] = useState<string>(() => getSelectedVoice());
  const [cloneName, setCloneName] = useState('');
  const [recording, setRecording] = useState(false);
  const [sampleB64, setSampleB64] = useState('');
  const [sampleText, setSampleText] = useState('The heavens declare the glory of God, and the firmament sheweth his handywork.');
  const [dictationMemo, setDictationMemo] = useState('');
  const [status, setStatus] = useState('Offline Pocket-TTS + Handy STT Studio Ready');
  const recStopRef = useRef<(() => void) | null>(null);

  const refreshVoices = () => {
    fetchTtsVoices().then((list) => { if (list.length) setVoices(list); });
  };

  useEffect(() => {
    refreshVoices();
  }, []);

  const toggleRecordSample = async () => {
    if (recording) {
      recStopRef.current?.();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(stream);
      const proc = ctx.createScriptProcessor(4096, 1, 1);
      const chunks: Float32Array[] = [];
      proc.onaudioprocess = (e) => chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));
      src.connect(proc);
      proc.connect(ctx.destination);
      setRecording(true);
      setStatus('Recording 5–15s clean voice sample...');
      recStopRef.current = () => {
        proc.disconnect();
        src.disconnect();
        stream.getTracks().forEach((t) => t.stop());
        const total = chunks.reduce((a, c) => a + c.length, 0);
        const merged = new Float32Array(total);
        let off = 0;
        chunks.forEach((c) => { merged.set(c, off); off += c.length; });
        setSampleB64(encodeWav16k(merged, ctx.sampleRate));
        ctx.close().catch(() => {});
        setStatus('Sample captured — enter a voice name and click SAVE & CLONE.');
      };
    } catch {
      setStatus('Microphone unavailable — upload a .WAV sample instead.');
    }
  };

  const trLyra = {
    en: { tab: '01 · VOICE BANK, CLONING & STT STUDIO', bank: 'VOICE BANK', clone: 'OFFLINE VOICE CLONING (ZERO-CLOUD)', stt: 'OFFLINE STT DICTATION PAD', saveNote: '+ SAVE TO VAULT NOTES' },
    ja: { tab: '01 · 音声バンク・声クローン・音声入力', bank: '音声バンク', clone: 'オフライン音声クローン（クラウド不要）', stt: 'オフライン音声入力メモ', saveNote: '+ ノートに保存' },
    es: { tab: '01 · BANCO DE VOCES, CLONACIÓN Y DICTADO', bank: 'BANCO DE VOCES', clone: 'CLONACIÓN DE VOZ OFFLINE', stt: 'DICTADO POR VOZ STT', saveNote: '+ GUARDAR NOTA' },
    fr: { tab: '01 · BANQUE VOCALE, CLONAGE & DICTÉE', bank: 'BANQUE VOCALE', clone: 'CLONAGE VOCAL HORS-LIGNE', stt: 'BLOC DE DICTÉE VOCALE', saveNote: '+ ENREGISTRER NOTE' },
    pt: { tab: '01 · BANCO DE VOZES, CLONAGEM E DITADO', bank: 'BANCO DE VOZES', clone: 'CLONAGEM DE VOZ OFFLINE', stt: 'BLOCO DE DITADO STT', saveNote: '+ SALVAR NOTA' },
  }[lang] || { tab: '01 · VOICE BANK, CLONING & STT STUDIO', bank: 'VOICE BANK', clone: 'OFFLINE VOICE CLONING (ZERO-CLOUD)', stt: 'OFFLINE STT DICTATION PAD', saveNote: '+ SAVE TO VAULT NOTES' };

  const panelCls = 'relative border border-[var(--mz-border)] bg-[var(--mz-surface)] text-[var(--mz-ink)]';
  const inputCls = 'bg-transparent border-[var(--mz-border)] text-[var(--mz-ink)] placeholder:opacity-45';
  const accentBtn = isCream ? 'border-[#2B241C] bg-[#D7C094] text-[#221C16]' : 'border-[#F0CC66] bg-[#F0CC66] text-[#141218]';

  return (
    <div className="h-full flex flex-col p-4 sm:p-6 gap-4 overflow-hidden">
      <WorkspaceHeader
        tabs={[{ id: 'studio', label: trLyra.tab }] as const}
        activeTab="studio"
        onSelect={() => {}}
        isCream={isCream}
        right={<span className="font-mono text-[10px] uppercase opacity-70">ACTIVE: {activeVoice}</span>}
      />
      <div className="flex-1 overflow-y-auto min-h-0">
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 pb-4">
        {/* Left: Voice Library */}
        <section className={`lg:col-span-5 relative border p-4 space-y-3 ${panelCls}`}>
          <ArchitecturalCrosshairs isDark={!isCream} arm={5} />
          <div className="flex items-center justify-between border-b border-current/15 pb-2">
            <span className={`font-mono text-xs font-bold uppercase ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
              LYRA // {trLyra.bank} ({voices.length})
            </span>
            <span className="font-mono text-[10px] opacity-65">POCKET-TTS</span>
          </div>
          <p className="text-xs opacity-75">Choose the active global narrator voice used across Bible, EGW, JYM, Academy &amp; Librarian.</p>
          <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
            {voices.map((v) => {
              const sel = activeVoice === v.id;
              return (
                <button
                  key={v.id}
                  onClick={() => {
                    playClick();
                    setActiveVoice(v.id);
                    setSelectedVoice(v.id);
                  }}
                  className={`w-full px-3 py-2 border text-left font-mono text-xs flex items-center justify-between transition-colors ${
                    sel ? `${accentBtn} font-bold` : 'border-current/20 hover:border-current/50'
                  }`}
                >
                  <span>{v.label}</span>
                  {sel && <span className="text-[10px]">ACTIVE</span>}
                </button>
              );
            })}
          </div>
        </section>

        {/* Right: Offline Voice Cloning & STT Dictation Lab */}
        <section className="lg:col-span-7 space-y-5">
          <div className={`relative border p-4 space-y-3 ${panelCls}`}>
            <ArchitecturalCrosshairs isDark={!isCream} arm={5} />
            <div className={`font-mono text-xs font-bold uppercase ${isCream ? 'text-[#2F6F4E]' : 'text-[#4ECDC4]'}`}>
              OFFLINE VOICE CLONING STUDIO (ZERO-CLOUD)
            </div>
            <p className="text-xs opacity-75">
              Record 5–15 seconds of clean speech or upload a <code>.wav</code> file. Saved locally into <code>data/voices/</code> for Pocket-TTS synthesis.
            </p>
            <input
              type="text"
              value={cloneName}
              onChange={(e) => setCloneName(e.target.value)}
              placeholder="Voice name (e.g. Grandpa, Narrator, Teacher)..."
              className={`w-full h-9 px-3 border text-xs focus:outline-none ${inputCls}`}
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={toggleRecordSample}
                className={`flex-1 py-2 border font-mono text-xs font-bold uppercase ${
                  recording ? 'border-[#ef4444] bg-[#ef4444]/20 text-[#ef4444]' : 'border-current/30 hover:border-current'
                }`}
              >
                {recording ? '■ STOP RECORDING' : '● RECORD MIC SAMPLE'}
              </button>
              <label className="px-4 py-2 border border-current/30 font-mono text-xs uppercase cursor-pointer hover:border-current">
                UPLOAD .WAV
                <input
                  type="file"
                  accept=".wav,audio/wav"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const r = new FileReader();
                    r.onload = () => {
                      setSampleB64(String(r.result || ''));
                      if (!cloneName) setCloneName(f.name.replace(/\.[^.]+$/, ''));
                      setStatus(`Loaded ${f.name} — ready to save.`);
                    };
                    r.readAsDataURL(f);
                  }}
                />
              </label>
            </div>
            <button
              type="button"
              disabled={!cloneName.trim() || !sampleB64}
              onClick={async () => {
                const res = await cloneVoiceSample(cloneName.trim(), sampleB64);
                if (res?.id) {
                  playSuccess();
                  setSelectedVoice(res.id);
                  setActiveVoice(res.id);
                  refreshVoices();
                  setStatus(`✓ Cloned "${res.label}" and set as active global voice.`);
                } else {
                  setStatus('Failed to save clone (verify WAV sample & name).');
                }
              }}
              className={`w-full py-2 border font-mono text-xs font-bold uppercase disabled:opacity-40 ${accentBtn}`}
            >
              SAVE &amp; ACTIVATE CLONED VOICE
            </button>
            <div className="pt-2 border-t border-current/15 space-y-2">
              <textarea
                rows={2}
                value={sampleText}
                onChange={(e) => setSampleText(e.target.value)}
                className={`w-full p-2.5 border text-xs resize-none focus:outline-none ${inputCls}`}
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => { playToggle(); speakOffline(sampleText, activeVoice, lang); }}
                  className="flex-1 py-1.5 border border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4] font-mono text-xs font-bold uppercase"
                >
                  ▶ TEST VOICE ({activeVoice})
                </button>
                <button
                  type="button"
                  onClick={() => stopSpeech()}
                  className="px-4 py-1.5 border border-current/30 font-mono text-xs uppercase"
                >
                  ■ STOP
                </button>
              </div>
            </div>
            <div className="font-mono text-[10px] opacity-80">{status}</div>
          </div>

          {/* Offline STT Dictation Scratchpad */}
          <div className={`relative border p-4 space-y-2.5 ${panelCls}`}>
            <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold uppercase">{trLyra.stt}</span>
              <div className="flex items-center gap-1.5">
                <SttMicButton lang={lang} onTranscript={(t) => setDictationMemo((cur) => (cur ? `${cur} ${t}` : t))} />
                <button
                  type="button"
                  disabled={!dictationMemo.trim()}
                  onClick={async () => {
                    try {
                      const r = await fetch('/api/notes', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          title: `Lyra Voice Memo (${new Date().toISOString().slice(0, 10)})`,
                          content: dictationMemo.trim(),
                        }),
                      });
                      if (!r.ok) throw new Error('save failed');
                      playSuccess();
                      setStatus('✓ Saved voice memo to Nebula Vault Notes!');
                    } catch {
                      setStatus('Could not save note.');
                    }
                  }}
                  className="px-2.5 py-1 border border-[#4ECDC4] text-[#4ECDC4] font-mono text-[10px] font-bold disabled:opacity-40"
                >
                  {trLyra.saveNote}
                </button>
              </div>
            </div>
            <textarea
              rows={3}
              value={dictationMemo}
              onChange={(e) => setDictationMemo(e.target.value)}
              placeholder="Tap MIC and speak to dictate offline notes or memos..."
              className={`w-full p-2.5 border text-xs resize-none focus:outline-none ${inputCls}`}
            />
          </div>

          {/* Kids Storyteller Mode (Parent Voice Narration) */}
          <div className={`relative border p-4 space-y-2.5 ${panelCls}`}>
            <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold uppercase text-[#F0CC66]">KIDS STORYTELLER MODE (PARENT VOICE)</span>
              <span className="font-mono text-[10px] opacity-70">VOICE: {activeVoice}</span>
            </div>
            <p className="text-[11px] opacity-80">Pre-record a parent voice above, then play bedtime Bible &amp; EGW stories offline in Kid Tier.</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {[
                { label: "Noah's Ark", text: 'God told Noah to build an ark of gopher wood. Two by two the animals came, and the Lord shut the door safely.' },
                { label: 'David & Goliath', text: 'David chose five smooth stones from the brook. With faith in the living God, he stepped forward with courage.' },
                { label: 'Daniel & Lions', text: 'Daniel prayed three times a day by his open window. In the lions den, God sent His angel to shut the lions mouths.' },
                { label: 'Steps to Christ', text: 'Nature and revelation alike testify of Gods love. Our Father in heaven is the source of life, wisdom, and joy.' },
              ].map((st) => (
                <button
                  key={st.label}
                  type="button"
                  onClick={() => {
                    playToggle();
                    setSampleText(st.text);
                    speakOffline(st.text, activeVoice, lang);
                  }}
                  className="px-2 py-1.5 border border-current/25 font-mono text-[10px] font-bold hover:border-[#F0CC66]"
                >
                  ▶ {st.label}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
      </div>
    </div>
  );
};

export default LyraWorkspace;
