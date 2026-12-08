// Versioned storage identifiers. Bump the version (v1 -> v2) if the stored
// shape ever changes incompatibly, so old data is simply ignored.
export const LOCAL_STORAGE_KEY = 'shrink-v1';

const REDIS_PREFIX = 'shrink:v1';

/** The puzzle day, as a UTC date string (YYYY-MM-DD). */
export const dayKey = (date: Date = new Date()): string =>
  date.toISOString().slice(0, 10);

/** Redis key for one user's progress on one day. */
export const progressRedisKey = (day: string, userId: string): string =>
  `${REDIS_PREFIX}:progress:${day}:${userId}`;

/** Redis key for a user's reset counter; bumping it tells clients to wipe local progress. */
export const resetEpochRedisKey = (userId: string): string =>
  `${REDIS_PREFIX}:reset-epoch:${userId}`;

export type SessionResponse = {
  type: 'session';
  day: string;
  resetEpoch: number;
};
