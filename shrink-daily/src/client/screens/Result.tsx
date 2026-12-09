import { useEffect, useState, type MouseEvent as ReactMouseEvent } from 'react';
import type { Crowd } from '../../shared/api';
import {
  LEVEL_INDEXES,
  LEVEL_NAMES,
  scoreBucket,
  scoreLabel,
  scoreTotal,
  sumScores,
} from '../../shared/game';
import type { Game } from '../useGame';

const BUCKETS = ['0', '1', '2', '3', '4', '5+'];

const untilNextDay = (now: number): string => {
  const next = new Date(now);
  next.setUTCHours(24, 0, 0, 0);
  const mins = Math.max(1, Math.floor((next.getTime() - now) / 60_000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

const useNow = (intervalMs: number) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
};

type CrowdChartsProps = { crowd: Crowd; mine: readonly number[] };

export const CrowdCharts = ({ crowd, mine }: CrowdChartsProps) => (
  <div className="charts">
    {LEVEL_INDEXES.map((l) => {
      const counts = crowd.distribution[l];
      const max = Math.max(1, ...counts);
      const myBucket = scoreBucket(mine[l] ?? 0);
      return (
        <figure key={l} className="chart" style={{ margin: 0 }}>
          <figcaption>{LEVEL_NAMES[l]}</figcaption>
          <div className="bars">
            {counts.map((count, b) => {
              const pct = (count / max) * 100;
              const label = `${BUCKETS[b]} (undos + wrong taps): ${count} ${count === 1 ? 'player' : 'players'}${b === myBucket ? ' (you)' : ''}`;
              return (
                <div
                  key={b}
                  className={`bar${b === myBucket ? ' mine' : ''}`}
                  title={label}
                  role="img"
                  aria-label={label}
                >
                  <span className="fill" style={{ height: `${pct}%` }} />
                </div>
              );
            })}
          </div>
          <div className="axis" aria-hidden="true">
            {BUCKETS.map((b, i) => (
              <span key={b} className={i === myBucket ? 'mine' : undefined}>
                {b}
              </span>
            ))}
          </div>
        </figure>
      );
    })}
  </div>
);

type ResultProps = {
  game: Game;
  onBack: () => void;
  onCrowd: (event: MouseEvent) => void;
};

/** The day's result, compact enough for an inline post (360×512). */
export const Result = ({ game, onBack, onCrowd }: ResultProps) => {
  const now = useNow(15_000);
  const day = sumScores(game.progress.words);

  return (
    <>
      <h1 className="result-title">Today: {scoreLabel(day)}</h1>

      <div className="rows">
        {LEVEL_INDEXES.map((l) => {
          const w = game.progress.words[l];
          return (
            <div key={l} className="row">
              <span className="name">{LEVEL_NAMES[l]}</span>
              <span className="score">
                {w.undos} · {w.wrong}
              </span>
            </div>
          );
        })}
      </div>
      <p className="row-key">undos · wrong taps</p>

      <div className={`result-actions${game.loggedIn ? ' two' : ''}`}>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => void game.copyResult()}
        >
          Copy result
        </button>
        {game.loggedIn && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={game.shared || game.sharing}
            onClick={(e: ReactMouseEvent<HTMLButtonElement>) =>
              void game.share(e.nativeEvent)
            }
          >
            {game.shared ? 'Shared' : 'Share in comments'}
          </button>
        )}
      </div>
      <button
        type="button"
        className="btn btn-wide-full"
        onClick={(e: ReactMouseEvent<HTMLButtonElement>) =>
          onCrowd(e.nativeEvent)
        }
      >
        See today's crowd
      </button>
      <button type="button" className="btn btn-quiet" onClick={onBack}>
        Back to words
      </button>

      <p className="countdown">Next words in {untilNextDay(now)}</p>

      <div className="toast-fixed" aria-live="polite">
        {game.toast && (
          <div key={game.toast.id} className="toast">
            {game.toast.text}
          </div>
        )}
      </div>
    </>
  );
};

type CrowdScreenProps = { game: Game; onBack: () => void };

/** Today's crowd: full per-word charts. Opened in the expanded view. */
export const CrowdScreen = ({ game, onBack }: CrowdScreenProps) => {
  const { crowd } = game;
  const totals = game.progress.words.map(scoreTotal);
  return (
    <>
      <h1 className="result-title">Today's crowd</h1>
      {crowd ? (
        <section aria-label="Today's crowd">
          <CrowdCharts crowd={crowd} mine={totals} />
          <div className="stats">
            <span>
              Players today <b>{crowd.players}</b>
            </span>
            {crowd.average !== null && (
              <span>
                Average total <b>{crowd.average}</b>
              </span>
            )}
          </div>
          {crowd.betterThan !== null && (
            <p className="better">Better than {crowd.betterThan}% of players</p>
          )}
        </section>
      ) : (
        <p className="countdown">No crowd data yet.</p>
      )}
      <div className="result-actions">
        <button type="button" className="btn" onClick={onBack}>
          Back to result
        </button>
      </div>
    </>
  );
};
