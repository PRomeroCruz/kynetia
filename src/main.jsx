import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { StoreProvider } from './store/StoreContext.jsx';
import { AccountProvider } from './store/AccountContext.jsx';
import { GuideProvider } from './components/Guide.jsx';
import './styles/global.css';
import { applyStoredTheme } from './lib/theme.js';
import { registerSW } from './lib/pwa.js';

applyStoredTheme();
registerSW();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <StoreProvider>
      <AccountProvider>
        <GuideProvider>
          <App />
        </GuideProvider>
      </AccountProvider>
    </StoreProvider>
  </StrictMode>
);
