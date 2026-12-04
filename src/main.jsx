import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { StoreProvider } from './store/StoreContext.jsx';
import { AccountProvider } from './store/AccountContext.jsx';
import { WorkoutProvider } from './store/WorkoutContext.jsx';
import { ConfirmProvider } from './components/Confirm.jsx';
import { GuideProvider } from './components/Guide.jsx';
import './styles/global.css';
import { applyStoredTheme } from './lib/theme.js';
import { registerSW } from './lib/pwa.js';
import AppErrorBoundary, { isChunkError, reloadOnce } from './components/AppErrorBoundary.jsx';

applyStoredTheme();
registerSW();

// Vite avisa cuando no puede cargar una pieza de la app (versión anterior ya borrada): recarga una vez
window.addEventListener('vite:preloadError', (e) => {
  if (reloadOnce()) e.preventDefault();
});
window.addEventListener('unhandledrejection', (e) => {
  if (isChunkError(e.reason)) reloadOnce();
});

// No se puede copiar el texto de la app (sí lo que escribes en los campos)
const editable = (t) => t instanceof Element && t.closest('input, textarea, select, [contenteditable="true"]');
['copy', 'cut', 'contextmenu', 'dragstart'].forEach((ev) =>
  document.addEventListener(ev, (e) => {
    if (!editable(e.target)) e.preventDefault();
  })
);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppErrorBoundary>
    <StoreProvider>
      <AccountProvider>
        <WorkoutProvider>
          <GuideProvider>
            <ConfirmProvider>
              <App />
            </ConfirmProvider>
          </GuideProvider>
        </WorkoutProvider>
      </AccountProvider>
    </StoreProvider>
    </AppErrorBoundary>
  </StrictMode>
);
