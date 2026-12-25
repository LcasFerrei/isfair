import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';
import { estimatePrice } from './server/estimate';
import { communityStats, submitReport } from './server/reports';
import { checkRateLimit } from './server/rateLimit';
import { clientIp } from './server/supabaseAdmin';
import { suggestActivities } from './server/suggest';
import { planTrip } from './server/trip';
import { handleEmail } from './server/mail';
import { handleAccount } from './server/account';
import { DEFAULT_GEMINI_MODEL, FALLBACK_GEMINI_MODEL, REQUEST_TIMEOUT_MS, identifyProduct } from './server/identify';

type Handler = (body: unknown, req: IncomingMessage) => Promise<{ status: number; body: unknown }>;

/** Lê o JSON do corpo, chama o handler e devolve a resposta (mesmo contrato das funções da Vercel). */
function jsonRoute(handler: Handler) {
  return (req: IncomingMessage, res: ServerResponse) => {
    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.end();
      return;
    }
    let raw = '';
    req.on('data', (chunk) => (raw += chunk));
    req.on('end', async () => {
      let body: unknown = null;
      try {
        body = JSON.parse(raw);
      } catch {
        // corpo inválido: o handler responde 400
      }
      const result = await handler(body, req);
      res.statusCode = result.status;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(result.body));
    });
  };
}

/**
 * Gera o ads.txt exigido pelo AdSense a partir do ID de publicador (ca-pub-123 → pub-123).
 * Sem VITE_ADSENSE_CLIENT, não gera nada.
 */
function adsTxt(env: Record<string, string>): Plugin {
  const client = env.VITE_ADSENSE_CLIENT;
  return {
    name: 'isfair-ads-txt',
    apply: 'build',
    // Meta tag que o AdSense pede para confirmar que o site é seu (Sites → Adicionar site → Snippet de meta tag)
    transformIndexHtml() {
      if (!client) return;
      return [{ tag: 'meta', attrs: { name: 'google-adsense-account', content: client }, injectTo: 'head' }];
    },
    generateBundle() {
      if (!client) return;
      const publisher = client.replace(/^ca-/, '');
      this.emitFile({
        type: 'asset',
        fileName: 'ads.txt',
        source: `google.com, ${publisher}, DIRECT, f08c47fec0942fa0\n`,
      });
    },
  };
}

/**
 * Endereço oficial do site, para robots.txt, sitemap e as tags de compartilhamento (que pedem link completo).
 * SITE_URL vale primeiro; sem ele, a Vercel informa o domínio de produção no build (fairuno.com quando estiver
 * ligado, senão isfair.vercel.app).
 */
function siteUrl(env: Record<string, string>) {
  const vercel = env.VERCEL_PROJECT_PRODUCTION_URL;
  return (env.SITE_URL || (vercel ? `https://${vercel}` : 'https://isfair.vercel.app')).replace(/\/$/, '');
}

/** Páginas públicas que o Google deve conhecer (as de conta e senha ficam de fora) */
const PUBLIC_PAGES = ['/', '/app', '/termos', '/privacidade'];

/** robots.txt, sitemap.xml e as tags do link compartilhado (WhatsApp, Instagram, Facebook, X) */
function seoFiles(env: Record<string, string>): Plugin {
  const site = siteUrl(env);
  return {
    name: 'fairuno-seo',
    transformIndexHtml(html) {
      return html.split('%SITE_URL%').join(site);
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: ['User-agent: *', 'Allow: /', 'Disallow: /api/', 'Disallow: /nova-senha', '', `Sitemap: ${site}/sitemap.xml`, ''].join('\n'),
      });
      const urls = PUBLIC_PAGES.map((path) => `  <url><loc>${site}${path === '/' ? '/' : path}</loc></url>`).join('\n');
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      });
    },
  };
}

/** IP de quem chamou (no dev, quase sempre o próprio computador) */
function ipOf(req: IncomingMessage) {
  const forwarded = req.headers['x-forwarded-for'];
  return clientIp(Array.isArray(forwarded) ? forwarded[0] : forwarded, req.socket.remoteAddress);
}

/** Atende /api/* no `npm run dev`, igual às funções da Vercel em produção. */
function apiDevServer(env: Record<string, string>): Plugin {
  const model = env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
  return {
    name: 'isfair-api-dev',
    configureServer(server) {
      server.middlewares.use(
        '/api/identify',
        jsonRoute(async (body, req) => (await checkRateLimit('identify', ipOf(req), env)) ?? identifyProduct(body, env.GEMINI_API_KEY, model)),
      );
      server.middlewares.use(
        '/api/estimate',
        jsonRoute(
          async (body, req) =>
            (await checkRateLimit('estimate', ipOf(req), env)) ??
            estimatePrice(body, env.GEMINI_API_KEY, [model, FALLBACK_GEMINI_MODEL], REQUEST_TIMEOUT_MS),
        ),
      );
      server.middlewares.use(
        '/api/trip',
        jsonRoute(
          async (body, req) =>
            (await checkRateLimit('trip', ipOf(req), env)) ?? planTrip(body, env.GEMINI_API_KEY, [model, FALLBACK_GEMINI_MODEL]),
        ),
      );
      server.middlewares.use(
        '/api/suggest',
        jsonRoute(
          async (body, req) =>
            (await checkRateLimit('suggest', ipOf(req), env)) ?? suggestActivities(body, env.GEMINI_API_KEY, [model, FALLBACK_GEMINI_MODEL]),
        ),
      );
      server.middlewares.use('/api/report', jsonRoute((body, req) => submitReport(body, ipOf(req), env)));
      server.middlewares.use('/api/community', jsonRoute((body) => communityStats(body, env)));
      server.middlewares.use('/api/email', jsonRoute((body, req) => handleEmail(body, req.headers.authorization, env)));
      server.middlewares.use('/api/account', jsonRoute((body, req) => handleAccount(body, req.headers.authorization, env)));
    },
  };
}

export default defineConfig(({ mode }) => {
  // Lê .env / .env.local sem expor as variáveis ao navegador (sem prefixo VITE_).
  const env = loadEnv(mode, process.cwd(), '');
  return {
    // `npm run dev:phone` liga HTTPS: pelo IP da rede o celular só libera localização em HTTPS.
    // No computador (localhost) o navegador já libera em HTTP, sem aviso de certificado.
    plugins: [react(), ...(mode === 'phone' ? [basicSsl()] : []), apiDevServer(env), adsTxt(env), seoFiles(env)],
    // Só o `npm run dev:phone` abre o servidor para a rede (para testar no celular); o `npm run dev` fica só neste computador
    server: { host: mode === 'phone', port: 5173 },
  };
});
