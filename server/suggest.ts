import { GoogleGenAI } from '@google/genai';
import type { CityContext, TripErrorCode, TripSuggestion } from '../src/types';
import { LANGUAGE_NAMES, languageName, parseCityContext } from './estimate.js';
import { TRAVEL_ONLY_RULE, looksLikeCode } from './guard.js';

const SUGGEST_TIMEOUT_MS = 12_000;
/** Pausa antes da última tentativa: a sobrecarga do Gemini (503) costuma passar em instantes */
const RETRY_DELAY_MS = 1_500;
const MIN_SUGGESTIONS = 3;
const MAX_SUGGESTIONS = 12;
const MAX_LABEL_LENGTH = 50;

const SCHEMA = {
  type: 'object',
  properties: {
    suggestions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          emoji: { type: 'string', description: 'Um único emoji que represente o passeio' },
          label: { type: 'string', description: 'O que fazer, em 1 a 4 palavras' },
          months: {
            type: 'array',
            items: { type: 'integer' },
            description: 'Meses (1 a 12) em que é possível; vazio se for o ano todo',
          },
        },
        required: ['emoji', 'label', 'months'],
      },
    },
  },
  required: ['suggestions'],
};

const buildPrompt = (city: CityContext, language: string) => `Você conhece bem turismo no mundo todo.
Liste de 8 a 10 coisas para um turista fazer em ${[city.name, city.state, city.country].filter(Boolean).join(', ')}, das mais típicas para as menos típicas.

Regras:
- Só o que existe de verdade na cidade ou num bate e volta de um dia. Nunca sugira neve onde não neva nem praia onde não há praia.
- Prefira o que é próprio do lugar: praias, bairros, parques, passeios e comidas típicas pelo nome. Se não conhecer bem a cidade, use opções genéricas que com certeza existem ali (ex.: centro histórico, comida local).
- Varie: natureza, cultura, comida, compras, noite e pelo menos uma boa para crianças. Não repita a mesma ideia.
- "months": preencha só quando for impossível fora desses meses (ex.: neve e esqui, cerejeiras, observação de baleias). Para todo o resto, deixe vazio. Considere o hemisfério do lugar.
- "label" em ${languageName(language)}, com 1 a 4 palavras, sem emoji e sem ponto final.
${TRAVEL_ONLY_RULE}`;

/** Limpa a resposta da IA: rótulos curtos, sem repetição, emoji e meses válidos. */
export function parseSuggestions(raw: unknown): TripSuggestion[] {
  const seen = new Set<string>();
  return (Array.isArray(raw) ? (raw as Partial<Record<keyof TripSuggestion, unknown>>[]) : [])
    .map((s): TripSuggestion => {
      const months = [...new Set<unknown>(Array.isArray(s?.months) ? s.months : [])].filter(
        (m): m is number => Number.isInteger(m) && (m as number) >= 1 && (m as number) <= 12,
      );
      const emoji = typeof s?.emoji === 'string' ? s.emoji.trim() : '';
      return {
        emoji: emoji.length <= 12 && /\p{Extended_Pictographic}/u.test(emoji) ? emoji : '📍',
        label: typeof s?.label === 'string' ? s.label.trim().slice(0, MAX_LABEL_LENGTH) : '',
        months: months.length === 12 ? [] : months,
      };
    })
    .filter(({ label }) => label && !looksLikeCode(label) && !seen.has(label.toLowerCase()) && seen.add(label.toLowerCase()))
    .slice(0, MAX_SUGGESTIONS);
}

export interface SuggestResult {
  status: number;
  body: { suggestions: TripSuggestion[] } | { code: TripErrorCode; error: string };
}

/** Lógica compartilhada pela função da Vercel (api/suggest.ts) e pelo servidor de dev do Vite. */
export async function suggestActivities(body: unknown, apiKey: string | undefined, models: string[]): Promise<SuggestResult> {
  if (!apiKey) return { status: 503, body: { code: 'unavailable', error: 'GEMINI_API_KEY não configurada.' } };
  const { city: rawCity, language: rawLanguage } = (body ?? {}) as { city?: unknown; language?: unknown };
  const city = parseCityContext(rawCity);
  if (!city?.name.trim()) return { status: 400, body: { code: 'badRequest', error: 'Cidade inválida.' } };
  const language = typeof rawLanguage === 'string' && rawLanguage in LANGUAGE_NAMES ? rawLanguage : 'pt';

  const client = new GoogleGenAI({ apiKey });
  let lastStatus: number | undefined;
  const attempts = [...new Set(models)];
  attempts.push(attempts[0]);
  for (const [index, model] of attempts.entries()) {
    if (index === attempts.length - 1) await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    try {
      const interaction = await client.interactions.create(
        { model, input: buildPrompt(city, language), response_format: { type: 'text', mime_type: 'application/json', schema: SCHEMA } },
        { timeout: SUGGEST_TIMEOUT_MS, maxRetries: 0 },
      );
      const suggestions = parseSuggestions((JSON.parse(interaction.output_text ?? '{}') as { suggestions?: unknown }).suggestions);
      if (suggestions.length >= MIN_SUGGESTIONS) return { status: 200, body: { suggestions } };
      lastStatus = undefined;
      console.warn(`[suggest] ${model} devolveu poucas sugestões (${suggestions.length})`);
    } catch (error) {
      lastStatus = (error as { status?: number }).status;
      console.warn(`[suggest] ${model} falhou (${lastStatus ?? 'timeout/rede/JSON'}): ${String((error as Error).message).slice(0, 200)}`);
      // 400/401/403 não melhoram trocando de modelo
      if (lastStatus !== undefined && lastStatus < 500 && lastStatus !== 429) break;
    }
  }
  if (lastStatus === 429) return { status: 429, body: { code: 'rateLimit', error: 'Limite gratuito do Gemini atingido.' } };
  return { status: 502, body: { code: 'failed', error: 'A IA não conseguiu sugerir passeios.' } };
}
