import type { City, TripSuggestion } from '../types';
import { cityContext } from './estimate';

const CACHE_KEY = 'isfair:trip-suggestions';
const TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_ENTRIES = 40;

type Cache = Record<string, { at: number; suggestions: TripSuggestion[] }>;

/** Pedidos em andamento: sair e voltar para a aba não pede de novo */
const inFlight = new Map<string, Promise<TripSuggestion[]>>();

export const suggestionKey = (city: City, language: string) => `${language}|${city.id}`;

function readCache(): Cache {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}') as Cache;
  } catch {
    return {};
  }
}

export function getCachedSuggestions(key: string): TripSuggestion[] | null {
  const entry = readCache()[key];
  return entry && Date.now() - entry.at < TTL_MS ? entry.suggestions : null;
}

function writeCache(key: string, suggestions: TripSuggestion[]) {
  try {
    const entries = Object.entries({ ...readCache(), [key]: { at: Date.now(), suggestions } })
      .sort(([, a], [, b]) => b.at - a.at)
      .slice(0, MAX_ENTRIES);
    localStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // sem storage: só não guarda
  }
}

async function fetchSuggestions(city: City, language: string): Promise<TripSuggestion[]> {
  const response = await fetch('/api/suggest', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ city: cityContext(city), language }),
  });
  const data = (await response.json().catch(() => null)) as { suggestions?: TripSuggestion[] } | null;
  if (!response.ok || !data?.suggestions?.length) throw new Error('failed');
  writeCache(suggestionKey(city, language), data.suggestions);
  return data.suggestions;
}

/** O que fazer na cidade, segundo a IA (guardado por 30 dias no aparelho). Lança Error se falhar. */
export function requestSuggestions(city: City, language: string): Promise<TripSuggestion[]> {
  const key = suggestionKey(city, language);
  const cached = getCachedSuggestions(key);
  if (cached) return Promise.resolve(cached);
  const running = inFlight.get(key);
  if (running) return running;
  const started = fetchSuggestions(city, language).finally(() => inFlight.delete(key));
  inFlight.set(key, started);
  return started;
}
