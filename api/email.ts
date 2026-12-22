import { handleEmail } from '../server/mail.js';

/** Função serverless da Vercel: POST /api/email (boas-vindas e ofertas de viagem; ver server/mail.ts) */
export async function POST(request: Request): Promise<Response> {
  const body = await request.json().catch(() => null);
  const result = await handleEmail(body, request.headers.get('authorization'), process.env);
  return Response.json(result.body, { status: result.status });
}
