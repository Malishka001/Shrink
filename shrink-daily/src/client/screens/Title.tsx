import { Ornament } from '../components/Icons';
import { Wordmark } from '../components/Wordmark';

type TitleProps = {
  dateLine: string;
  ready: boolean;
  onPlay: () => void;
  onHowTo: () => void;
};

export const Title = ({ dateLine, ready, onPlay, onHowTo }: TitleProps) => (
  <main className="screen enter">
    <div className="center-stack">
      <Wordmark size={44} />
      <Ornament />
      <p className="meta" style={{ margin: '0 0 18px', fontSize: 14 }}>
        {dateLine}
      </p>
      <button
        type="button"
        className="btn btn-primary btn-wide"
        onClick={onPlay}
        disabled={!ready}
      >
        Play
      </button>
      <button type="button" className="btn btn-wide" onClick={onHowTo}>
        How to play
      </button>
    </div>
  </main>
);
