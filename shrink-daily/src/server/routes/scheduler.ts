import { Hono } from 'hono';
import { redis } from '@devvit/web/server';
import { dayKey, puzzleNumber } from '../../shared/game';
import { redisKeys } from '../../shared/progress';
import { createPost } from '../core/post';

export const scheduler = new Hono();

// Runs at 00:00 UTC (see devvit.json) and posts the new day's puzzle.
scheduler.post('/daily-post', async (c) => {
  const day = dayKey();
  const guard = redisKeys.dailyPost(day);
  // A retried run must not post twice for the same day.
  const runs = await redis.incrBy(guard, 1);
  await redis.expire(guard, 60 * 60 * 48);
  if (runs > 1) return c.json({ status: 'skipped' }, 200);

  try {
    const post = await createPost(
      `Shrink #${puzzleNumber(day)} – today's words`
    );
    console.log(`Daily post ${post.id} created for ${day}`);
    return c.json({ status: 'ok' }, 200);
  } catch (error) {
    await redis.del(guard);
    console.error(`Daily post failed: ${error}`);
    return c.json({ status: 'error' }, 500);
  }
});
