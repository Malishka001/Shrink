import { HelpIcon } from '../components/Icons';

type TopBarProps = {
  dateLine: string;
  onHome: () => void;
  onHowTo: () => void;
};

export const TopBar = ({ dateLine, onHome, onHowTo }: TopBarProps) => (
  <header className="topbar">
    <button type="button" className="wordmark-text" onClick={onHome}>
      SHRINK
    </button>
    <span className="meta">{dateLine}</span>
    <button
      type="button"
      className="icon-btn"
      onClick={onHowTo}
      aria-label="How to play"
    >
      <HelpIcon />
    </button>
  </header>
);
