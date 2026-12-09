import { context, reddit, redis } from '@devvit/web/server';
import type { Crowd, ShareResponse } from '../../shared/api';
import {
  dayKey,
  isValidSolution,
  LEVEL_INDEXES,
  MAX_BUCKET,
  PATH_SEPARATOR,
  puzzleNumber,
  puzzlesFor,
  shareLines,
  scoreBucket,
  scoreTotal,
  shiftDay,
  sumScores,
  type Score,
} from '../../shared/game';
import { redisKeys, type DayProgress } from '../../shared/progress';
import { getDictionary } from './dictionary';

const DAY_KEY_TTL_SECONDS = 60 * 60 * 24 * 4;

/** Who this request counts as in today's stats: the user, or a logged-out visitor id. */
export const playerId = (): string | null =>
  context.userId ?? context.loid ?? null;

export const getResetEpoch = async (userId: string): Promise<number> => {
  const value = await redis.get(redisKeys.resetEpoch(userId));
  return value ? parseInt(value, 10) : 0;
};

export const getSavedProgress = async (
  day: string,
  userId: string
): Promise<string | undefined> => redis.get(redisKeys.progress(day, userId));

const toCount = (value: string | undefined): number => {
  const n = value ? parseInt(value, 10) : 0;
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/** A recorded word score, stored as "undos:wrong". */
const encodeScore = (s: Score): string => `${s.undos}:${s.wrong}`;
const decodeScore = (value: string | undefined): Score => {
  const [undos, wrong] = (value ?? '').split(':');
  return { undos: toCount(undos), wrong: toCount(wrong) };
};

/** The three recorded word scores, or null unless all three are done. */
const recordedScores = (record: Record<string, string>): Score[] | null =>
  record.done === '1'
    ? LEVEL_INDEXES.map((l) => decodeScore(record[String(l)]))
    : null;

/** Day total (undos + wrong taps), or null unless all three are done. */
const recordedTotal = (record: Record<string, string>): number | null => {
  const scores = recordedScores(record);
  return scores ? scoreTotal(sumScores(scores)) : null;
};

export const getRecord = async (
  day: string,
  player: string
): Promise<Record<string, string>> =>
  redis.hGetAll(redisKeys.record(day, player));

export const getCrowd = async (
  day: string,
  player: string | null
): Promise<Crowd> => {
  const [dists, totals, record] = await Promise.all([
    Promise.all(
      LEVEL_INDEXES.map((l) => redis.hGetAll(redisKeys.distribution(day, l)))
    ),
    redis.hGetAll(redisKeys.totals(day)),
    player ? getRecord(day, player) : null,
  ]);
  const bars = (hash: Record<string, string> | undefined): number[] =>
    Array.from({ length: MAX_BUCKET + 1 }, (_, b) =>
      toCount(hash?.[String(b)])
    );

  let players = 0;
  let sum = 0;
  const counts: [number, number][] = [];
  for (const [total, value] of Object.entries(totals)) {
    const t = parseInt(total, 10);
    const c = toCount(value);
    if (!Number.isFinite(t) || c === 0) continue;
    counts.push([t, c]);
    players += c;
    sum += t * c;
  }

  const mine = record ? recordedTotal(record) : null;
  let betterThan: number | null = null;
  if (mine !== null && players > 1) {
    const worse = counts
      .filter(([t]) => t > mine)
      .reduce((a, [, c]) => a + c, 0);
    betterThan = Math.round((100 * worse) / (players - 1));
  }

  return {
    players,
    average: players > 0 ? Math.round((sum / players) * 10) / 10 : null,
    betterThan,
    distribution: [bars(dists[0]), bars(dists[1]), bars(dists[2])],
  };
};

const touch = (key: string) => redis.expire(key, DAY_KEY_TTL_SECONDS);

/**
 * Keeps only solved paths that check out against the dictionary. Returns null
 * if a word claims to be solved but none of its paths are valid.
 */
export const verifyProgress = (progress: DayProgress): DayProgress | null => {
  const puzzles = puzzlesFor(progress.day);
  const dict = getDictionary();
  const words = progress.words.map((w, level) => {
    const start = puzzles[level]?.word ?? '';
    const found = w.found.filter((p) =>
      isValidSolution(start, p.split(PATH_SEPARATOR), dict)
    );
    return { ...w, found };
  });
  const [a, b, c] = words;
  if (!a || !b || !c) return null;
  if (words.some((w) => w.solved && w.found.length === 0)) return null;
  return { day: progress.day, words: [a, b, c] };
};

const updateStreak = async (day: string, userId: string): Promise<void> => {
  const key = redisKeys.streak(userId);
  const streak = await redis.hGetAll(key);
  if (streak.last === day) return;
  const count =
    streak.last === shiftDay(day, -1) ? toCount(streak.count) + 1 : 1;
  await redis.hSet(key, { last: day, count: String(count) });

  const { username, subredditName } = context;
  if (!username) return;
  try {
    await reddit.setUserFlair({
      subredditName,
      username,
      text: `Shrink streak: ${count}`,
    });
  } catch (error) {
    // Flair is a bonus; the app may lack flair permission in this subreddit.
    console.warn(`Could not set streak flair: ${error}`);
  }
};

/** Saves progress (logged in) and records first solves for today's stats. */
export const saveProgress = async (progress: DayProgress): Promise<void> => {
  const { day } = progress;
  const { userId } = context;
  if (userId) {
    const key = redisKeys.progress(day, userId);
    await redis.set(key, JSON.stringify(progress));
    await touch(key);
  }

  const player = playerId();
  if (!player) return;
  const recordKey = redisKeys.record(day, player);
  for (const level of LEVEL_INDEXES) {
    const word = progress.words[level];
    if (!word.solved) break;
    // First write wins: later undos, wrong taps or extra paths never change the score.
    const added = await redis.hSetNX(
      recordKey,
      String(level),
      encodeScore(word)
    );
    if (added) {
      const distKey = redisKeys.distribution(day, level);
      await redis.hIncrBy(distKey, String(scoreBucket(scoreTotal(word))), 1);
      await touch(distKey);
    }
  }
  await touch(recordKey);

  const record = await getRecord(day, player);
  const allSolved = LEVEL_INDEXES.every((l) => record[String(l)] !== undefined);
  if (!allSolved || !(await redis.hSetNX(recordKey, 'done', '1'))) return;

  const total = recordedTotal({ ...record, done: '1' }) ?? 0;
  const totalsKey = redisKeys.totals(day);
  await redis.hIncrBy(totalsKey, String(total), 1);
  await touch(totalsKey);
  if (userId) await updateStreak(day, userId);
};

/**
 * Clears a user's progress and stats entry for today, and bumps their reset
 * epoch so the client clears its localStorage copy for today on next load.
 */
export const resetTodayProgress = async (userId: string): Promise<string> => {
  const day = dayKey();
  const recordKey = redisKeys.record(day, userId);
  const record = await redis.hGetAll(recordKey);

  for (const level of LEVEL_INDEXES) {
    const value = record[String(level)];
    if (value === undefined) continue;
    await redis.hIncrBy(
      redisKeys.distribution(day, level),
      String(scoreBucket(scoreTotal(decodeScore(value)))),
      -1
    );
  }
  const total = recordedTotal(record);
  if (total !== null) {
    await redis.hIncrBy(redisKeys.totals(day), String(total), -1);
  }

  await redis.del(redisKeys.progress(day, userId), recordKey);
  await redis.incrBy(redisKeys.resetEpoch(userId), 1);
  return day;
};

/** Posts the day's share line as a comment from the user. */
export const shareToComments = async (): Promise<ShareResponse> => {
  const { userId, postId } = context;
  if (!userId || !postId) {
    return { type: 'share', status: 'error', message: 'Log in to share' };
  }
  const day = dayKey();
  const recordKey = redisKeys.record(day, userId);
  const record = await redis.hGetAll(recordKey);
  const scores = recordedScores(record);
  if (!scores) {
    return {
      type: 'share',
      status: 'error',
      message: 'Finish all three first',
    };
  }
  if (!(await redis.hSetNX(recordKey, 'shared', '1'))) {
    return { type: 'share', status: 'already' };
  }

  // Two trailing spaces make a Markdown line break.
  const text = shareLines(puzzleNumber(day), scores).join('  \n');
  try {
    await reddit.submitComment({ id: postId, text, runAs: 'USER' });
    return { type: 'share', status: 'posted' };
  } catch (error) {
    await redis.hDel(recordKey, ['shared']);
    console.error(`Share failed: ${error}`);
    return {
      type: 'share',
      status: 'error',
      message: 'Could not post comment',
    };
  }
};
