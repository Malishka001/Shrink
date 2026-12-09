import './index.css';

import { requestExpandedMode } from '@devvit/web/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Wordmark } from './components/Wordmark';

export const Splash = () => (
  <main className="splash">
    <Wordmark size={40} />
    <p className="tagline">
      Three words a day. Shrink them down to one letter.
    </p>
    <button
      type="button"
      className="btn btn-primary btn-wide"
      onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
    >
      Play
    </button>
  </main>
);

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <Splash />
    </StrictMode>
  );
}
