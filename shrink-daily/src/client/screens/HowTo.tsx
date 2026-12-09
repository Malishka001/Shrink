import { useEffect, useState } from 'react';

type HowToProps = { onClose: () => void };

// SPRING → SPRIG → PRIG → PIG → PI → I: original indexes removed in order.
const EXAMPLE = 'spring';
const STEPS = [4, 0, 2, 5, 1];
const STEP_MS = 1100;
const FADE_AT_MS = 550;

/** A tiny looping example: one letter fades out each step. */
const Example = () => {
  const [step, setStep] = useState(0);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Hold longer on the full word and on the final I.
    const hold = step === 0 || step === STEPS.length ? 900 : 0;
    const fade =
      step < STEPS.length
        ? setTimeout(() => setFading(true), FADE_AT_MS + hold)
        : undefined;
    const next = setTimeout(() => {
      setFading(false);
      setStep((s) => (s + 1) % (STEPS.length + 1));
    }, STEP_MS + hold);
    return () => {
      clearTimeout(fade);
      clearTimeout(next);
    };
  }, [step]);

  const gone = STEPS.slice(0, step);
  const leaving = fading ? STEPS[step] : undefined;

  return (
    <div className="example" aria-hidden="true">
      {[...EXAMPLE].map((letter, i) => (
        <span
          key={i}
          className={`mini block${gone.includes(i) ? ' out' : ''}${i === leaving ? ' fading' : ''}`}
        >
          {letter}
        </span>
      ))}
    </div>
  );
};

export const HowTo = ({ onClose }: HowToProps) => (
  <div className="overlay" onClick={onClose}>
    <div
      className="sheet"
      role="dialog"
      aria-modal="true"
      aria-labelledby="howto-title"
      onClick={(e) => e.stopPropagation()}
    >
      <h2 id="howto-title">How to play</h2>
      <ol>
        <li>Tap a letter to remove it.</li>
        <li>What's left must be a real word.</li>
        <li>Keep going until only A or{' '}I is left.</li>
        <li>Stuck? Undo.</li>
        <li>Aim for zero undos and zero wrong taps.</li>
      </ol>
      <Example />
      <button type="button" className="btn btn-primary" onClick={onClose}>
        Got it
      </button>
    </div>
  </div>
);
