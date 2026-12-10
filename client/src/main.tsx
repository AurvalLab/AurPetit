import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider as TooltipProvider } from '@radix-ui/react-tooltip';
import App from './App';
import './i18n';
import './index.css';
import './maapetit.css';
import './iso-ui.css';

const syncIsoVisibilityPause = () => {
  document.documentElement.classList.toggle('iso-paused', document.hidden);
};
syncIsoVisibilityPause();
document.addEventListener('visibilitychange', syncIsoVisibilityPause);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <TooltipProvider delayDuration={300}>
      <App />
    </TooltipProvider>
  </React.StrictMode>,
);
