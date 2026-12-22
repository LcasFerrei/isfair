import { createContext, useCallback, useContext, useEffect, useState, type AnchorHTMLAttributes, type ReactNode } from 'react';

/** Rotas do site. Sem biblioteca: usa a History API e o servidor devolve o index.html em qualquer caminho. */
export type Route = 'landing' | 'landingV2' | 'mkt' | 'app' | 'login' | 'signup' | 'forgot' | 'reset' | 'terms' | 'privacy';

const PATHS: Record<Route, string> = {
  landing: '/',
  // Prévia da página inicial 2.0: só no `npm run dev` (em produção, /v2 abre a página inicial)
  landingV2: '/v2',
  // Peças do Instagram (pages/MktInstagram): também só no `npm run dev`
  mkt: '/mkt-instagram',
  app: '/app',
  login: '/entrar',
  signup: '/cadastro',
  forgot: '/recuperar-senha',
  // Destino do link de "esqueci minha senha" enviado por e-mail
  reset: '/nova-senha',
  terms: '/termos',
  privacy: '/privacidade',
};

export function routeFromPath(path: string): Route {
  const clean = path.replace(/\/+$/, '') || '/';
  const match = (Object.keys(PATHS) as Route[]).find(
    (route) => PATHS[route] === clean && ((route !== 'landingV2' && route !== 'mkt') || import.meta.env.DEV),
  );
  return match ?? 'landing';
}

interface NavigateOptions {
  /** Troca a página atual em vez de criar um passo novo no histórico */
  replace?: boolean;
}

interface RouterValue {
  route: Route;
  navigate: (route: Route, options?: NavigateOptions) => void;
}

/** Rota anterior nesta aba (null: a aba abriu direto nesta página) */
let previousRoute: Route | null = null;
export const getPreviousRoute = () => previousRoute;

const RouterContext = createContext<RouterValue | null>(null);

export function RouterProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<Route>(() => routeFromPath(window.location.pathname));

  useEffect(() => {
    const onPop = () =>
      setRoute((current) => {
        const next = routeFromPath(window.location.pathname);
        if (next !== current) previousRoute = current;
        return next;
      });
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((next: Route, options: NavigateOptions = {}) => {
    if (window.location.pathname !== PATHS[next]) {
      window.history[options.replace ? 'replaceState' : 'pushState'](null, '', PATHS[next]);
    }
    setRoute((current) => {
      if (next !== current && !options.replace) previousRoute = current;
      return next;
    });
    window.scrollTo({ top: 0 });
  }, []);

  return <RouterContext.Provider value={{ route, navigate }}>{children}</RouterContext.Provider>;
}

export function useRouter(): RouterValue {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error('useRouter precisa estar dentro de <RouterProvider>');
  return ctx;
}

/** Link interno: navega sem recarregar, mas continua sendo um <a> (abrir em nova aba funciona). */
export function Link({
  to,
  replace,
  onClick,
  ...props
}: { to: Route; replace?: boolean } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  const { navigate } = useRouter();
  return (
    <a
      href={PATHS[to]}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        navigate(to, { replace });
      }}
      {...props}
    />
  );
}
