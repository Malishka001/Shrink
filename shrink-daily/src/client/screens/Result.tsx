import { useEffect, useState, type MouseEvent } from 'react';
import type { Crowd } from '../../shared/api';
import {
  LEVEL_INDEXES,
  LEVEL_NAMES,
  undoBucket,
  undoLabel,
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

const CrowdCharts = ({ crowd, mine }: CrowdChartsProps) => (
  <div className="charts">
    {LEVEL_INDEXES.map((l) => {
      const counts = crowd.distribution[l];
      const max = Math.max(1, ...counts);
      const myBucket = undoBucket(mine[l] ?? 0);
      return (
        <figure key={l} className="chart" style={{ margin: 0 }}>
          <figcaption>{LEVEL_NAMES[l]}</figcaption>
          <div className="bars">
            {counts.map((count, b) => {
              const pct = (count / max) * 100;
              const label = `${BUCKETS[b]} ${b === 1 ? 'undo' : 'undos'}: ${count} ${count === 1 ? 'player' : 'players'}${b === myBucket ? ' (you)' : ''}`;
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

type ResultProps = { game: Game; onBack: () => void };

export const Result = ({ game, onBack }: ResultProps) => {
  const now = useNow(15_000);
  const undos = game.progress.words.map((w) => w.undos);
  const total = undos.reduce((a, b) => a + b, 0);
  const { crowd } = game;

  return (
    <>
      <h1 className="result-title">Today: {undoLabel(total)}</h1>

      <div className="rows">
        {LEVEL_INDEXES.map((l) => {
          const w = game.progress.words[l];
          const p = game.puzzles[l];
          return (
            <div key={l} className="row">
              <span className="name">{LEVEL_NAMES[l]}</span>
              <span className="word">{p.word}</span>
              <span className="score">
                {undoLabel(w.undos)}
                <small>
                  {w.found.length} of {p.paths}{' '}
                  {p.paths === 1 ? 'path' : 'paths'}
                </small>
              </span>
            </div>
          );
        })}
      </div>

      {crowd && (
        <section aria-label="Today's crowd">
          <h2 className="section-title">Today's crowd</h2>
          <CrowdCharts crowd={crowd} mine={undos} />
          <div className="stats">
            <span>
              Players today <b>{crowd.players}</b>
            </span>
            {crowd.average !== null && (
              <span>
                Average <b>{crowd.average}</b> undos
              </span>
            )}
          </div>
          {crowd.betterThan !== null && (
            <p className="better">Better than {crowd.betterThan}% of players</p>
          )}
        </section>
      )}

      <div className="result-actions">
        {game.loggedIn && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={game.shared || game.sharing}
            onClick={(e: MouseEvent<HTMLButtonElement>) =>
              void game.share(e.nativeEvent)
            }
          >
            {game.shared ? 'Shared in comments' : 'Share in comments'}
          </button>
        )}
        <button type="button" className="btn" onClick={onBack}>
          Back to words
        </button>
      </div>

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
