import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { canRunAsUser } from '@devvit/web/client';
import type { Crowd, StateResponse } from '../shared/api';
import {
  dayKey,
  isDeadEnd,
  LEVEL_INDEXES,
  neededLengths,
  PATH_SEPARATOR,
  puzzleNumber,
  puzzlesFor,
  removeAt,
  shareLines,
  trailOf,
  wordAfter,
  type LevelIndex,
} from '../shared/game';
import {
  emptyDay,
  progressWeight,
  type DayProgress,
  type WordProgress,
} from '../shared/progress';
import { createSaver, fetchState, postShare } from './api';
import { loadWords } from './dictionary';
import { applyResetEpoch, loadLocalDay, saveLocalDay } from './storage';

/** The last thing that happened on the board, for animations. */
export type Move =
  | {
      kind: 'pluck';
      id: number;
      orig: number;
      slot: number;
      off: number;
      letter: string;
      /** This removal solved the word. */
      final: boolean;
    }
  | { kind: 'undo'; id: number; orig: number }
  | { kind: 'nudge'; id: number; orig: number };

export type Toast = { id: number; text: string };

export const TOASTS = {
  notAWord: 'Not a word',
  deadEnd: 'Dead end. Undo and try another letter.',
  shrunk: 'Shrunk',
} as const;

const lengthsFor = (day: string) => puzzlesFor(day).map((p) => p.word.length);

const isUnlocked = (progress: DayProgress, level: LevelIndex): boolean =>
  level === 0 || progress.words[level - 1]?.solved === true;

const firstOpenLevel = (progress: DayProgress): LevelIndex =>
  LEVEL_INDEXES.find((l) => !progress.words[l].solved) ?? 2;

const pickProgress = (
  local: DayProgress | null,
  server: DayProgress | null
): DayProgress | null => {
  if (!local) return server;
  if (!server) return local;
  return progressWeight(local) > progressWeight(server) ? local : server;
};

const initialDay = dayKey();

export const useGame = () => {
  const [day, setDay] = useState(initialDay);
  const [progress, setProgress] = useState<DayProgress>(
    () =>
      loadLocalDay(initialDay, lengthsFor(initialDay)) ?? emptyDay(initialDay)
  );
  const [level, setLevel] = useState<LevelIndex>(() =>
    firstOpenLevel(progress)
  );
  const [ready, setReady] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [shared, setShared] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [crowd, setCrowd] = useState<Crowd | null>(null);
  const [dict, setDict] = useState<{
    words: ReadonlySet<string>;
    upTo: number;
  } | null>(null);
  const [move, setMove] = useState<Move | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);

  const ids = useRef(0);
  /** Last wrong tap (level, position, letter), so a repeat counts once. */
  const lastWrong = useRef<string | null>(null);
  const nextId = () => ++ids.current;
  const showToast = useCallback((text: string) => {
    setToast({ id: ++ids.current, text });
  }, []);

  const puzzles = useMemo(() => puzzlesFor(day), [day]);
  const puzzle = puzzles[level];
  const current: WordProgress = progress.words[level];
  const word = wordAfter(puzzle.word, current.removed);
  const remaining = useMemo(
    () =>
      [...puzzle.word]
        .map((_, i) => i)
        .filter((i) => !current.removed.includes(i)),
    [puzzle.word, current.removed]
  );
  const dictReady = dict !== null && dict.upTo >= puzzle.word.length - 1;
  const complete = word.length === 1;
  const deadEnd = dictReady && isDeadEnd(word, dict.words);
  const allSolved = progress.words.every((w) => w.solved);

  // --- Loading -------------------------------------------------------------

  const lastSaved = useRef<DayProgress | null>(null);
  const solvedSent = useRef(0);

  const applyState = useCallback((state: StateResponse | null) => {
    const today = state?.day ?? dayKey();
    const lengths = lengthsFor(today);
    if (state?.loggedIn) applyResetEpoch(state.resetEpoch, today);
    const chosen =
      pickProgress(loadLocalDay(today, lengths), state?.progress ?? null) ??
      emptyDay(today);

    lastSaved.current = chosen;
    solvedSent.current = chosen.words.filter((w) => w.solved).length;
    saveLocalDay(chosen);
    setDay(today);
    setProgress(chosen);
    setLevel(firstOpenLevel(chosen));
    setLoggedIn(state?.loggedIn ?? false);
    setShared(state?.shared ?? false);
    setCrowd(state?.crowd ?? null);
    setMove(null);
    setReady(true);
  }, []);

  const load = useCallback(() => fetchState().then(applyState), [applyState]);

  useEffect(() => {
    void fetchState().then(applyState);
  }, [applyState]);

  // New words at 00:00 UTC: reload if the day rolls over while open.
  useEffect(() => {
    const timer = setInterval(() => {
      if (ready && dayKey() !== day) void load();
    }, 30_000);
    return () => clearInterval(timer);
  }, [ready, day, load]);

  // Word lists for the current level (lazy, one chunk per length), then
  // prefetch the next level's.
  useEffect(() => {
    let live = true;
    const length = puzzle.word.length;
    void loadWords(neededLengths(length)).then((words) => {
      if (live) setDict({ words, upTo: length - 1 });
      const next = puzzles[level + 1];
      if (next) void loadWords(neededLengths(next.word.length));
    });
    return () => {
      live = false;
    };
  }, [puzzle.word, puzzles, level]);

  // --- Saving ----------------------------------------------------------------

  const saver = useMemo(() => createSaver((res) => setCrowd(res.crowd)), []);

  useEffect(() => {
    if (!ready || lastSaved.current === progress) return;
    lastSaved.current = progress;
    saveLocalDay(progress);
    const solved = progress.words.filter((w) => w.solved).length;
    // Logged in: keep the server copy current. Logged out: only report solves
    // so they count in today's crowd.
    if (loggedIn || solved > solvedSent.current) {
      saver.queue(progress, solved > solvedSent.current ? 0 : 400);
    }
    solvedSent.current = Math.max(solvedSent.current, solved);
  }, [progress, ready, loggedIn, saver]);

  // --- Actions -----------------------------------------------------------------

  const updateWord = (next: WordProgress) => {
    setProgress((p) => {
      const words: DayProgress['words'] = [...p.words];
      words[level] = next;
      return { ...p, words };
    });
  };

  const pluck = (slot: number) => {
    if (!ready || !dict || !dictReady || complete) return;
    const orig = remaining[slot];
    if (orig === undefined) return;
    const next = removeAt(word, slot);
    if (!dict.words.has(next)) {
      setMove({ kind: 'nudge', id: nextId(), orig });
      showToast(TOASTS.notAWord);
      // Tapping the same bad letter again right away counts once. Only taps
      // before the first solve count toward the score.
      const key = `${level}:${current.removed.join(',')}:${orig}`;
      if (!current.solved && lastWrong.current !== key) {
        updateWord({ ...current, wrong: current.wrong + 1 });
      }
      lastWrong.current = key;
      return;
    }
    lastWrong.current = null;
    const removed = [...current.removed, orig];
    setMove({
      kind: 'pluck',
      id: nextId(),
      orig,
      slot,
      off: (puzzle.word.length - remaining.length) / 2,
      letter: word[slot] ?? '',
      final: next.length === 1,
    });
    if (next.length === 1) {
      const path = trailOf(puzzle.word, removed).join(PATH_SEPARATOR);
      const found = current.found.includes(path)
        ? current.found
        : [...current.found, path];
      updateWord({ ...current, removed, solved: true, found });
      showToast(TOASTS.shrunk);
    } else {
      updateWord({ ...current, removed });
      if (isDeadEnd(next, dict.words)) showToast(TOASTS.deadEnd);
    }
  };

  const undo = () => {
    const orig = current.removed[current.removed.length - 1];
    if (orig === undefined || complete) return;
    lastWrong.current = null;
    setMove({ kind: 'undo', id: nextId(), orig });
    updateWord({
      ...current,
      removed: current.removed.slice(0, -1),
      // Only undos before the first solve count toward the score.
      undos: current.solved ? current.undos : current.undos + 1,
    });
  };

  const anotherPath = () => {
    lastWrong.current = null;
    setMove(null);
    updateWord({ ...current, removed: [] });
  };

  const goLevel = (l: LevelIndex) => {
    if (!isUnlocked(progress, l)) return;
    lastWrong.current = null;
    setMove(null);
    setToast(null);
    setLevel(l);
  };

  const copyResult = async () => {
    const text = shareLines(puzzleNumber(day), progress.words).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      showToast('Copied');
    } catch {
      showToast('Could not copy');
    }
  };

  const share = async (event: MouseEvent) => {
    if (sharing || shared) return;
    const allowed = await canRunAsUser(event).catch(() => false);
    if (!allowed) {
      showToast('Allow commenting to share');
      return;
    }
    setSharing(true);
    await saver.idle();
    const res = await postShare();
    setSharing(false);
    if (res.status === 'error') {
      showToast(res.message);
      return;
    }
    setShared(true);
    showToast('Shared in comments');
  };

  return {
    day,
    ready,
    loggedIn,
    progress,
    puzzles,
    level,
    puzzle,
    current,
    word,
    remaining,
    complete,
    deadEnd,
    allSolved,
    dictReady,
    crowd,
    shared,
    sharing,
    move,
    toast,
    trail: trailOf(puzzle.word, current.removed),
    isUnlocked: (l: LevelIndex) => isUnlocked(progress, l),
    clearToast: () => setToast(null),
    copyResult,
    reload: load,
    pluck,
    undo,
    anotherPath,
    goLevel,
    share,
  };
};

export type Game = ReturnType<typeof useGame>;
