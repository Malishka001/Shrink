import { Hono } from 'hono';
import { context } from '@devvit/web/server';
import type {
  ErrorResponse,
  ProgressResponse,
  ShareResponse,
  StateResponse,
} from '../../shared/api';
import { dayKey, puzzlesFor } from '../../shared/game';
import { parseDayProgress } from '../../shared/progress';
import {
  getCrowd,
  getRecord,
  getResetEpoch,
  getSavedProgress,
  playerId,
  saveProgress,
  shareToComments,
  verifyProgress,
} from '../core/progress';

export const api = new Hono();

const lengthsFor = (day: string) => puzzlesFor(day).map((p) => p.word.length);

const parseJson = (text: string | undefined): unknown => {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

api.get('/state', async (c) => {
  const day = dayKey();
  const { userId } = context;
  const player = playerId();
  try {
    const [resetEpoch, saved, crowd, record] = await Promise.all([
      userId ? getResetEpoch(userId) : Promise.resolve(0),
      userId ? getSavedProgress(day, userId) : Promise.resolve(undefined),
      getCrowd(day, player),
      userId ? getRecord(day, userId) : Promise.resolve({}),
    ]);
    return c.json<StateResponse>({
      type: 'state',
      day,
      resetEpoch,
      loggedIn: Boolean(userId),
      progress: parseDayProgress(parseJson(saved), lengthsFor(day)),
      shared: 'shared' in record,
      crowd,
    });
  } catch (error) {
    console.error(`State error: ${error}`);
    return c.json<ErrorResponse>(
      { type: 'error', message: 'Could not load state' },
      500
    );
  }
});

api.post('/progress', async (c) => {
  const day = dayKey();
  const body: unknown = await c.req.json().catch(() => null);
  const parsed = parseDayProgress(body, lengthsFor(day));
  const progress = parsed && parsed.day === day ? verifyProgress(parsed) : null;
  if (!progress) {
    return c.json<ErrorResponse>(
      { type: 'error', message: 'Invalid progress' },
      400
    );
  }
  try {
    await saveProgress(progress);
    return c.json<ProgressResponse>({
      type: 'progress',
      crowd: await getCrowd(day, playerId()),
    });
  } catch (error) {
    console.error(`Progress error: ${error}`);
    return c.json<ErrorResponse>(
      { type: 'error', message: 'Could not save progress' },
      500
    );
  }
});

api.post('/share', async (c) => {
  const result = await shareToComments();
  return c.json<ShareResponse>(result, result.status === 'error' ? 400 : 200);
});
