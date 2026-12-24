/** Espera antes da nova tentativa: a IA do Google costuma se recuperar em poucos segundos */
const RETRY_DELAY_MS = 2500;
/** Falha que demorou mais que isso foi tempo esgotado: tentar de novo só faria a pessoa esperar o dobro */
const QUICK_FAILURE_MS = 15_000;

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
    });
  });

/**
 * POST para uma rota de IA (/api/identify, /api/estimate...). Quando os modelos estão sobrecarregados
 * o servidor responde 502 rápido; aí espera um pouco e tenta mais uma vez antes de mostrar o erro.
 * Limite de uso (429), falta de configuração (503) e dados inválidos (400) não são repetidos.
 */
export async function postAi(url: string, body: unknown, signal?: AbortSignal): Promise<Response> {
  const send = () =>
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
  const started = Date.now();
  const first = await send();
  if (first.status !== 502 || Date.now() - started > QUICK_FAILURE_MS) return first;
  await wait(RETRY_DELAY_MS, signal);
  return send();
}
