import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider as TooltipProvider } from '@radix-ui/react-tooltip';
import App from './App';
import { FishingOverlayApp } from './components/FishingOverlayApp';
import { DebugOverlayApp } from './components/DebugOverlayApp';
import './i18n';
import './index.css';
import './maapetit.css';
import './iso-ui.css';

const windowParam = new URLSearchParams(window.location.search).get('window');
const isFishingOverlay = windowParam === 'fishing-overlay';
const isDebugOverlay = windowParam === 'debug-overlay';

if (isFishingOverlay) {
  document.documentElement.classList.add('maapetit-overlay-window');
  document.body.classList.add('maapetit-overlay-window');
} else if (!isDebugOverlay) {
  const syncIsoVisibilityPause = () => {
    document.documentElement.classList.toggle('iso-paused', document.hidden);
  };
  syncIsoVisibilityPause();
  document.addEventListener('visibilitychange', syncIsoVisibilityPause);
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {isFishingOverlay ? (
      <FishingOverlayApp />
    ) : isDebugOverlay ? (
      <DebugOverlayApp />
    ) : (
      <TooltipProvider delayDuration={300}>
        <App />
      </TooltipProvider>
    )}
  </React.StrictMode>,
);
