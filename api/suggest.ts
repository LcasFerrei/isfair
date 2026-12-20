import { DEFAULT_GEMINI_MODEL, FALLBACK_GEMINI_MODEL } from '../server/identify.js';
import { checkRateLimit } from '../server/rateLimit.js';
import { suggestActivities } from '../server/suggest.js';
import { clientIp } from '../server/supabaseAdmin.js';

/** Três tentativas de até 12 s cada (ver server/suggest.ts) */
export const maxDuration = 40;

/** Função serverless da Vercel: POST /api/suggest */
export async function POST(request: Request): Promise<Response> {
  const limited = await checkRateLimit('suggest', clientIp(request.headers.get('x-forwarded-for')), process.env);
  if (limited) return Response.json(limited.body, { status: limited.status });
  const body = await request.json().catch(() => null);
  const result = await suggestActivities(body, process.env.GEMINI_API_KEY, [
    process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL,
    FALLBACK_GEMINI_MODEL,
  ]);
  return Response.json(result.body, { status: result.status });
}
