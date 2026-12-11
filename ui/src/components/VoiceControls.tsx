import React, { useEffect, useRef, useState } from 'react';
import {
  POCKET_VOICES,
  cloneVoiceSample,
  fetchTtsVoices,
  getSelectedVoice,
  setSelectedVoice,
  speakOffline,
  stopSpeech,
  transcribeAudio,
} from '../api';
import {
  getAmbientGain,
  getAmbientMode,
  playClick,
  playSuccess,
  playToggle,
  setAmbientGain,
  setAmbientMode,
  type AmbientMode,
} from '../utils/sfx';

/** Compact global voice selector + Offline Pocket-TTS Voice Cloning Studio */
export const VoicePicker: React.FC<{ className?: string }> = ({ className = '' }) => {
  const [voice, setVoice] = useState<string>(() => getSelectedVoice());
  const [voices, setVoices] = useState<{ id: string; label: string }[]>(() => [...POCKET_VOICES]);
  const [studioOpen, setStudioOpen] = useState(false);
  const [cloneName, setCloneName] = useState('');
  const [recording, setRecording] = useState(false);
  const [sampleB64, setSampleB64] = useState('');
  const [testPhrase, setTestPhrase] = useState('The heavens declare the glory of God.');
  const [status, setStatus] = useState('');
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
      setStatus('Recording 5–10s clean voice sample...');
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
        setStatus('Sample captured — enter a name & click SAVE CLONE.');
      };
    } catch {
      setStatus('Microphone unavailable — upload a .wav file instead.');
    }
  };

  return (
    <div className={`inline-flex flex-wrap items-center gap-1 min-w-0 ${className}`}>
      <select
        value={voice}
        onChange={(e) => {
          playClick();
          setVoice(e.target.value);
          setSelectedVoice(e.target.value);
        }}
        title="Select TTS Voice"
        className="h-7 max-w-[125px] truncate px-2 border border-current/25 bg-transparent font-mono text-[10px] uppercase focus:outline-none"
      >
        {voices.map((v) => (
          <option key={v.id} value={v.id} className="bg-[#18161E] text-[#F2ECE1]">
            {v.label}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={() => { playToggle(); setStudioOpen(true); }}
        title="Open Offline Voice Cloning Studio"
        className="h-7 px-2 border border-current/25 font-mono text-[9px] font-bold uppercase hover:border-current"
      >
        +CLONE
      </button>

      {studioOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md border border-[#F0CC66]/50 bg-[#18161E] text-[#F2ECE1] p-4 space-y-3 font-mono text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/15 pb-2">
              <span className="font-bold text-[#F0CC66] uppercase">OFFLINE VOICE STUDIO (POCKET-TTS)</span>
              <button type="button" onClick={() => setStudioOpen(false)} className="px-2 py-0.5 border border-white/25 text-[10px]">CLOSE</button>
            </div>
            <p className="text-[11px] opacity-75">Record or upload a 5–15s .WAV voice sample to clone any voice offline into data/voices/.</p>
            <input
              type="text"
              value={cloneName}
              onChange={(e) => setCloneName(e.target.value)}
              placeholder="Voice name (e.g. Grandpa, Narrator)..."
              className="w-full h-8 px-2.5 bg-[#141218] border border-white/25 text-xs focus:outline-none focus:border-[#F0CC66]"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={toggleRecordSample}
                className={`flex-1 py-1.5 border font-bold uppercase text-[10px] ${
                  recording ? 'border-[#ef4444] bg-[#ef4444]/20 text-[#ef4444]' : 'border-[#4ECDC4]/60 text-[#4ECDC4]'
                }`}
              >
                {recording ? '■ STOP RECORDING' : '● RECORD MIC SAMPLE'}
              </button>
              <label className="px-3 py-1.5 border border-white/25 text-[10px] uppercase cursor-pointer hover:border-[#F0CC66]">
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
                  setVoice(res.id);
                  refreshVoices();
                  setStatus(`✓ Cloned "${res.label}"! Ready to speak.`);
                } else {
                  setStatus('Failed to save clone (check name & WAV sample).');
                }
              }}
              className="w-full py-1.5 bg-[#F0CC66] text-[#141218] font-bold uppercase text-[11px] disabled:opacity-40"
            >
              SAVE &amp; ACTIVATE CLONED VOICE
            </button>
            <div className="pt-2 border-t border-white/15 space-y-1.5">
              <input
                type="text"
                value={testPhrase}
                onChange={(e) => setTestPhrase(e.target.value)}
                className="w-full h-8 px-2.5 bg-[#141218] border border-white/20 text-[11px]"
              />
              <button
                type="button"
                onClick={() => speakOffline(testPhrase, voice)}
                className="w-full py-1 border border-[#4ECDC4]/50 text-[#4ECDC4] text-[10px] uppercase font-bold"
              >
                ▶ TEST ACTIVE VOICE ({voice})
              </button>
            </div>
            {status && <div className="text-[10px] text-[#4ECDC4]">{status}</div>}
          </div>
        </div>
      )}
    </div>
  );
};

/** Chunked offline TTS player for verses, full chapters, EGW sections, and JYM lessons */
export const TtsReadButton: React.FC<{
  text: string;
  label?: string;
  lang?: string;
  className?: string;
}> = ({ text, label = 'LISTEN', lang = 'en', className = '' }) => {
  const [speaking, setSpeaking] = useState(false);
  const cancelRef = useRef(false);

  const toggleSpeak = async () => {
    if (speaking) {
      cancelRef.current = true;
      stopSpeech();
      setSpeaking(false);
      return;
    }
    const clean = text.replace(/\s+/g, ' ').trim();
    if (!clean) return;
    playToggle();
    cancelRef.current = false;
    setSpeaking(true);

    // Split long chapters into <=500-char sentence chunks so Pocket-TTS streams smoothly
    const chunks: string[] = [];
    let cur = '';
    for (const part of clean.split(/(?<=[.!?。])\s+/)) {
      if ((cur + ' ' + part).length > 480 && cur) {
        chunks.push(cur.trim());
        cur = part;
      } else {
        cur = cur ? `${cur} ${part}` : part;
      }
    }
    if (cur.trim()) chunks.push(cur.trim());

    for (const chunk of chunks) {
      if (cancelRef.current) break;
      await speakOffline(chunk, getSelectedVoice(), lang);
    }
    setSpeaking(false);
  };

  return (
    <button
      type="button"
      onClick={toggleSpeak}
      className={`px-2.5 py-1 border font-mono text-[10px] font-bold uppercase transition-colors ${
        speaking
          ? 'border-[#4ECDC4] bg-[#4ECDC4]/20 text-[#4ECDC4]'
          : 'border-current/25 hover:border-current'
      } ${className}`}
    >
      {speaking ? '■ STOP AUDIO' : `▶ ${label}`}
    </button>
  );
};

/** Encode Float32 PCM samples into 16kHz mono WAV base64 for /api/stt */
function encodeWav16k(samples: Float32Array, srcRate: number): string {
  const ratio = srcRate / 16000;
  const len = Math.floor(samples.length / ratio);
  const buf = new ArrayBuffer(44 + len * 2);
  const view = new DataView(buf);
  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + len * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 16000, true);
  view.setUint32(28, 32000, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, len * 2, true);
  for (let i = 0; i < len; i++) {
    const s = Math.max(-1, Math.min(1, samples[Math.floor(i * ratio)] || 0));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

/** Offline STT Mic button: uses SpeechRecognition if available or records WAV → /api/stt (handy/whisper.cpp) */
export const SttMicButton: React.FC<{
  onTranscript: (text: string) => void;
  lang?: string;
  className?: string;
}> = ({ onTranscript, lang = 'en', className = '' }) => {
  const [listening, setListening] = useState(false);
  const recRef = useRef<{ stop: () => void } | null>(null);

  const toggleMic = async () => {
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }
    playToggle();

    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRec) {
      const rec = new SpeechRec();
      rec.lang = lang === 'ja' ? 'ja-JP' : 'en-US';
      rec.interimResults = false;
      rec.onresult = (ev: any) => {
        const text = ev.results?.[0]?.[0]?.transcript || '';
        if (text.trim()) onTranscript(text.trim());
      };
      rec.onend = () => setListening(false);
      rec.onerror = () => setListening(false);
      recRef.current = { stop: () => rec.stop() };
      setListening(true);
      rec.start();
      return;
    }

    // Native Rust /api/stt WAV capture fallback (Handy / whisper.cpp)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(stream);
      const proc = ctx.createScriptProcessor(4096, 1, 1);
      const chunks: Float32Array[] = [];
      proc.onaudioprocess = (e) => chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));
      src.connect(proc);
      proc.connect(ctx.destination);
      setListening(true);
      recRef.current = {
        stop: async () => {
          proc.disconnect();
          src.disconnect();
          stream.getTracks().forEach((t) => t.stop());
          const total = chunks.reduce((a, c) => a + c.length, 0);
          const merged = new Float32Array(total);
          let off = 0;
          chunks.forEach((c) => { merged.set(c, off); off += c.length; });
          const b64 = encodeWav16k(merged, ctx.sampleRate);
          ctx.close().catch(() => {});
          const res = await transcribeAudio(b64, lang);
          if (res?.text) onTranscript(res.text);
          setListening(false);
        },
      };
    } catch {
      setListening(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggleMic}
      title="Voice Input (STT)"
      className={`px-2.5 py-1 border font-mono text-[10px] font-bold uppercase transition-colors ${
        listening
          ? 'border-[#ef4444] bg-[#ef4444]/20 text-[#ef4444] animate-pulse'
          : 'border-current/25 hover:border-current'
      } ${className}`}
    >
      {listening ? '● REC' : 'MIC'}
    </button>
  );
};

/** Shared procedural ambient soundscape bar for Bible, EGW & JYM */
export const AmbientBar: React.FC<{ className?: string }> = ({ className = '' }) => {
  const [mode, setMode] = useState<AmbientMode>(() => getAmbientMode());
  const [vol, setVol] = useState<number>(() => getAmbientGain());

  useEffect(() => {
    const sync = (e: Event) => setMode((e as CustomEvent<AmbientMode>).detail);
    window.addEventListener('mazzaroth:ambient-change', sync);
    return () => window.removeEventListener('mazzaroth:ambient-change', sync);
  }, []);

  return (
    <div className={`inline-flex flex-wrap items-center gap-1 font-mono text-[10px] ${className}`}>
      <span className="opacity-55">AMBIENT:</span>
      {(['off', 'campfire', 'rain', 'wind'] as AmbientMode[]).map((m) => (
        <button
          key={m}
          type="button"
          onClick={() => {
            playToggle();
            setAmbientMode(m);
            setMode(m);
          }}
          className={`px-2 py-0.5 border uppercase transition-colors ${
            mode === m ? 'border-[#F0CC66] bg-[#F0CC66] text-[#141218] font-bold' : 'border-current/25 opacity-70 hover:opacity-100'
          }`}
        >
          {m}
        </button>
      ))}
      {mode !== 'off' && (
        <input
          type="range"
          min={0.01}
          max={0.18}
          step={0.01}
          value={vol}
          onChange={(e) => {
            const v = Number(e.target.value);
            setVol(v);
            setAmbientGain(v);
          }}
          title="Ambient Volume"
          className="w-12 accent-[#F0CC66]"
        />
      )}
    </div>
  );
};
