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
  const trayRef = useRef<HTMLDivElement>(null);
  const off = (start.length - remaining.length) / 2;

  // Small one-off animations on existing blocks (no re-mount needed).
  useLayoutEffect(() => {
    if (!move || move.kind === 'pluck' || prefersReducedMotion()) return;
    const el = tiles.current.get(move.orig);
    if (!el) return;
    if (move.kind === 'nudge') {
      // Wrong tap: the block rattles with a flash of red ink, and the whole
      // tray gives a small jolt.
      trayRef.current?.animate(
        [
          { transform: 'none' },
          { transform: 'translateX(-3px)' },
          { transform: 'translateX(3px)' },
          { transform: 'translateX(-1px)' },
          { transform: 'none' },
        ],
        { duration: 220, easing: 'ease-out' }
      );
      el.animate(
        [
          { transform: 'none', filter: 'none' },
          {
            transform: 'translate(-5px, -3px) scale(1.06)',
            filter: 'sepia(1) saturate(3.5) hue-rotate(-28deg) brightness(0.8)',
          },
          {
            transform: 'translate(5px, 0)',
            filter: 'sepia(1) saturate(3.5) hue-rotate(-28deg) brightness(0.8)',
          },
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
    <div ref={trayRef} className={`tray${solved ? ' solved' : ''}`}>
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
        {move?.kind === 'pluck' && (
          <Burst
            key={`burst-${move.id}`}
            seed={move.id}
            big={move.final}
            style={tileStyle(move.slot, move.off)}
          />
        )}
      </div>
    </div>
  );
};

type BurstProps = {
  seed: number;
  /** The solving move: more, brighter sparks. */
  big: boolean;
  style: CSSProperties;
};

/** Wood chips flying off a plucked block (brass sparks when it solves). */
const Burst = ({ seed, big, style }: BurstProps) => {
  const count = big ? 16 : 7;
  const pieces = Array.from({ length: count }, (_, i) => {
    // Cheap deterministic jitter per piece.
    const r = Math.sin(seed * 97.3 + i * 12.9898) * 43758.5453;
    const j = r - Math.floor(r);
    const angle = (i / count) * Math.PI * 2 + j * 0.8;
    const dist = (big ? 46 : 26) + j * (big ? 34 : 18);
    const vars: CSSProperties & Record<'--dx' | '--dy' | '--r', string> = {
      '--dx': `${Math.cos(angle) * dist}px`,
      '--dy': `${Math.sin(angle) * dist - (big ? 10 : 14)}px`,
      '--r': `${Math.round((j - 0.5) * 540)}deg`,
    };
    return <i key={i} style={vars} />;
  });
  return (
    <span
      className={`burst${big ? ' big' : ''}`}
      style={style}
      aria-hidden="true"
    >
      {pieces}
    </span>
  );
};
