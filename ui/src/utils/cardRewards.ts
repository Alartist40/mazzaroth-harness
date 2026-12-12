export type CardSubject = 'bible' | 'egw' | 'jym' | 'botany' | 'astronomy';

const ALL_CARDS_BY_SUBJECT: Record<CardSubject, string[]> = {
  bible: ['c01', 'c02', 'c03'],
  egw: ['c04', 'c05'],
  jym: ['c06', 'c07'],
  botany: ['c08', 'c09'],
  astronomy: ['c10', 'c11', 'c12'],
};

const ALL_CARD_IDS = ['c01', 'c02', 'c03', 'c04', 'c05', 'c06', 'c07', 'c08', 'c09', 'c10', 'c11', 'c12'];

/**
 * Unlocks the next collectible Study Card for a subject (or fallback) in `mazzaroth_card_album`.
 * Returns the unlocked card ID, or null if all cards are already collected.
 */
export function awardStudyCard(subject: CardSubject): string | null {
  try {
    const raw = localStorage.getItem('mazzaroth_card_album');
    const album: string[] = raw ? JSON.parse(raw) : ['c01'];
    const pool = ALL_CARDS_BY_SUBJECT[subject] || ALL_CARD_IDS;
    const next = pool.find((id) => !album.includes(id)) || ALL_CARD_IDS.find((id) => !album.includes(id));
    if (!next) return null;
    localStorage.setItem('mazzaroth_card_album', JSON.stringify([...album, next]));
    return next;
  } catch {
    return null;
  }
}
