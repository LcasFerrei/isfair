import { handleAccount } from '../server/account.js';

/** Função serverless da Vercel: POST /api/account (excluir a conta; ver server/account.ts) */
export async function POST(request: Request): Promise<Response> {
  const body = await request.json().catch(() => null);
  const result = await handleAccount(body, request.headers.get('authorization'), process.env);
  return Response.json(result.body, { status: result.status });
}
