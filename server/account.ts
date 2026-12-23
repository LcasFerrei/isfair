import { adminClient } from './supabaseAdmin.js';
import type { MailEnv } from './mail.js';

/*
 * POST /api/account { action: 'delete' }: exclui a conta de quem está logado (LGPD, art. 18, VI; GDPR, art. 17).
 * Pede o token da sessão no cabeçalho Authorization: só a própria pessoa exclui a sua conta.
 * Apaga, nesta ordem:
 *   1. o contato da lista de ofertas no Resend (se houver);
 *   2. os relatos de preço enviados com a conta;
 *   3. os dados do app na nuvem (user_data) e o login (auth.users).
 * Se um passo falhar, para e devolve erro: a pessoa tenta de novo, e o que já foi apagado não volta.
 */

type Result = { status: number; body: unknown };

export async function handleAccount(body: unknown, authorization: string | null | undefined, env: MailEnv): Promise<Result> {
  const admin = adminClient(env);
  if (!admin) return { status: 503, body: { code: 'unavailable' } };

  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return { status: 401, body: { code: 'unauthorized' } };
  const { data, error } = await admin.auth.getUser(token);
  const user = data.user;
  if (error || !user) return { status: 401, body: { code: 'unauthorized' } };

  if ((body as { action?: unknown } | null)?.action !== 'delete') return { status: 400, body: { code: 'invalid' } };

  try {
    if (user.email && env.RESEND_API_KEY) {
      const res = await fetch(`https://api.resend.com/contacts/${encodeURIComponent(user.email)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}` },
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok && res.status !== 404) return { status: 502, body: { code: 'provider' } };
    }

    const reports = await admin.from('reports').delete().eq('user_id', user.id);
    if (reports.error) return { status: 502, body: { code: 'provider' } };

    const rows = await admin.from('user_data').delete().eq('user_id', user.id);
    if (rows.error) return { status: 502, body: { code: 'provider' } };

    const removed = await admin.auth.admin.deleteUser(user.id);
    if (removed.error) return { status: 502, body: { code: 'provider' } };

    return { status: 200, body: { deleted: true } };
  } catch {
    return { status: 502, body: { code: 'provider' } };
  }
}
