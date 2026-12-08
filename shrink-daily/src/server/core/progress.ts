import { redis } from '@devvit/web/server';
import {
  dayKey,
  progressRedisKey,
  resetEpochRedisKey,
} from '../../shared/progress';

export const getResetEpoch = async (userId: string): Promise<number> => {
  const value = await redis.get(resetEpochRedisKey(userId));
  return value ? parseInt(value, 10) : 0;
};

/**
 * Deletes the user's Redis progress for today and bumps their reset epoch so
 * the client clears its localStorage entry for today on next load.
 */
export const resetTodayProgress = async (userId: string): Promise<string> => {
  const day = dayKey();
  await redis.del(progressRedisKey(day, userId));
  await redis.incrBy(resetEpochRedisKey(userId), 1);
  return day;
};
