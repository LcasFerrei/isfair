import { supabase } from './supabase';

/*
 * Conversa com /api/email (server/mail.ts): boas-vindas e escolha de receber ofertas de viagem.
 * Só funciona com conta no Supabase; sem ela, ou sem o Resend configurado, nada acontece.
 */

type Action = { action: 'welcome'; locale: string } | { action: 'marketing'; value: boolean; locale: string } | { action: 'status' };

async function call(body: Action): Promise<{ status: number; data: Record<string, unknown> | null }> {
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  if (!session) return { status: 401, data: null };
  try {
    const res = await fetch('/api/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify(body),
    });
    return { status: res.status, data: (await res.json().catch(() => null)) as Record<string, unknown> | null };
  } catch {
    return { status: 0, data: null };
  }
}

const welcomeKey = (userId: string) => `isfair:welcome-done:${userId}`;

/** Pede as boas-vindas uma vez por aparelho; o servidor garante que a pessoa recebe só uma vez. */
export async function requestWelcome(userId: string, locale: string) {
  try {
    if (localStorage.getItem(welcomeKey(userId))) return;
  } catch {
    return;
  }
  const { status } = await call({ action: 'welcome', locale });
  // 409 = e-mail ainda não confirmado; 503 = Resend não configurado; erro de rede: tenta na próxima abertura
  if (status === 200) localStorage.setItem(welcomeKey(userId), '1');
}

/** Escolha atual de ofertas; null quando não dá para saber (sem conta, sem Resend ou sem internet) */
export async function getMarketing(): Promise<boolean | null> {
  const { status, data } = await call({ action: 'status' });
  return status === 200 && typeof data?.marketing === 'boolean' ? data.marketing : null;
}

/** Salva a escolha; devolve false se não deu certo */
export async function setMarketing(value: boolean, locale: string): Promise<boolean> {
  const { status } = await call({ action: 'marketing', value, locale });
  return status === 200;
}
