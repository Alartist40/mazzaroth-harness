/** Lightweight LRU / size guard for mazzaroth_* localStorage entries */
export function pruneMazzarothStorage(maxTotalChars = 2_500_000): void {
  try {
    let total = 0;
    const keys: { k: string; len: number }[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith('mazzaroth_')) continue;
      const v = localStorage.getItem(k) || '';
      total += v.length;
      keys.push({ k, len: v.length });
    }
    if (total <= maxTotalChars) return;
    // Evict largest non-essential caches first (never touch theme/lang/seals/habits)
    const protectedKeys = new Set([
      'mazzaroth_theme',
      'mazzaroth_lang',
      'mazzaroth_power_mode',
      'mazzaroth_mastery_seals',
      'mazzaroth_habits_xp',
      'mazzaroth_bible_highlights',
    ]);
    keys.sort((a, b) => b.len - a.len);
    for (const item of keys) {
      if (total <= maxTotalChars) break;
      if (protectedKeys.has(item.k)) continue;
      localStorage.removeItem(item.k);
      total -= item.len;
    }
  } catch {}
}
