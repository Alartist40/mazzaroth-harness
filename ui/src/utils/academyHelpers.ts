export interface StudyCard {
  id: string;
  front: string;
  back: string;
  choices: string[];
}

export function parseStudyCards(content: string, title: string): StudyCard[] {
  const lines = content.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const cards: StudyCard[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const qa = line.match(/^(?:Q\d+:\s*)?(.+?)\s+(?:A:|→|->)\s+(.+)$/i);
    if (qa) {
      cards.push({ id: `c-${i}`, front: qa[1].trim(), back: qa[2].trim(), choices: [] });
      continue;
    }
    if (/^Q\d+:/i.test(line) && lines[i + 1] && /^A:/i.test(lines[i + 1])) {
      cards.push({
        id: `c-${i}`,
        front: line.replace(/^Q\d+:\s*/i, '').trim(),
        back: lines[i + 1].replace(/^A:\s*/i, '').trim(),
        choices: [],
      });
      i++;
      continue;
    }
    const cardM = line.match(/^Card\s*\d+:\s*(.+?)\s*(?:→|->|:)\s*(.+)$/i);
    if (cardM) {
      cards.push({ id: `c-${i}`, front: cardM[1].trim(), back: cardM[2].trim(), choices: [] });
    }
  }
  if (cards.length === 0) {
    const sents = content.split(/(?<=[.!?])\s+/).filter((s) => s.length > 16).slice(0, 4);
    sents.forEach((s, idx) => {
      const words = s.split(/\s+/);
      const keyWord = words.find((w) => w.length > 5)?.replace(/[^a-zA-Z0-9-]/g, '') || words[words.length - 1];
      cards.push({
        id: `c-${idx}`,
        front: `${title}: ${s.replace(keyWord, '_____')}`,
        back: keyWord,
        choices: [],
      });
    });
  }
  const pool = cards.map((c) => c.back);
  const fallbacks = ['Polaris', '3 minutes', 'Square knot', 'Daniel 2', 'True North', 'Context citation'];
  return cards.map((c, idx) => {
    const distractors = [...pool.filter((_, j) => j !== idx), ...fallbacks]
      .filter((d) => d && d !== c.back)
      .slice(0, 3);
    const choices = [c.back, ...distractors];
    // deterministic shuffle by idx
    const rot = idx % choices.length;
    const rotated = [...choices.slice(rot), ...choices.slice(0, rot)];
    return { ...c, choices: rotated };
  });
}

export function sm2NextDue(rating: 'again' | 'hard' | 'good' | 'easy', prevDays = 0): { dueTs: number; intervalDays: number; label: string } {
  const now = Date.now();
  if (rating === 'again') return { dueTs: now + 60_000, intervalDays: 0, label: '1m' };
  if (rating === 'hard') return { dueTs: now + 600_000, intervalDays: 0.2, label: '10m' };
  if (rating === 'good') {
    const d = Math.max(1, Math.round((prevDays || 1) * 1.8));
    return { dueTs: now + d * 86_400_000, intervalDays: d, label: `${d}d` };
  }
  const d = Math.max(4, Math.round((prevDays || 2) * 2.5));
  return { dueTs: now + d * 86_400_000, intervalDays: d, label: `${d}d` };
}

export function openPrintableStudySheet(title: string, content: string, cards: StudyCard[]) {
  const qRows = cards
    .map((c, i) => `<div class="q"><strong>${i + 1}.</strong> ${c.front}<div class="line"></div></div>`)
    .join('');
  const aRows = cards.map((c, i) => `<li><strong>${i + 1}.</strong> ${c.back}</li>`).join('');
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title>
<style>body{font-family:system-ui,sans-serif;max-width:740px;margin:28px auto;color:#111;line-height:1.5}h1{font-size:18px;border-bottom:2px solid #111;padding-bottom:6px}.q{margin:14px 0}.line{border-bottom:1px dashed #666;height:22px;margin-top:6px}.key{margin-top:28px;border-top:2px solid #111;padding-top:10px;font-size:13px}@media print{button{display:none}}</style></head>
<body><h1>MAZZAROTH ACADEMY // ${title}</h1><p>${content}</p>
${qRows || '<p>No structured questions.</p>'}
<div class="key"><strong>ANSWER KEY</strong><ol>${aRows}</ol></div>
<p><button onclick="window.print()">PRINT / SAVE PDF</button></p></body></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  window.open(url, '_blank', 'noopener,noreferrer');
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}
