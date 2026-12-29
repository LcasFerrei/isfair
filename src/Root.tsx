import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { LogoMark } from './components/Logo';
import { useI18n, LANGUAGES } from './i18n';
import { isLaunched, readPreview, restoreLanguage } from './lib/launch';
import { useRouter, type Route } from './router';

// Cada página carrega só quando é aberta: a landing não baixa o app inteiro, e vice-versa.
const App = lazy(() => import('./App'));
const Landing = lazy(() => import('./pages/Landing').then((m) => ({ default: m.Landing })));
const AuthPage = lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })));
// Página inicial 2.0 em construção: só existe no `npm run dev`. No build de produção o Vite remove
// este import, então ela nem vai para o ar.
const MktInstagram = import.meta.env.DEV ? lazy(() => import('./pages/MktInstagram').then((m) => ({ default: m.MktInstagram }))) : null;
const LandingV2 = import.meta.env.DEV ? lazy(() => import('./pages/LandingV2').then((m) => ({ default: m.LandingV2 }))) : null;
const ComingSoon = lazy(() => import('./components/ComingSoon').then((m) => ({ default: m.ComingSoon })));
const LegalPage = lazy(() => import('./pages/LegalPage').then((m) => ({ default: m.LegalPage })));

function PageLoader() {
  return (
    <div className="grid min-h-dvh place-items-center bg-ground">
      <LogoMark className="h-12 w-12 motion-safe:animate-breathe" />
    </div>
  );
}

/** Abertas mesmo antes do lançamento: documentos legais (o Google confere) e as páginas só de dev */
// reset: o link do e-mail de nova senha precisa funcionar mesmo antes do lançamento
const OPEN_BEFORE_LAUNCH: Route[] = ['terms', 'privacy', 'reset', 'mkt', 'landingV2'];

/** Escolhe a página pela rota: landing, app ou telas de conta. Antes do lançamento, a tela "Em breve". */
export function Root() {
  const { route } = useRouter();
  const [open, setOpen] = useState(() => isLaunched() || readPreview());
  const launch = useCallback(() => setOpen(true), []);
  const { setLang } = useI18n();
  // Site aberto: volta o idioma que a pessoa tinha antes da tela "Em breve" (que abre em inglês)
  useEffect(() => {
    if (!open) return;
    const saved = restoreLanguage();
    if (saved && LANGUAGES.some((l) => l.code === saved)) setLang(saved);
  }, [open, setLang]);
  if (!open && !OPEN_BEFORE_LAUNCH.includes(route)) {
    return (
      <Suspense fallback={<PageLoader />}>
        <ComingSoon onLaunch={launch} />
      </Suspense>
    );
  }
  return (
    <Suspense fallback={<PageLoader />}>
      {route === 'app' ? (
        <App />
      ) : route === 'login' || route === 'signup' || route === 'forgot' || route === 'reset' ? (
        <AuthPage mode={route} />
      ) : route === 'mkt' && MktInstagram ? (
        <MktInstagram />
      ) : route === 'landingV2' && LandingV2 ? (
        <LandingV2 />
      ) : route === 'terms' || route === 'privacy' ? (
        <LegalPage doc={route} />
      ) : (
        <Landing />
      )}
    </Suspense>
  );
}
