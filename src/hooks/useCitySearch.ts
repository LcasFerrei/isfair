import { useEffect, useState } from 'react';
import { searchCities } from '../lib/geo';
import type { City } from '../types';

const MIN_QUERY = 2;
const SEARCH_DEBOUNCE_MS = 300;

/**
 * Busca cidades no mundo todo enquanto a pessoa digita.
 * `snap` troca cidades vizinhas pela cidade com dados locais mais próxima (bom para preços, ruim para destino de viagem).
 */
export function useCitySearch(query: string, language: string, snap = true) {
  const [results, setResults] = useState<City[]>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(false);
  const trimmed = query.trim();
  const active = trimmed.length >= MIN_QUERY;

  useEffect(() => {
    if (!active) {
      setResults([]);
      setError(false);
      setSearching(false);
      return;
    }
    const controller = new AbortController();
    setSearching(true);
    const timer = window.setTimeout(() => {
      searchCities(trimmed, language, controller.signal, snap)
        .then((found) => {
          setResults(found);
          setError(false);
        })
        .catch((e: Error) => {
          if (e.name !== 'AbortError') setError(true);
        })
        .finally(() => !controller.signal.aborted && setSearching(false));
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [trimmed, active, language, snap]);

  return { trimmed, active, results, searching, error };
}
