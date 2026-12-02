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

applyStoredTheme();
registerSW();

createRoot(document.getElementById('root')).render(
  <StrictMode>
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
  </StrictMode>
);
