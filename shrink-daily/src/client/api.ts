import type {
  ProgressResponse,
  ShareResponse,
  StateResponse,
} from '../shared/api';
import type { DayProgress } from '../shared/progress';

export const fetchState = async (): Promise<StateResponse | null> => {
  try {
    const res = await fetch('/api/state');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data: StateResponse = await res.json();
    return data.type === 'state' ? data : null;
  } catch (err) {
    console.error('Failed to load state', err);
    return null;
  }
};

export const postProgress = async (
  progress: DayProgress
): Promise<ProgressResponse | null> => {
  try {
    const res = await fetch('/api/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(progress),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data: ProgressResponse = await res.json();
    return data.type === 'progress' ? data : null;
  } catch (err) {
    console.error('Failed to save progress', err);
    return null;
  }
};

/**
 * Sends progress to the server one request at a time, always the latest
 * copy, after a short debounce. `idle()` resolves once nothing is pending.
 */
export const createSaver = (onSaved: (res: ProgressResponse) => void) => {
  let pending: DayProgress | null = null;
  let inflight: Promise<void> | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const run = async (): Promise<void> => {
    while (pending) {
      const next = pending;
      pending = null;
      const res = await postProgress(next);
      if (res) onSaved(res);
    }
  };

  const flush = (): Promise<void> => {
    clearTimeout(timer);
    timer = undefined;
    if (!inflight) {
      inflight = run().finally(() => {
        inflight = null;
      });
    }
    return inflight;
  };

  return {
    queue(progress: DayProgress, delayMs: number) {
      pending = progress;
      clearTimeout(timer);
      timer = setTimeout(() => void flush(), delayMs);
    },
    async idle(): Promise<void> {
      while (pending || inflight || timer !== undefined) await flush();
    },
  };
};

export const postShare = async (): Promise<ShareResponse> => {
  try {
    const res = await fetch('/api/share', { method: 'POST' });
    const data: ShareResponse = await res.json();
    return data;
  } catch (err) {
    console.error('Failed to share', err);
    return {
      type: 'share',
      status: 'error',
      message: 'Could not post comment',
    };
  }
};
