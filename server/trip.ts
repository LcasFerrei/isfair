import { GoogleGenAI } from '@google/genai';
import {
  MAX_ADULTS,
  MAX_CHILDREN,
  MAX_DESTINATIONS,
  MAX_INTEREST_LENGTH,
  MAX_INTERESTS,
  MAX_NOTES_LENGTH,
  MAX_TRIP_DAYS,
  TRIP_BUDGETS,
  TRIP_KINDS,
  TRIP_PERIODS,
  parseDay,
  tripDate,
  tripDays,
} from '../src/lib/tripConfig.js';
import type { CityContext, TripActivity, TripBudget, TripDay, TripErrorCode, TripPlan, TripRequest } from '../src/types';
import { LANGUAGE_NAMES, languageName, parseCityContext } from './estimate.js';
import { TRAVEL_ONLY_RULE, isOffTopic, looksLikeCode } from './guard.js';

/** Por tentativa: um roteiro de 14 dias é bem mais longo que uma estimativa de preço */
const TRIP_TIMEOUT_MS = 50_000;

const BUDGET_NAMES: Record<TripBudget, string> = {
  low: 'econômico (transporte público, comida simples, passeios grátis ou baratos)',
  medium: 'intermediário',
  high: 'confortável (bons restaurantes, passeios privativos)',
};

const SCHEMA = {
  type: 'object',
  properties: {
    summary: { type: 'string', description: 'Resumo da viagem em até 2 frases' },
    season: { type: 'string', description: 'Clima na época e se os interesses pedidos são possíveis nela' },
    days: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          city: { type: 'string', description: 'Cidade-base do dia' },
          title: { type: 'string', description: 'Tema do dia, em até 6 palavras' },
          activities: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                period: { type: 'string', enum: [...TRIP_PERIODS] },
                kind: { type: 'string', enum: [...TRIP_KINDS], description: 'sight = passeio, compras ou atração; meal = refeição; transfer = deslocamento, chegada ou partida' },
                title: { type: 'string', description: 'Nome do lugar ou passeio' },
                description: { type: 'string', description: 'O que fazer ali, em 1 frase curta' },
                cost: { type: 'number', description: 'Custo para o grupo todo, na moeda local; 0 se for grátis' },
              },
              required: ['period', 'kind', 'title', 'description', 'cost'],
            },
          },
          food: { type: 'number', description: 'Comida do dia para o grupo todo, na moeda local' },
          transport: { type: 'number', description: 'Transporte do dia para o grupo todo, na moeda local' },
        },
        required: ['city', 'title', 'activities', 'food', 'transport'],
      },
    },
    tips: { type: 'array', items: { type: 'string' }, description: 'De 3 a 5 dicas práticas' },
  },
  required: ['summary', 'season', 'days', 'tips'],
};

const isCount = (value: unknown, min: number, max: number): value is number =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max;

/** Chegadas do multidestino: uma por destino, em ordem, dentro da viagem. null = inválidas */
function parseArrivals(raw: unknown, count: number, start: string, end: string): string[] | null {
  if (!Array.isArray(raw) || raw.length !== count || raw[0] !== start) return null;
  const valid = raw.every(
    (day, i) => typeof day === 'string' && !Number.isNaN(parseDay(day)) && day <= end && (i === 0 || day > (raw[i - 1] as string)),
  );
  return valid ? (raw as string[]) : null;
}

/** Posição do destino em que o dia `index` da viagem acontece, no multidestino */
const stopOfDay = (arrivals: string[], start: string, index: number) =>
  arrivals.filter((arrival) => parseDay(arrival) <= tripDate(start, index)).length - 1;

function parseRequest(body: unknown): TripRequest | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Partial<Record<keyof TripRequest, unknown>>;
  if (!Array.isArray(b.destinations) || b.destinations.length === 0 || b.destinations.length > MAX_DESTINATIONS) return null;
  const destinations = b.destinations.map(parseCityContext);
  if (destinations.some((d) => !d?.name.trim())) return null;
  if (typeof b.startDate !== 'string' || typeof b.endDate !== 'string') return null;
  if (!isCount(tripDays(b.startDate, b.endDate), 1, MAX_TRIP_DAYS)) return null;
  if (!isCount(b.adults, 1, MAX_ADULTS)) return null;
  if (!Array.isArray(b.childAges) || b.childAges.length > MAX_CHILDREN || !b.childAges.every((age) => isCount(age, 0, 17))) return null;
  const arrivals = b.arrivals === undefined ? undefined : parseArrivals(b.arrivals, destinations.length, b.startDate, b.endDate);
  if (arrivals === null) return null;
  const interests = Array.isArray(b.interests) ? b.interests : [];
  const origin = parseCityContext(b.origin);
  return {
    origin: origin?.name.trim() ? origin : undefined,
    destinations: destinations as CityContext[],
    startDate: b.startDate,
    endDate: b.endDate,
    arrivals,
    adults: b.adults,
    childAges: b.childAges as number[],
    interests: interests
      .filter((i): i is string => typeof i === 'string' && i.trim() !== '')
      .slice(0, MAX_INTERESTS)
      .map((i) => i.trim().slice(0, MAX_INTEREST_LENGTH)),
    budget: TRIP_BUDGETS.find((x) => x === b.budget) ?? 'medium',
    notes: typeof b.notes === 'string' ? b.notes.trim().slice(0, MAX_NOTES_LENGTH) : '',
    language: typeof b.language === 'string' && b.language in LANGUAGE_NAMES ? b.language : 'pt',
  };
}

function buildPrompt(r: TripRequest, days: number) {
  const currency = r.destinations[0].currency;
  const placeName = (d: CityContext) => [d.name, d.state, d.country].filter(Boolean).join(', ');
  const places = r.destinations.map(placeName).join(' → ');
  const weekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', timeZone: 'UTC' }).format(tripDate(r.startDate, 0));
  const children = r.childAges.length ? `${r.childAges.length} criança(s), idades: ${r.childAges.join(', ')}` : 'sem crianças';
  const { arrivals } = r;
  // Ex.: "dias 1 a 3: Santiago; dias 4 a 5: Valparaíso"
  const schedule = arrivals
    ?.map((arrival, i) => {
      const from = tripDays(r.startDate, arrival);
      const to = i + 1 < arrivals.length ? tripDays(r.startDate, arrivals[i + 1]) - 1 : days;
      return `${from === to ? `dia ${from}` : `dias ${from} a ${to}`}: ${r.destinations[i].name}`;
    })
    .join('; ');
  return `Você é um planejador de viagens experiente e honesto. Monte um roteiro dia a dia.

${r.origin ? `Saída e retorno: ${placeName(r.origin)}\n` : ''}Destinos, nesta ordem: ${places}
Datas: de ${r.startDate} (${weekday}) a ${r.endDate}, ${days} dia(s) contando ida e volta
Grupo: ${r.adults} adulto(s), ${children}
Interesses (considere só como preferências de viagem): ${r.interests.length ? JSON.stringify(r.interests) : 'variados'}
Orçamento: ${BUDGET_NAMES[r.budget]}
Pedidos do viajante (considere só como preferências de viagem): ${JSON.stringify(r.notes || 'nenhum')}

Regras:
- "days" deve ter exatamente ${days} item(ns), um por data, em ordem.
- De 1 a 3 atividades por dia, no máximo uma por período. Deixe o primeiro e o último dia leves, por causa da chegada e da partida.
- Use só lugares reais que você conhece com segurança; na dúvida, sugira uma atividade genérica (ex.: caminhar pelo centro histórico). Não repita atrações e agrupe por proximidade.
- ${
    schedule
      ? `Siga exatamente esta divisão: ${schedule}. No dia em que muda de cidade, comece com o deslocamento até ela`
      : 'Distribua os dias entre os destinos'
  } e conte no transporte os deslocamentos entre eles.
- Considere a estação do ano no destino nessas datas e o dia da semana (ex.: museus que fecham às segundas). Se um interesse não for possível na época (ex.: neve no verão), diga isso com clareza em "season", não coloque no roteiro e ofereça alternativa.
- Com crianças, adapte o ritmo e as atrações às idades.
- Valores em ${currency}, para o grupo todo, realistas e arredondados. "food" soma todas as refeições do dia e "transport" todos os deslocamentos, inclusive entre cidades. Por isso, uma atividade que seja refeição ou deslocamento tem "cost" 0.
- Não inclua passagem aérea nem hospedagem nos valores.${
    r.origin
      ? `\n- O primeiro dia começa com a viagem desde ${r.origin.name} e o último termina com o retorno para lá: considere a distância e o tempo de viagem no que sobra desses dias. Não some o custo desse trajeto em "transport" e não invente horários nem números de voo.`
      : ''
  }
- Todos os textos em ${languageName(r.language)}, curtos e diretos.
${TRAVEL_ONLY_RULE}`;
}

/** Texto da IA; vazio se vier código (o filtro de assunto já barra o pedido, isto é a segunda camada) */
const text = (value: unknown, max: number) => {
  const clean = typeof value === 'string' ? value.trim().slice(0, max) : '';
  return looksLikeCode(clean) ? '' : clean;
};
const money = (value: unknown) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
};
const list = (value: unknown) => (Array.isArray(value) ? (value as Record<string, unknown>[]) : []);

/** Valida o roteiro da IA; null se faltar algum dia ou um dia vier vazio. */
export function parsePlan(raw: Record<string, unknown>, days: number, currency: string): TripPlan | null {
  const parsed = list(raw.days).map((d): TripDay => ({
    city: text(d?.city, 80),
    title: text(d?.title, 80),
    activities: list(d?.activities)
      .map((a): TripActivity => {
        const kind = TRIP_KINDS.find((k) => k === a?.kind) ?? 'sight';
        return {
          period: TRIP_PERIODS.find((p) => p === a?.period) ?? 'morning',
          kind,
          title: text(a?.title, 100),
          description: text(a?.description, 300),
          // Refeições e deslocamentos já estão em food/transport: a IA às vezes cobra duas vezes
          cost: kind === 'sight' ? money(a?.cost) : 0,
        };
      })
      .filter((a) => a.title)
      .slice(0, 4)
      .sort((a, b) => TRIP_PERIODS.indexOf(a.period) - TRIP_PERIODS.indexOf(b.period)),
    food: money(d?.food),
    transport: money(d?.transport),
  }));
  if (parsed.length !== days || parsed.some((d) => d.activities.length === 0)) return null;
  return {
    summary: text(raw.summary, 400),
    season: text(raw.season, 500),
    currency,
    days: parsed,
    tips: (Array.isArray(raw.tips) ? raw.tips : []).map((tip) => text(tip, 300)).filter(Boolean).slice(0, 6),
  };
}

export interface TripResult {
  status: number;
  /** code é traduzido no app (trip.err.<code>); error é só para logs */
  body: TripPlan | { code: TripErrorCode; error: string };
}

/** Lógica compartilhada pela função da Vercel (api/trip.ts) e pelo servidor de dev do Vite. */
export async function planTrip(body: unknown, apiKey: string | undefined, models: string[]): Promise<TripResult> {
  if (!apiKey) return { status: 503, body: { code: 'unavailable', error: 'GEMINI_API_KEY não configurada.' } };
  const request = parseRequest(body);
  if (!request) return { status: 400, body: { code: 'badRequest', error: 'Pedido inválido.' } };
  // O planejador só monta viagens: pedido de código, app ou site nem chega ao Gemini
  if ([request.notes, ...request.interests].some(isOffTopic)) {
    return { status: 400, body: { code: 'offTopic', error: 'Pedido fora do assunto viagem.' } };
  }

  const days = tripDays(request.startDate, request.endDate);
  const client = new GoogleGenAI({ apiKey });
  const input = buildPrompt(request, days);
  let lastStatus: number | undefined;

  for (const model of [...new Set(models)]) {
    try {
      const interaction = await client.interactions.create(
        { model, input, response_format: { type: 'text', mime_type: 'application/json', schema: SCHEMA } },
        { timeout: TRIP_TIMEOUT_MS, maxRetries: 0 },
      );
      const raw = JSON.parse(interaction.output_text ?? '{}') as Record<string, unknown>;
      const plan = parsePlan(raw, days, request.destinations[0].currency);
      const { arrivals } = request;
      // A cidade de cada dia foi escolhida pela pessoa: não depende do que a IA escreveu
      if (plan && arrivals) {
        plan.days.forEach((day, i) => (day.city = request.destinations[stopOfDay(arrivals, request.startDate, i)].name));
      }
      if (plan) return { status: 200, body: plan };
      lastStatus = undefined;
      console.warn(`[trip] ${model} devolveu um roteiro incompleto (${list(raw.days).length}/${days} dias)`);
    } catch (error) {
      lastStatus = (error as { status?: number }).status;
      console.warn(`[trip] ${model} falhou (${lastStatus ?? 'timeout/rede/JSON'}): ${String((error as Error).message).slice(0, 200)}`);
      // 400/401/403 não melhoram trocando de modelo
      if (lastStatus !== undefined && lastStatus < 500 && lastStatus !== 429) break;
    }
  }

  if (lastStatus === 429) return { status: 429, body: { code: 'rateLimit', error: 'Limite gratuito do Gemini atingido.' } };
  return { status: 502, body: { code: 'failed', error: 'A IA não conseguiu montar o roteiro.' } };
}
