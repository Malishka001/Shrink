import type { DayProgress } from './progress';

export type Crowd = {
  /** Players who finished all three words today. */
  players: number;
  /** Average day total among those players, or null if nobody finished. */
  average: number | null;
  /** Percent of finishers with more undos than you, or null if not applicable. */
  betterThan: number | null;
  /** Per word: player counts for 0, 1, 2, 3, 4 and 5+ undos. */
  distribution: [number[], number[], number[]];
};

export type StateResponse = {
  type: 'state';
  day: string;
  resetEpoch: number;
  loggedIn: boolean;
  /** Saved progress for a logged-in user, if any. */
  progress: DayProgress | null;
  /** Whether today's result was already shared to comments. */
  shared: boolean;
  crowd: Crowd;
};

export type ProgressResponse = {
  type: 'progress';
  crowd: Crowd;
};

export type ShareResponse =
  | { type: 'share'; status: 'posted' | 'already' }
  | { type: 'share'; status: 'error'; message: string };

export type ErrorResponse = {
  type: 'error';
  message: string;
};
