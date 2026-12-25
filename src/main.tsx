import { StrictMode } from 'react';
import { Analytics, type BeforeSendEvent } from '@vercel/analytics/react';
import { createRoot } from 'react-dom/client';
import { AuthProvider } from './auth/AuthContext';
import { CrashBoundary } from './components/CrashBoundary';
import { I18nProvider } from './i18n';
import { Root } from './Root';
import { RouterProvider } from './router';
import './index.css';

/** Contador de visitas da Vercel (sem cookies). Só o caminho da página: o link de nova senha leva o código no endereço. */
const onlyPath = (event: BeforeSendEvent) => {
  const url = new URL(event.url);
  return { ...event, url: url.origin + url.pathname };
};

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
    <Analytics beforeSend={onlyPath} />
  </StrictMode>,
);
