// SQLite-backed Multi-Profile Snapshot Sync (/api/profiles/{id})

const PROFILE_KEYS = [
  'mazzaroth_xp',
  'mazzaroth_card_album',
  'mazzaroth_habits_v2',
  'mazzaroth_ledger_stock_v2',
  'mazzaroth_ledger_gobag',
  'mazzaroth_bible_bookmarks',
  'mazzaroth_mastery_seals',
  'mazzaroth_subject_scores',
  'mazzaroth_orion_owned_gear',
  'mazzaroth_orion_equipped_gear',
  'mazzaroth_pyxis_days',
];

export function collectLocalProfileSnapshot(): Record<string, string> {
  const snap: Record<string, string> = {};
  for (const k of PROFILE_KEYS) {
    try {
      const v = localStorage.getItem(k);
      if (v !== null) snap[k] = v;
    } catch {}
  }
  return snap;
}

export function applyLocalProfileSnapshot(snap: Record<string, unknown>) {
  for (const k of PROFILE_KEYS) {
    try {
      const val = snap[k];
      if (typeof val === 'string') localStorage.setItem(k, val);
      else if (val === undefined) localStorage.removeItem(k);
    } catch {}
  }
}

export async function saveProfileToDb(profileId: string, tier = 'pro'): Promise<boolean> {
  try {
    const res = await fetch(`/api/profiles/${encodeURIComponent(profileId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: profileId.toUpperCase(),
        tier,
        state: collectLocalProfileSnapshot(),
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function loadProfileFromDb(profileId: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/profiles/${encodeURIComponent(profileId)}`);
    if (!res.ok) return false;
    const data = await res.json();
    if (data?.state && typeof data.state === 'object' && Object.keys(data.state).length > 0) {
      applyLocalProfileSnapshot(data.state);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
