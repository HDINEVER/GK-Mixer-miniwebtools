import React from 'react';
import ReactDOM from 'react-dom/client';
import { IconContext } from '@phosphor-icons/react';
import 'konsta/theme.css';
import 'overlayscrollbars/overlayscrollbars.css';
import { OverlayScrollbars } from 'overlayscrollbars';
import App from './App';
import './index.css';
import { applyAccentTheme, applyUIStyle, applyUIFontScale, loadAccentTheme, loadUIStyle, loadUIFontScale } from './utils/accentTheme';
import { consumeAfdianOAuthCallbackFromUrl } from './utils/aiPaintStudio';

applyAccentTheme(loadAccentTheme());
applyUIStyle(loadUIStyle());
applyUIFontScale(loadUIFontScale());

// Initialize whole-page OverlayScrollbars so switching any tab never causes scrollbar layout shift or width squeeze
if (typeof document !== 'undefined' && document.body && !OverlayScrollbars(document.body)) {
  OverlayScrollbars(document.body, {
    overflow: {
      x: 'hidden',
      y: 'scroll',
    },
    scrollbars: {
      theme: 'os-theme-gk',
      visibility: 'auto',
      autoHide: 'scroll',
      autoHideDelay: 800,
      autoHideSuspend: false,
      dragScroll: true,
      clickScroll: true,
    },
  });
}
const oauthCallbackResult = consumeAfdianOAuthCallbackFromUrl();
if (oauthCallbackResult.bound || oauthCallbackResult.error) {
  try {
    sessionStorage.setItem('gk_afdian_oauth_notice', JSON.stringify(oauthCallbackResult));
  } catch {
    // ignore storage quota
  }
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <IconContext.Provider value={{ size: '1em', weight: 'bold', mirrored: false }}>
      <App />
    </IconContext.Provider>
  </React.StrictMode>
);