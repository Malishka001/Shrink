import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import type { Move } from '../useGame';

type TrayProps = {
  /** Only one letter is left: the word is solved. */
  solved: boolean;
  start: string;
  remaining: readonly number[];
  move: Move | null;
  disabled: boolean;
  deadEnd: boolean;
  onPluck: (slot: number) => void;
};

type TileVars = Record<'--slot' | '--off', string>;

const tileStyle = (slot: number, off: number): CSSProperties & TileVars => ({
  '--slot': String(slot),
  '--off': String(off),
});

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The type tray: one wooden block per remaining letter. */
export const Tray = ({
  solved,
  start,
  remaining,
  move,
  disabled,
  deadEnd,
  onPluck,
}: TrayProps) => {
  const tiles = useRef(new Map<number, HTMLButtonElement>());
  const off = (start.length - remaining.length) / 2;

  // Small one-off animations on existing blocks (no re-mount needed).
  useLayoutEffect(() => {
    if (!move || move.kind === 'pluck' || prefersReducedMotion()) return;
    const el = tiles.current.get(move.orig);
    if (!el) return;
    if (move.kind === 'nudge') {
      // Wrong tap: the block rattles in its slot and darkens for a moment.
      el.animate(
        [
          { transform: 'none', filter: 'none' },
          { transform: 'translate(-4px, -2px)', filter: 'brightness(0.82)' },
          { transform: 'translate(4px, 0)', filter: 'brightness(0.82)' },
          { transform: 'translate(-3px, 0)' },
          { transform: 'translate(2px, 0)' },
          { transform: 'none', filter: 'none' },
        ],
        { duration: 280, easing: 'ease-out' }
      );
    } else {
      // Undo: the block drops back into its slot.
      el.animate(
        [
          { transform: 'translateY(-26px)', opacity: 0 },
          { transform: 'translateY(-4px)', opacity: 1, offset: 0.7 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 200, easing: 'ease-out' }
      );
    }
  }, [move]);

  const railStyle: CSSProperties & Record<'--n', string> = {
    '--n': String(start.length),
  };

  return (
    <div className={`tray${solved ? ' solved' : ''}`}>
      <div
        className={`rail${deadEnd ? ' dead' : ''}`}
        style={railStyle}
        role="group"
        aria-label="Letters"
      >
        {remaining.map((orig, slot) => (
          <button
            key={orig}
            ref={(el) => {
              if (el) tiles.current.set(orig, el);
              else tiles.current.delete(orig);
            }}
            type="button"
            className="tile block"
            style={tileStyle(slot, off)}
            disabled={disabled}
            onClick={() => onPluck(slot)}
            aria-label={`Remove ${start[orig]?.toUpperCase()}`}
          >
            {start[orig]}
          </button>
        ))}
        {move?.kind === 'pluck' && (
          <span
            key={`leave-${move.id}`}
            className="tile block leaving"
            style={tileStyle(move.slot, move.off)}
            aria-hidden="true"
          >
            {move.letter}
          </span>
        )}
      </div>
    </div>
  );
};
