import { DEFAULT_GEMINI_MODEL, FALLBACK_GEMINI_MODEL } from '../server/identify.js';
import { checkRateLimit } from '../server/rateLimit.js';
import { clientIp } from '../server/supabaseAdmin.js';
import { planTrip } from '../server/trip.js';

/** Duas tentativas de até 50 s cada (ver server/trip.ts) */
export const maxDuration = 120;

/** Função serverless da Vercel: POST /api/trip */
export async function POST(request: Request): Promise<Response> {
  const limited = await checkRateLimit('trip', clientIp(request.headers.get('x-forwarded-for')), process.env);
  if (limited) return Response.json(limited.body, { status: limited.status });
  const body = await request.json().catch(() => null);
  const result = await planTrip(body, process.env.GEMINI_API_KEY, [
    process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL,
    FALLBACK_GEMINI_MODEL,
  ]);
  return Response.json(result.body, { status: result.status });
}
