import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AuthProvider } from './auth/AuthContext';
import { CrashBoundary } from './components/CrashBoundary';
import { I18nProvider } from './i18n';
import { Root } from './Root';
import { RouterProvider } from './router';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <CrashBoundary>
        <AuthProvider>
          <RouterProvider>
            <Root />
          </RouterProvider>
        </AuthProvider>
      </CrashBoundary>
    </I18nProvider>
  </StrictMode>,
);
