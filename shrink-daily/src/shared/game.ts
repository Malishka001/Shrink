import { EASY, HARD, MEDIUM, type ScheduledPuzzle } from './data/schedule';

export const LEVEL_NAMES = ['Easy', 'Medium', 'Hard'] as const;
export type LevelIndex = 0 | 1 | 2;
export const LEVEL_INDEXES: readonly LevelIndex[] = [0, 1, 2];

/** Puzzle #1 is this UTC day. */
const EPOCH_DAY = '2026-12-01';
const DAY_MS = 86_400_000;

export type Puzzle = { word: string; paths: number };

/** UTC day as YYYY-MM-DD. */
export const dayKey = (date: Date = new Date()): string =>
  date.toISOString().slice(0, 10);

export const shiftDay = (day: string, delta: number): string =>
  dayKey(new Date(Date.parse(day) + delta * DAY_MS));

export const puzzleNumber = (day: string): number =>
  Math.round((Date.parse(day) - Date.parse(EPOCH_DAY)) / DAY_MS) + 1;

/** "Wed, Dec 9" */
export const dayLabel = (day: string): string =>
  new Date(Date.parse(day)).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

/**
 * The day's three puzzles. Each list is played in order without repeats and
 * only starts over once every puzzle in it has been used.
 */
export const puzzlesFor = (day: string): readonly [Puzzle, Puzzle, Puzzle] => {
  const index = puzzleNumber(day) - 1;
  const pick = (list: readonly ScheduledPuzzle[]): Puzzle => {
    const entry = list[((index % list.length) + list.length) % list.length];
    if (!entry) throw new Error('Empty puzzle list');
    return { word: entry[0], paths: entry[1] };
  };
  return [pick(EASY), pick(MEDIUM), pick(HARD)];
};

/** One word's score: undos and wrong taps before its first solve. */
export type Score = { undos: number; wrong: number };

export const scoreTotal = (s: Score): number => s.undos + s.wrong;

export const sumScores = (scores: readonly Score[]): Score =>
  scores.reduce(
    (a, s) => ({ undos: a.undos + s.undos, wrong: a.wrong + s.wrong }),
    { undos: 0, wrong: 0 }
  );

export const MAX_BUCKET = 5;
/** Crowd bucket for a word's total (undos + wrong taps): 0–4, then 5+. */
export const scoreBucket = (total: number): number =>
  Math.min(Math.max(0, total), MAX_BUCKET);

export const undoLabel = (n: number): string =>
  `${n} ${n === 1 ? 'undo' : 'undos'}`;

export const wrongLabel = (n: number): string =>
  `${n} ${n === 1 ? 'wrong tap' : 'wrong taps'}`;

/** "2 undos · 3 wrong taps" */
export const scoreLabel = (s: Score): string =>
  `${undoLabel(s.undos)} · ${wrongLabel(s.wrong)}`;

/** Share text: two lines, no answers. Rendered with a Markdown line break. */
export const shareLines = (
  number: number,
  scores: readonly Score[]
): [string, string] => [
  `Shrink #${number} · ${scoreLabel(sumScores(scores))}`,
  LEVEL_NAMES.map((name, i) => {
    const s = scores[i] ?? { undos: 0, wrong: 0 };
    return `${name} ${s.undos}·${s.wrong}`;
  }).join(' · '),
];

// --- Words -------------------------------------------------------------------

export type Dictionary = ReadonlySet<string>;

/** Splits a packed list of equal-length words ("catdogfox") into words. */
export const unpack = (packed: string, length: number): string[] => {
  const out: string[] = [];
  for (let i = 0; i < packed.length; i += length) {
    out.push(packed.slice(i, i + length));
  }
  return out;
};

export const ONE_LETTER_WORDS = ['a', 'i'];

/** Word lengths (2+) the dictionary needs to play a puzzle of this length. */
export const neededLengths = (puzzleLength: number): number[] => {
  const out: number[] = [];
  for (let n = 2; n < puzzleLength; n++) out.push(n);
  return out;
};

export const removeAt = (word: string, index: number): string =>
  word.slice(0, index) + word.slice(index + 1);

/** Distinct valid words reachable by removing one letter. */
export const nextWords = (word: string, dict: Dictionary): string[] => {
  const out = new Set<string>();
  for (let i = 0; i < word.length; i++) {
    const next = removeAt(word, i);
    if (dict.has(next)) out.add(next);
  }
  return [...out];
};

export const isDeadEnd = (word: string, dict: Dictionary): boolean =>
  word.length > 1 && nextWords(word, dict).length === 0;

/** The current word after removing these original indexes, in order. */
export const wordAfter = (
  start: string,
  removed: readonly number[]
): string => {
  const gone = new Set(removed);
  let out = '';
  for (let i = 0; i < start.length; i++) if (!gone.has(i)) out += start[i];
  return out;
};

/** Every word along the way, starting with the puzzle word. */
export const trailOf = (
  start: string,
  removed: readonly number[]
): string[] => [
  start,
  ...removed.map((_, k) => wordAfter(start, removed.slice(0, k + 1))),
];

export const PATH_SEPARATOR = '>';

/** True if `path` is a full, valid shrink of `start` down to A or I. */
export const isValidSolution = (
  start: string,
  path: readonly string[],
  dict: Dictionary
): boolean => {
  if (path.length !== start.length || path[0] !== start) return false;
  for (let k = 1; k < path.length; k++) {
    const prev = path[k - 1];
    const cur = path[k];
    if (prev === undefined || cur === undefined) return false;
    if (cur.length !== prev.length - 1 || !dict.has(cur)) return false;
    let ok = false;
    for (let i = 0; i < prev.length && !ok; i++) {
      ok = removeAt(prev, i) === cur;
    }
    if (!ok) return false;
  }
  return true;
};
