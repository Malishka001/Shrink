import { ONE_LETTER_WORDS, unpack } from '../shared/game';

type WordModule = { WORDS: string };

// One lazily loaded chunk per word length.
const LOADERS: Record<number, () => Promise<WordModule>> = {
  2: () => import('../shared/data/words-2'),
  3: () => import('../shared/data/words-3'),
  4: () => import('../shared/data/words-4'),
  5: () => import('../shared/data/words-5'),
  6: () => import('../shared/data/words-6'),
  7: () => import('../shared/data/words-7'),
};

const words = new Set<string>(ONE_LETTER_WORDS);
const loaded = new Map<number, Promise<void>>();

const loadLength = (length: number): Promise<void> => {
  const existing = loaded.get(length);
  if (existing) return existing;
  const loader = LOADERS[length];
  const promise = loader
    ? loader().then(({ WORDS }) => {
        for (const w of unpack(WORDS, length)) words.add(w);
      })
    : Promise.resolve();
  loaded.set(length, promise);
  // Allow a retry if the chunk failed to load.
  promise.catch(() => loaded.delete(length));
  return promise;
};

/** Loads the given word lengths and resolves to a snapshot of the dictionary. */
export const loadWords = async (
  lengths: readonly number[]
): Promise<ReadonlySet<string>> => {
  await Promise.all(lengths.map(loadLength));
  return new Set(words);
};
