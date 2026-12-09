import './index.css';

import {
  addWebViewModeListener,
  getWebViewMode,
  removeWebViewModeListener,
  requestExpandedMode,
  type WebViewMode,
} from '@devvit/web/client';
import { StrictMode, useEffect, useState, type MouseEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { dayLabel, puzzleNumber } from '../shared/game';
import { ExpandIcon } from './components/Icons';
import { HowTo } from './screens/HowTo';
import { Play } from './screens/Play';
import { CrowdScreen, Result } from './screens/Result';
import { Title } from './screens/Title';
import { TopBar } from './screens/TopBar';
import { useGame } from './useGame';

type Screen = 'title' | 'play' | 'result' | 'crowd';

const currentMode = (): WebViewMode => {
  try {
    return getWebViewMode();
  } catch {
    return 'expanded';
  }
};

// The "crowd" entrypoint (crowd.html) opens straight onto today's crowd.
const startScreen: Screen =
  document.body.dataset.view === 'crowd' ? 'crowd' : 'title';

export const App = () => {
  const game = useGame();
  const { reload } = game;
  const [screen, setScreenState] = useState<Screen>(startScreen);
  const [howTo, setHowTo] = useState(false);
  const [mode, setMode] = useState<WebViewMode>(currentMode);
  const dateLine = `#${puzzleNumber(game.day)} · ${dayLabel(game.day)}`;
  const inline = mode === 'inline';

  // Back in the feed after playing full screen: pick up that progress.
  useEffect(() => {
    const onMode = (next: WebViewMode) => {
      setMode(next);
      if (next === 'inline') void reload();
    };
    addWebViewModeListener(onMode);
    return () => removeWebViewModeListener(onMode);
  }, [reload]);

  const setScreen = (next: Screen) => {
    game.clearToast();
    setScreenState(next);
    window.scrollTo(0, 0);
  };

  const expand = (e: MouseEvent<HTMLButtonElement>) =>
    requestExpandedMode(e.nativeEvent, 'game');

  const openCrowd = (e: globalThis.MouseEvent) => {
    if (inline) requestExpandedMode(e, 'crowd');
    else setScreen('crowd');
  };

  return (
    <>
      {screen === 'title' ? (
        <>
          {inline && (
            <button
              type="button"
              className="icon-btn corner"
              onClick={expand}
              aria-label="Expand to full screen"
            >
              <ExpandIcon />
            </button>
          )}
          <Title
            dateLine={dateLine}
            ready={game.ready}
            onPlay={() => setScreen(game.allSolved ? 'result' : 'play')}
            onHowTo={() => setHowTo(true)}
          />
        </>
      ) : (
        <main key={screen} className="screen enter">
          <TopBar
            dateLine={dateLine}
            onHome={() => setScreen('title')}
            onHowTo={() => setHowTo(true)}
            onExpand={inline ? expand : null}
          />
          {screen === 'crowd' && game.allSolved ? (
            <CrowdScreen game={game} onBack={() => setScreen('result')} />
          ) : screen === 'result' && game.allSolved ? (
            <Result
              game={game}
              onBack={() => setScreen('play')}
              onCrowd={openCrowd}
            />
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
