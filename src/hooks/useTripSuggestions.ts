import { useEffect, useState } from 'react';
import { getCachedSuggestions, requestSuggestions, suggestionKey } from '../lib/suggest';
import type { City, TripSuggestion } from '../types';

export interface CitySuggestions {
  city: City;
  status: 'loading' | 'ready' | 'error';
  suggestions: TripSuggestion[];
}

/** Passeios sugeridos pela IA para cada cidade escolhida, na mesma ordem. */
export function useTripSuggestions(cities: City[], language: string): CitySuggestions[] {
  /** null = a IA falhou */
  const [loaded, setLoaded] = useState<Record<string, TripSuggestion[] | null>>({});
  const keys = cities.map((c) => suggestionKey(c, language)).join();

  useEffect(() => {
    let active = true;
    for (const city of cities) {
      const key = suggestionKey(city, language);
      void requestSuggestions(city, language)
        .catch(() => null)
        .then((suggestions) => active && setLoaded((prev) => ({ ...prev, [key]: suggestions })));
    }
    return () => {
      active = false;
    };
  }, [keys]); // eslint-disable-line react-hooks/exhaustive-deps

  return cities.map((city) => {
    const key = suggestionKey(city, language);
    const value = key in loaded ? loaded[key] : (getCachedSuggestions(key) ?? undefined);
    return { city, status: value === undefined ? 'loading' : value ? 'ready' : 'error', suggestions: value ?? [] };
  });
}
