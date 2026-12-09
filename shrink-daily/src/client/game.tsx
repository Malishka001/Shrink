import './index.css';

import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { dayLabel, puzzleNumber } from '../shared/game';
import { HowTo } from './screens/HowTo';
import { Play } from './screens/Play';
import { Result } from './screens/Result';
import { Title } from './screens/Title';
import { TopBar } from './screens/TopBar';
import { useGame } from './useGame';

type Screen = 'title' | 'play' | 'result';

export const App = () => {
  const game = useGame();
  const [screen, setScreenState] = useState<Screen>('title');
  const [howTo, setHowTo] = useState(false);
  const dateLine = `#${puzzleNumber(game.day)} · ${dayLabel(game.day)}`;

  const setScreen = (next: Screen) => {
    game.clearToast();
    setScreenState(next);
    window.scrollTo(0, 0);
  };

  return (
    <>
      {screen === 'title' ? (
        <Title
          dateLine={dateLine}
          ready={game.ready}
          onPlay={() => setScreen(game.allSolved ? 'result' : 'play')}
          onHowTo={() => setHowTo(true)}
        />
      ) : (
        <main className="screen">
          <TopBar
            dateLine={dateLine}
            onHome={() => setScreen('title')}
            onHowTo={() => setHowTo(true)}
          />
          {screen === 'result' && game.allSolved ? (
            <Result game={game} onBack={() => setScreen('play')} />
          ) : (
            <Play game={game} onResult={() => setScreen('result')} />
          )}
        </main>
      )}
      {howTo && <HowTo onClose={() => setHowTo(false)} />}
    </>
  );
};

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}
