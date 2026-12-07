import * as api from '../api';

export interface RewardEvent {
  xp: number;
  gold: number;
  reason: string;
}

const listeners = new Set<(ev: RewardEvent) => void>();

export function onHabitsReward(fn: (ev: RewardEvent) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/**
 * Cross-links Academy & Bible Devotionals directly into Habits SQLite state,
 * awarding XP & Gold and notifying the UI with a subtle sovereign toast.
 */
export async function awardHabitsXp(xp: number, gold: number, reason: string): Promise<void> {
  listeners.forEach((fn) => fn({ xp, gold, reason }));
  try {
    const state = await api.getHabitsState();
    const currentXp = Number(state?.xp ?? 240);
    const currentGold = Number(state?.gold ?? 85);
    const currentLevel = Number(state?.level ?? 4);
    const nextXp = currentXp + xp;
    const nextLevel = currentLevel + Math.floor(nextXp / 500) - Math.floor(currentXp / 500);
    await api.saveHabitsState({
      ...(state || {}),
      xp: nextXp,
      gold: currentGold + gold,
      level: nextLevel,
      lastRewardReason: reason,
      lastRewardAt: new Date().toISOString(),
    });
  } catch {
    // Offline fallback: toast still displays
  }
}
