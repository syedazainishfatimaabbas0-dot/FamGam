import type { QuizQuestion } from '../types';

/**
 * Deterministic Mulberry32 PRNG so all 3 family phones (Baba, Maheen, Mahnoor)
 * get the exact same shuffled quiz/game order from a shared room shuffleSeed!
 */
export function createSeededRng(seed: number): () => number {
  let t = (seed >>> 0) || 123456789;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T>(items: T[], seed?: number): T[] {
  const arr = [...items];
  const rng = seed !== undefined ? createSeededRng(seed) : Math.random;
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function makeFreshSeed(): number {
  return Math.floor(Math.random() * 900000000) + 100000;
}

/**
 * Also shuffles the answer choices (A/B/C/D) and updates correctIndex
 * so players can never memorize button positions across shuffles!
 */
export function shuffleQuestionOptions(q: QuizQuestion, seed: number): QuizQuestion {
  const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctIndex }));
  const mixed = seededShuffle(indexed, seed);
  return {
    ...q,
    options: mixed.map((m) => m.text),
    correctIndex: Math.max(0, mixed.findIndex((m) => m.isCorrect))
  };
}

const SEEN_STORAGE_KEY = 'famgam_seen_ids_v1';

function getSeenMap(): Record<string, string[]> {
  try {
    return JSON.parse(localStorage.getItem(SEEN_STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

export function markSeenIds(deckKey: string, ids: string[]) {
  try {
    const map = getSeenMap();
    const existing = new Set(map[deckKey] || []);
    ids.forEach((id) => existing.add(id));
    map[deckKey] = Array.from(existing).slice(-120);
    localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

/**
 * Prioritizes unseen items first, shuffles them with the seed,
 * and seamlessly resets when every item in the deck has been played!
 */
export function buildFreshShuffledDeck<T extends { id: string }>(
  deckKey: string,
  allItems: T[],
  seed: number,
  count?: number
): T[] {
  const map = getSeenMap();
  const seen = new Set(map[deckKey] || []);
  const unseen = allItems.filter((item) => !seen.has(item.id));
  const previouslySeen = allItems.filter((item) => seen.has(item.id));

  let ordered: T[];
  if (unseen.length >= (count || Math.min(5, allItems.length))) {
    ordered = [...seededShuffle(unseen, seed), ...seededShuffle(previouslySeen, seed + 17)];
  } else {
    // Reset seen history for this deck so a fresh cycle begins
    try {
      delete map[deckKey];
      localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(map));
    } catch {
      // ignore
    }
    ordered = seededShuffle(allItems, seed);
  }
  return count ? ordered.slice(0, count) : ordered;
}
