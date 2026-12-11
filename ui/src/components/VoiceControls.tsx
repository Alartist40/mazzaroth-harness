import React, { useRef, useState } from 'react';
import {
  POCKET_VOICES,
  getSelectedVoice,
  setSelectedVoice,
  speakOffline,
  stopSpeech,
  transcribeAudio,
} from '../api';
import { playClick, playToggle } from '../utils/sfx';

/** Compact global voice selector synced across Bible, EGW, JYM, Academy & Librarian */
export const VoicePicker: React.FC<{ className?: string }> = ({ className = '' }) => {
  const [voice, setVoice] = useState<string>(() => getSelectedVoice());
  return (
    <select
      value={voice}
      onChange={(e) => {
        playClick();
        setVoice(e.target.value);
        setSelectedVoice(e.target.value);
      }}
      title="Select TTS Voice"
      className={`h-7 px-2 border border-current/25 bg-transparent font-mono text-[10px] uppercase focus:outline-none ${className}`}
    >
      {POCKET_VOICES.map((v) => (
        <option key={v.id} value={v.id} className="bg-[#18161E] text-[#F2ECE1]">
          {v.label}
        </option>
      ))}
    </select>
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
