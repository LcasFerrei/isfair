import type { User } from '@supabase/supabase-js';
import { isEmailLang, renderEmail, type EmailLang } from './emails.js';
import { adminClient, type ServerEnv } from './supabaseAdmin.js';

/*
 * POST /api/email: e-mails da conta pelo Resend (resend.com).
 *   { action: 'welcome', locale }          → boas-vindas, uma vez, depois que o e-mail foi confirmado
 *   { action: 'marketing', value, locale } → a pessoa aceitou ou recusou ofertas de viagem
 *   { action: 'status' }                   → a escolha atual (quem saiu pelo link do e-mail aparece desmarcado)
 * Pede o token da sessão no cabeçalho Authorization: só a própria pessoa mexe nas suas escolhas.
 * A confirmação de cadastro e a troca de senha continuam com o Supabase, que envia pelo SMTP do Resend.
 */

export interface MailEnv extends ServerEnv {
  RESEND_API_KEY?: string;
  /** Ex.: Fairuno <ola@fairuno.com>. O domínio precisa estar verificado no Resend. */
  EMAIL_FROM?: string;
  /** Endereço do site nos links e no logo. Padrão: https://fairuno.com */
  SITE_URL?: string;
}

type Result = { status: number; body: unknown };

const RESEND = 'https://api.resend.com';
/** Contas mais antigas que isso não recebem boas-vindas (já usavam o app antes deste e-mail existir) */
const WELCOME_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

const unavailable: Result = { status: 503, body: { code: 'unavailable' } };

async function resend(env: MailEnv, method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
  const res = await fetch(`${RESEND}${path}`, {
    method,
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  return { ok: res.ok, status: res.status, data };
}

/** Lista de quem aceitou ofertas, no Resend. `subscribed: false` só marca quem já estava lá. */
async function setContact(env: MailEnv, user: User, subscribed: boolean) {
  const email = encodeURIComponent(user.email ?? '');
  const updated = await resend(env, 'PATCH', `/contacts/${email}`, { unsubscribed: !subscribed });
  if (updated.ok || !subscribed) return updated.ok || updated.status === 404;
  const meta = user.user_metadata as { name?: string; full_name?: string };
  const created = await resend(env, 'POST', '/contacts', {
    email: user.email,
    first_name: (meta.name || meta.full_name || '').split(' ')[0] || undefined,
    unsubscribed: false,
  });
  return created.ok;
}

const marketingOf = (user: User) => (user.user_metadata as { marketing?: unknown }).marketing === true;

export async function handleEmail(body: unknown, authorization: string | null | undefined, env: MailEnv): Promise<Result> {
  const admin = adminClient(env);
  if (!admin || !env.RESEND_API_KEY || !env.EMAIL_FROM) return unavailable;

  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return { status: 401, body: { code: 'unauthorized' } };
  const { data, error } = await admin.auth.getUser(token);
  const user = data.user;
  if (error || !user?.email) return { status: 401, body: { code: 'unauthorized' } };

  const input = (body ?? {}) as { action?: unknown; value?: unknown; locale?: unknown };
  const locale: EmailLang | undefined = isEmailLang(input.locale) ? input.locale : undefined;
  // O idioma fica na conta: os e-mails do Supabase (confirmação, nova senha) usam o mesmo
  const localeMeta = locale && (user.user_metadata as { locale?: unknown }).locale !== locale ? { locale } : {};

  try {
    if (input.action === 'status') {
      let marketing = marketingOf(user);
      if (marketing) {
        // Saiu pelo link "descadastrar" de um e-mail: vale a escolha feita lá
        const contact = await resend(env, 'GET', `/contacts/${encodeURIComponent(user.email)}`);
        if (contact.ok && contact.data?.unsubscribed === true) {
          marketing = false;
          await admin.auth.admin.updateUserById(user.id, { user_metadata: { marketing: false, marketing_at: new Date().toISOString() } });
        }
      }
      return { status: 200, body: { marketing } };
    }

    if (input.action === 'marketing') {
      if (typeof input.value !== 'boolean') return { status: 400, body: { code: 'invalid' } };
      if (!(await setContact(env, user, input.value))) return { status: 502, body: { code: 'provider' } };
      await admin.auth.admin.updateUserById(user.id, {
        user_metadata: { marketing: input.value, marketing_at: new Date().toISOString(), ...localeMeta },
      });
      return { status: 200, body: { marketing: input.value } };
    }

    if (input.action === 'welcome') {
      const welcomed = (user.app_metadata as { welcomed_at?: unknown }).welcomed_at;
      const recent = Date.now() - Date.parse(user.created_at) < WELCOME_WINDOW_MS;
      if (welcomed || !recent) return { status: 200, body: { sent: false } };
      // Ainda sem confirmar o e-mail: tenta de novo na próxima vez que a pessoa abrir o app
      if (!user.email_confirmed_at) return { status: 409, body: { code: 'unconfirmed' } };

      const lang = locale ?? (isEmailLang((user.user_metadata as { locale?: unknown }).locale) ? (user.user_metadata.locale as EmailLang) : 'pt-BR');
      const siteUrl = (env.SITE_URL || 'https://fairuno.com').replace(/\/$/, '');
      const meta = user.user_metadata as { name?: string; full_name?: string };
      const email = renderEmail('welcome', lang, { actionUrl: `${siteUrl}/app`, siteUrl, name: meta.name || meta.full_name });
      // A chave evita e-mail repetido se o app pedir duas vezes ao mesmo tempo (duas abas)
      const sent = await resend(
        env,
        'POST',
        '/emails',
        { from: env.EMAIL_FROM, to: [user.email], subject: email.subject, html: email.html, text: email.text, tags: [{ name: 'type', value: 'welcome' }] },
        { 'Idempotency-Key': `welcome-${user.id}` },
      );
      if (!sent.ok) return { status: 502, body: { code: 'provider' } };

      // Aceitou ofertas no cadastro: entra na lista agora que o e-mail foi confirmado
      if (marketingOf(user)) await setContact(env, user, true);
      await admin.auth.admin.updateUserById(user.id, {
        app_metadata: { welcomed_at: new Date().toISOString() },
        ...(Object.keys(localeMeta).length ? { user_metadata: localeMeta } : {}),
      });
      return { status: 200, body: { sent: true } };
    }

    return { status: 400, body: { code: 'invalid' } };
  } catch {
    return { status: 502, body: { code: 'provider' } };
  }
}
