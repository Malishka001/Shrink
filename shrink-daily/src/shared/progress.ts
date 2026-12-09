// Versioned storage identifiers. Bump the version (v1 -> v2) if the stored
// shape ever changes incompatibly, so old data is simply ignored.
export const LOCAL_STORAGE_KEY = 'shrink-v1';

const REDIS_PREFIX = 'shrink:v1';

export const redisKeys = {
  /** JSON DayProgress for a logged-in user. */
  progress: (day: string, userId: string) =>
    `${REDIS_PREFIX}:progress:${day}:${userId}`,
  /** Bumped by "Reset my Shrink progress"; clients then clear today locally. */
  resetEpoch: (userId: string) => `${REDIS_PREFIX}:reset-epoch:${userId}`,
  /** Hash of a player's recorded results: "0" | "1" | "2" -> "undos:wrong", "done", "shared". */
  record: (day: string, playerId: string) =>
    `${REDIS_PREFIX}:record2:${day}:${playerId}`,
  /** Hash of undo bucket ("0".."5") -> players, per word. */
  distribution: (day: string, level: number) =>
    `${REDIS_PREFIX}:dist2:${day}:${level}`,
  /** Hash of day total (undos + wrong taps) -> players who finished all three. */
  totals: (day: string) => `${REDIS_PREFIX}:totals2:${day}`,
  /** Hash { last: day, count } for a user's daily streak. */
  streak: (userId: string) => `${REDIS_PREFIX}:streak:${userId}`,
  /** Set once per day by the scheduler so a retry can't post twice. */
  dailyPost: (day: string) => `${REDIS_PREFIX}:daily-post:${day}`,
};

export type WordProgress = {
  /** Original letter indexes removed so far in the current attempt, in order. */
  removed: number[];
  /** Undos made before the first solve. This is the word's score. */
  undos: number;
  /** Taps that left no real word, before the first solve (repeats of the same letter count once). */
  wrong: number;
  solved: boolean;
  /** Distinct solved paths, each as words joined by ">". The first is the scored one. */
  found: string[];
};

export type DayProgress = {
  day: string;
  words: [WordProgress, WordProgress, WordProgress];
};

export const emptyWord = (): WordProgress => ({
  removed: [],
  undos: 0,
  wrong: 0,
  solved: false,
  found: [],
});

export const emptyDay = (day: string): DayProgress => ({
  day,
  words: [emptyWord(), emptyWord(), emptyWord()],
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const MAX_UNDOS = 100_000;
// Above the most paths any puzzle has (148), so a full collection always fits.
const MAX_FOUND = 256;

const parseWord = (value: unknown, length: number): WordProgress | null => {
  if (!isRecord(value)) return null;
  const { removed, undos, solved, found } = value;
  // Saves from before wrong taps were tracked have none.
  const wrong = value.wrong ?? 0;
  if (!Array.isArray(removed) || removed.length >= length) return null;
  const indexes: number[] = [];
  for (const i of removed) {
    if (typeof i !== 'number' || !Number.isInteger(i)) return null;
    if (i < 0 || i >= length || indexes.includes(i)) return null;
    indexes.push(i);
  }
  if (typeof undos !== 'number' || !Number.isInteger(undos)) return null;
  if (undos < 0 || undos > MAX_UNDOS) return null;
  if (typeof wrong !== 'number' || !Number.isInteger(wrong)) return null;
  if (wrong < 0 || wrong > MAX_UNDOS) return null;
  if (typeof solved !== 'boolean') return null;
  if (!Array.isArray(found) || found.length > MAX_FOUND) return null;
  const paths: string[] = [];
  for (const p of found) {
    if (typeof p !== 'string' || p.length > 64) return null;
    if (!paths.includes(p)) paths.push(p);
  }
  if (solved !== paths.length > 0) return null;
  return { removed: indexes, undos, wrong, solved, found: paths };
};

/**
 * Validates an untrusted value (request body or localStorage) against the
 * day's puzzle word lengths. Returns null if anything is off.
 */
export const parseDayProgress = (
  value: unknown,
  lengths: readonly number[]
): DayProgress | null => {
  if (!isRecord(value)) return null;
  const { day, words } = value;
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  if (!Array.isArray(words) || words.length !== 3) return null;
  const [a, b, c] = words.map((w: unknown, i) => parseWord(w, lengths[i] ?? 0));
  if (!a || !b || !c) return null;
  // Words unlock in order.
  if ((b.solved || b.removed.length > 0) && !a.solved) return null;
  if ((c.solved || c.removed.length > 0) && !b.solved) return null;
  return { day, words: [a, b, c] };
};

/** Rough measure of how far along a day's progress is, to pick the newer copy. */
export const progressWeight = (p: DayProgress): number =>
  p.words.reduce(
    (sum, w) =>
      sum + (w.solved ? 1000 : 0) + w.found.length * 10 + w.removed.length,
    0
  );
