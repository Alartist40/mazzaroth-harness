import React, { useEffect, useState } from 'react';
import * as api from '../api';
import { FormattedAiText } from './FormattedAiText';
import { TtsReadButton } from './VoiceControls';
import { playClick, playSuccess, playToggle } from '../utils/sfx';

export const CounselorWidget: React.FC<{ isCream: boolean }> = ({ isCream }) => {
  const [open, setOpen] = useState(false);
  const [sessionMins, setSessionMins] = useState(0);
  const [pomoMode, setPomoMode] = useState<'work' | 'break'>('work');
  const [pomoSecs, setPomoSecs] = useState(25 * 60);
  const [pomoRunning, setPomoRunning] = useState(false);
  const [question, setQuestion] = useState('');
  const [reply, setReply] = useState('');
  const [asking, setAsking] = useState(false);

  // Track active screen time (every 60s)
  useEffect(() => {
    const id = window.setInterval(() => setSessionMins((m) => m + 1), 60000);
    return () => clearInterval(id);
  }, []);

  // 25-min Focus / 5-min Break Pomodoro countdown
  useEffect(() => {
    if (!pomoRunning) return;
    const id = window.setInterval(() => {
      setPomoSecs((s) => {
        if (s <= 1) {
          playSuccess();
          const nextMode = pomoMode === 'work' ? 'break' : 'work';
          setPomoMode(nextMode);
          return nextMode === 'work' ? 25 * 60 : 5 * 60;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [pomoRunning, pomoMode]);

  const hour = new Date().getHours();
  const mealTip =
    hour >= 6 && hour < 10
      ? 'Morning window: Have a nourishing breakfast & hydrate before deep study.'
      : hour >= 12 && hour < 14
      ? 'Midday window: Time for lunch and a brief walk away from the screen.'
      : hour >= 18 && hour < 21
      ? 'Evening window: Have a light dinner and wind down blue-light exposure.'
      : hour >= 22 || hour < 5
      ? 'Late night: Consider resting soon to protect tomorrow’s focus.'
      : 'Stay hydrated and keep good posture during your study block.';

  const screenAlert = sessionMins >= 50 ? `Screen time: ${sessionMins}m — take a 5-min eye & stretch break!` : `Session: ${sessionMins}m active`;

  const askCounselor = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    if (!q || asking) return;
    setAsking(true);
    setReply('');
    try {
      let acc = '';
      await api.askVaultStream(`Briefly advise as a helpful study & wellness counselor (2-3 sentences): ${q}`, {
        model: 'ecliptic-2b:latest',
        worker: 'coordinator',
        onToken: (t) => {
          acc += t;
          setReply(acc);
        },
      });
      if (!acc.trim()) setReply('Stay steady: focus in 25-minute blocks, rest your eyes, and take one step at a time.');
    } catch {
      setReply('Offline guidance: Break your task into a 25-minute study sprint, keep water nearby, and rest 5 minutes between rounds.');
    } finally {
      setAsking(false);
    }
  };

  const mm = String(Math.floor(pomoSecs / 60)).padStart(2, '0');
  const ss = String(pomoSecs % 60).padStart(2, '0');

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => { playToggle(); setOpen((o) => !o); }}
        className={`h-7 px-2.5 border font-mono text-[10px] font-bold uppercase transition-colors ${
          open || pomoRunning
            ? 'border-[#4ECDC4] bg-[#4ECDC4]/20 text-[#4ECDC4]'
            : isCream
            ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#221C16]'
            : 'border-[#EBE4D6]/25 bg-[#18161E] text-[#F2ECE1]'
        }`}
        title="Mazzaroth Counselor: Focus Timer, Meal & Screen-Time Advisor"
      >
        {pomoRunning ? `COUNSELOR ${mm}:${ss}` : 'COUNSELOR'}
      </button>

      {open && (
        <div
          className={`absolute right-0 top-9 w-80 z-50 border p-3.5 shadow-2xl space-y-3 font-mono text-[11px] ${
            isCream ? 'bg-[#EFE1C6] border-[#2B241C] text-[#221C16]' : 'bg-[#18161E] border-[#F0CC66]/45 text-[#F2ECE1]'
          }`}
        >
          <div className="flex items-center justify-between border-b border-current/15 pb-1.5">
            <span className="font-bold uppercase tracking-wider text-[#F0CC66]">MAZZAROTH COUNSELOR</span>
            <button onClick={() => setOpen(false)} className="opacity-65 hover:opacity-100">✕</button>
          </div>

          <div className={`p-2 border space-y-1 text-[10px] ${sessionMins >= 50 ? 'border-[#ef4444]/60 bg-[#ef4444]/10' : 'border-current/15 bg-black/15'}`}>
            <div className="font-bold text-[#4ECDC4]">{screenAlert}</div>
            <div className="opacity-85 leading-snug">{mealTip}</div>
          </div>

          {/* 25m Work / 5m Break Focus Timer */}
          <div className="p-2.5 border border-current/20 space-y-2">
            <div className="flex items-center justify-between">
              <span className="uppercase font-bold text-[10px]">
                {pomoMode === 'work' ? 'STUDY / WORK (25M)' : 'REST BREAK (5M)'}
              </span>
              <span className="text-base font-extrabold text-[#F0CC66]">{mm}:{ss}</span>
            </div>
            <div className="flex gap-1.5 text-[10px]">
              <button
                type="button"
                onClick={() => { playClick(); setPomoRunning((r) => !r); }}
                className="flex-1 py-1 border border-[#F0CC66] bg-[#F0CC66] text-[#141218] font-bold uppercase"
              >
                {pomoRunning ? 'PAUSE' : 'START'}
              </button>
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setPomoRunning(false);
                  const next = pomoMode === 'work' ? 'break' : 'work';
                  setPomoMode(next);
                  setPomoSecs(next === 'work' ? 25 * 60 : 5 * 60);
                }}
                className="px-2 py-1 border border-current/25 uppercase"
              >
                SWITCH
              </button>
            </div>
          </div>

          <form onSubmit={askCounselor} className="flex gap-1">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask counselor briefly..."
              className="flex-1 h-7 px-2 border border-current/25 bg-transparent text-[11px] focus:outline-none"
            />
            <button
              type="submit"
              disabled={asking}
              className="px-2.5 h-7 border border-[#4ECDC4] text-[#4ECDC4] font-bold uppercase text-[10px]"
            >
              {asking ? '...' : 'ASK'}
            </button>
          </form>

          {reply && (
            <div className="p-2 border border-current/15 bg-black/15 space-y-1.5 text-[11px] max-h-36 overflow-y-auto">
              <FormattedAiText text={reply} />
              <TtsReadButton text={reply} label="LISTEN" />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
