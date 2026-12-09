import type { MouseEvent } from 'react';
import { ExpandIcon, HelpIcon } from '../components/Icons';

type TopBarProps = {
  dateLine: string;
  onHome: () => void;
  onHowTo: () => void;
  /** Shown only in the inline (feed) view: opens the game full screen. */
  onExpand: ((event: MouseEvent<HTMLButtonElement>) => void) | null;
};

export const TopBar = ({
  dateLine,
  onHome,
  onHowTo,
  onExpand,
}: TopBarProps) => (
  <header className="topbar">
    <button type="button" className="wordmark-text" onClick={onHome}>
      SHRINK
    </button>
    <span className="meta">{dateLine}</span>
    <span className="topbar-actions">
      <button
        type="button"
        className="icon-btn"
        onClick={onHowTo}
        aria-label="How to play"
      >
        <HelpIcon />
      </button>
      {onExpand && (
        <button
          type="button"
          className="icon-btn"
          onClick={onExpand}
          aria-label="Expand to full screen"
        >
          <ExpandIcon />
        </button>
      )}
    </span>
  </header>
);
