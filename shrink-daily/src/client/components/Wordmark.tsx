import type { CSSProperties } from 'react';

type WordmarkProps = { size: number };

/** "SHRINK" set in wooden blocks. */
export const Wordmark = ({ size }: WordmarkProps) => {
  const style: CSSProperties & Record<'--b', string> = { '--b': `${size}px` };
  return (
    <h1 className="wordmark set" style={style} aria-label="SHRINK">
      {[...'SHRINK'].map((letter, i) => (
        <span key={i} className="block" aria-hidden="true">
          {letter}
        </span>
      ))}
    </h1>
  );
};
