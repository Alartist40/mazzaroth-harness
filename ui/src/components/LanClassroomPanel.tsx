import React, { useEffect, useState } from 'react';
import { ArchitecturalCrosshairs } from './ArchitecturalFrame';
import { playClick, playSuccess } from '../utils/sfx';

const LAN_DEFAULT_QUESTIONS = [
  { prompt: 'Which star lies within 1° of Earth’s north rotational pole?', options: ['Vega', 'Polaris', 'Sirius', 'Betelgeuse'], answer_idx: 1 },
  { prompt: 'Which three items were placed inside the Ark of the Covenant (Heb 9:4)?', options: ['Tablets, Manna, Aaron’s Rod', 'Gold, Frankincense, Myrrh', 'Censer, Laver, Loaves', 'Trumpets, Scrolls, Oil'], answer_idx: 0 },
  { prompt: 'Which knot forms a non-slipping rescue loop that unties easily after heavy load?', options: ['Granny Knot', 'Square Knot', 'Bowline', 'Overhand'], answer_idx: 2 },
  { prompt: 'How long should backcountry stream water be boiled at high altitude (>2,000 m)?', options: ['10 seconds', '30 seconds', '3 minutes', 'No boil needed'], answer_idx: 2 },
];

export const LanClassroomPanel: React.FC<{ isCream: boolean }> = ({ isCream }) => {
  const [state, setState] = useState<any>(null);
  const [playerName, setPlayerName] = useState('Student-1');
  const [joined, setJoined] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const poll = () => {
    fetch('/api/classroom/state').then((r) => (r.ok ? r.json() : null)).then((d) => d && setState(d)).catch(() => {});
  };

  useEffect(() => {
    poll();
    const id = window.setInterval(() => {
      if (!document.hidden) poll();
    }, 1500);
    return () => clearInterval(id);
  }, []);

  const hostSession = async () => {
    const res = await fetch('/api/classroom/host', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ host_name: 'Leader', title: 'Sabbath & Pathfinder LAN Quiz', questions: LAN_DEFAULT_QUESTIONS }),
    });
    if (res.ok) {
      playSuccess();
      setStatusMsg('✓ Live LAN Classroom active! Tablets can open this URL on Wi-Fi and join.');
      poll();
    }
  };

  const joinSession = async () => {
    const res = await fetch('/api/classroom/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: playerName }),
    });
    if (res.ok) {
      playSuccess();
      setJoined(true);
      setStatusMsg(`Joined as ${playerName}`);
      poll();
    }
  };

  const submitAnswer = async (idx: number) => {
    const res = await fetch('/api/classroom/answer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: playerName, choice_idx: idx }),
    });
    if (res.ok) {
      const d = await res.json();
      if (d.already_answered) setStatusMsg('Already answered this round — wait for Leader!');
      else setStatusMsg(d.correct ? `★ Correct! Score: ${d.score}` : `Submitted! Wait for answer reveal.`);
      playClick();
      poll();
    }
  };

  const cardCls = 'relative border border-[var(--mz-border)] bg-[var(--mz-surface)] text-[var(--mz-ink)] p-4 space-y-3';
  const btnCls = isCream ? 'border-[#2B241C]/35 hover:bg-[#2B241C]/10' : 'border-[var(--mz-border)] hover:bg-white/10';

  return (
    <div className={cardCls}>
      <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
        <span className="font-bold uppercase text-[#4ECDC4]">
          LAN CLASSROOM SYNC {state?.active ? `· ROOM #${state.room_code}` : '· STANDBY'}
        </span>
        <div className="flex gap-1.5 text-[10px]">
          <button onClick={hostSession} className="px-2.5 py-1 border border-[#F0CC66] text-[#F0CC66] font-bold">
            {state?.active ? 'RESTART HOST SESSION' : 'HOST LAN QUIZ'}
          </button>
          {state?.active && (
            <>
              <button onClick={() => fetch('/api/classroom/next', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reveal_only: true }) }).then(poll)} className={`px-2 py-1 border font-bold ${btnCls}`}>
                REVEAL
              </button>
              <button onClick={() => fetch('/api/classroom/next', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reveal_only: false }) }).then(poll)} className={`px-2 py-1 border font-bold ${btnCls}`}>
                NEXT Q →
              </button>
            </>
          )}
        </div>
      </div>

      {!state?.active ? (
        <p className="text-xs opacity-75">
          Host a live synchronized quiz for kids &amp; Pathfinder tablets on your local Wi-Fi (`{window.location.origin}`).
        </p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-8 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
              <input value={playerName} onChange={(e) => setPlayerName(e.target.value)} className="px-2 py-1 border border-current/25 bg-transparent w-32" />
              <button onClick={joinSession} className={`px-2.5 py-1 border font-bold ${btnCls}`}>{joined ? '✓ JOINED' : 'JOIN AS STUDENT'}</button>
              <span className="opacity-70">Q{(state.question_idx || 0) + 1}/{state.total_questions}</span>
            </div>
            {state.current_question && (
              <div className="space-y-2">
                <div className="text-sm font-bold">{state.current_question.prompt}</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {state.current_question.options.map((opt: string, idx: number) => {
                    const isCorrect = state.revealed && state.current_question.answer_idx === idx;
                    return (
                      <button
                        key={opt}
                        onClick={() => submitAnswer(idx)}
                        className={`px-3 py-2 border text-left font-mono text-xs font-bold ${
                          isCorrect ? 'border-emerald-400 bg-emerald-400/20 text-emerald-300' : btnCls
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}. {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {statusMsg && <div className="font-mono text-[10px] text-[#F0CC66]">{statusMsg}</div>}
          </div>
          <div className="lg:col-span-4 border border-current/15 p-2.5 font-mono text-[10px] space-y-1">
            <div className="font-bold opacity-70 uppercase">LIVE SCOREBOARD</div>
            {(state.players || []).length === 0 ? (
              <div className="opacity-55">Waiting for students…</div>
            ) : (
              state.players.map((p: any) => (
                <div key={p.name} className="flex justify-between">
                  <span>{p.name} {p.last_answer !== null ? '✓' : '…'}</span>
                  <strong className="text-[#4ECDC4]">{p.score} pts</strong>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
