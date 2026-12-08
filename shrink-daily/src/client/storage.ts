import { LOCAL_STORAGE_KEY, type SessionResponse } from '../shared/progress';

// Shape stored under LOCAL_STORAGE_KEY ("shrink-v1").
// `days` maps a UTC day (YYYY-MM-DD) to that day's progress; the game will
// define the progress shape later, so it stays as `unknown` for now.
export type LocalStore = {
  resetEpoch: number;
  days: Record<string, unknown>;
};

const emptyStore = (): LocalStore => ({ resetEpoch: 0, days: {} });

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const readStore = (): LocalStore => {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return emptyStore();
    const parsed: unknown = JSON.parse(raw);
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
  return emptyStore();
};

export const writeStore = (store: LocalStore): void => {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(store));
  } catch (err) {
    console.error('Failed to write local progress', err);
  }
};

/**
 * Fetches the server's day and reset epoch. If a mod used "Reset my Shrink
 * progress" since this browser last synced, today's local entry is removed.
 */
export const syncWithServer = async (): Promise<SessionResponse | null> => {
  try {
    const res = await fetch('/api/session');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const session: SessionResponse = await res.json();
    const store = readStore();
    if (store.resetEpoch !== session.resetEpoch) {
      const { [session.day]: _removed, ...rest } = store.days;
      writeStore({ resetEpoch: session.resetEpoch, days: rest });
    }
    return session;
  } catch (err) {
    console.error('Failed to sync session', err);
    return null;
  }
};
