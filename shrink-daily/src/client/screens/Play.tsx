import { Fragment } from 'react';
import { LEVEL_INDEXES, LEVEL_NAMES, scoreLabel } from '../../shared/game';
import { CheckIcon, LockIcon, Seal } from '../components/Icons';
import { Tray } from '../components/Tray';
import type { Game } from '../useGame';

type PlayProps = {
  game: Game;
  onResult: () => void;
};

const pathsLabel = (found: number, total: number) =>
  `You found ${found} of ${total} ${total === 1 ? 'path' : 'paths'}`;

export const Play = ({ game, onResult }: PlayProps) => {
  const { level, puzzle, current, complete, deadEnd } = game;
  const nextLevel = LEVEL_INDEXES[level + 1];

  return (
    <>
      <nav className="levels" aria-label="Words">
        {LEVEL_INDEXES.map((l) => {
          const unlocked = game.isUnlocked(l);
          const word = game.progress.words[l];
          const p = game.puzzles[l];
          return (
            <button
              key={l}
              type="button"
              className="level"
              aria-current={l === level}
              disabled={!unlocked}
              onClick={() => game.goLevel(l)}
            >
              {LEVEL_NAMES[l]}
              <small>
                {!unlocked && <LockIcon />}
                {word.solved && <CheckIcon />}
                {word.solved ? 'Solved' : `${p.word.length} letters`}
              </small>
            </button>
          );
        })}
      </nav>

      <div className="stage">
        <section className="board" aria-label={`${LEVEL_NAMES[level]} word`}>
          <div className="toast-slot" aria-live="polite">
            {game.toast && (
              <div
                key={game.toast.id}
                className={`toast${game.toast.text === 'Shrunk' ? ' win' : ''}`}
              >
                {game.toast.text}
              </div>
            )}
          </div>
          <Tray
            solved={complete}
            start={puzzle.word}
            remaining={game.remaining}
            move={game.move}
            disabled={!game.dictReady || complete}
            deadEnd={deadEnd}
            onPluck={game.pluck}
          />
          <p className="trail" aria-label="Path so far">
            {game.trail.map((w, i) => (
              <Fragment key={i}>
                {i > 0 && (
                  <span className="sep" aria-hidden="true">
                    ›
                  </span>
                )}
                <span
                  className={i === game.trail.length - 1 ? 'now' : undefined}
                >
                  {w}
                </span>
              </Fragment>
            ))}
          </p>
        </section>

        {complete ? (
          <div className="panel">
            <Seal />
            {current.undos === 0 && current.wrong === 0 && (
              <p className="flawless">Flawless</p>
            )}
            <h2>Solved with {scoreLabel(current)}</h2>
            <p>{pathsLabel(current.found.length, puzzle.paths)}</p>
            <div className="actions">
              {nextLevel !== undefined ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => game.goLevel(nextLevel)}
                >
                  Next: {LEVEL_NAMES[nextLevel]}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={onResult}
                >
                  Today's result
                </button>
              )}
              {current.found.length < puzzle.paths && (
                <button
                  type="button"
                  className="btn"
                  onClick={game.anotherPath}
                >
                  Find another path
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="controls">
            {current.solved ? (
              <span className="count">
                Another path · {current.found.length} of {puzzle.paths} found
              </span>
            ) : (
              // Re-keyed on every change so the score gives a small pop.
              <span
                key={`${current.undos}-${current.wrong}`}
                className="count pop"
              >
                {scoreLabel(current)}
              </span>
            )}
            <button
              type="button"
              className={`btn${deadEnd ? ' btn-primary' : ''}`}
              onClick={game.undo}
              disabled={current.removed.length === 0}
            >
              Undo
            </button>
          </div>
        )}
      </div>
    </>
  );
};
