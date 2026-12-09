type HowToProps = { onClose: () => void };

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
        <li>Take out one letter at a time.</li>
        <li>
          What's left must still be a real word, letters in the same order.
        </li>
        <li>Keep going until one letter is left: A or{'\u00a0'}I.</li>
        <li>Stuck? Undo and try another letter.</li>
        <li>Three words a day. Each one is longer.</li>
      </ol>
      <button type="button" className="btn btn-primary" onClick={onClose}>
        Got it
      </button>
    </div>
  </div>
);
