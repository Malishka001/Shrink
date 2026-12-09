import {
  LOCAL_STORAGE_KEY,
  parseDayProgress,
  type DayProgress,
} from '../shared/progress';

// Shape stored under LOCAL_STORAGE_KEY ("shrink-v1").
type LocalStore = {
  /** Last reset epoch seen from the server (see "Reset my Shrink progress"). */
  resetEpoch: number;
  /** Day (YYYY-MM-DD) -> DayProgress. Only the last few days are kept. */
  days: Record<string, unknown>;
};

const KEEP_DAYS = 3;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const readStore = (): LocalStore => {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (
      isRecord(parsed) &&
      typeof parsed.resetEpoch === 'number' &&
      isRecord(parsed.days)
    ) {
      return { resetEpoch: parsed.resetEpoch, days: parsed.days };
    }
  } catch (err) {
    console.error('Failed to read local progress', err);
  }
  return { resetEpoch: 0, days: {} };
};

const writeStore = (store: LocalStore): void => {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(store));
  } catch (err) {
    console.error('Failed to write local progress', err);
  }
};

export const loadLocalDay = (
  day: string,
  lengths: readonly number[]
): DayProgress | null => parseDayProgress(readStore().days[day], lengths);

export const saveLocalDay = (progress: DayProgress): void => {
  const store = readStore();
  const days: Record<string, unknown> = { [progress.day]: progress };
  // Keep the most recent few days only.
  Object.keys(store.days)
    .filter((d) => d !== progress.day)
    .sort()
    .slice(-(KEEP_DAYS - 1))
    .forEach((d) => {
      days[d] = store.days[d];
    });
  writeStore({ resetEpoch: store.resetEpoch, days });
};

/**
 * If a mod used "Reset my Shrink progress" since this browser last synced,
 * removes the local entry for that day. Returns true if anything was cleared.
 */
export const applyResetEpoch = (resetEpoch: number, day: string): boolean => {
  const store = readStore();
  if (store.resetEpoch === resetEpoch) return false;
  const { [day]: _cleared, ...rest } = store.days;
  writeStore({ resetEpoch, days: rest });
  return true;
};
