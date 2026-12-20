import { addDays, MAX_TRIP_DAYS } from './tripConfig';
import type { City, TripBudget } from '../types';

/** Onde o rascunho da viagem fica salvo: a página inicial também escreve aqui (De e Para) */
export const TRIP_DRAFT_KEY = 'isfair:trip-form';

export interface Stop {
  city: City | null;
  /** Dia da chegada; na primeira parada, é a ida. Vazio = ainda não escolhido */
  arrival: string;
}

export const EMPTY_STOP: Stop = { city: null, arrival: '' };

/** O que a pessoa está preenchendo; fica salvo para não se perder ao trocar de aba */
export interface Draft {
  /** De onde a pessoa sai (opcional; formulários antigos não têm) */
  origin?: City | null;
  /** Multidestino: cada parada com a sua data. Desligado, vale só a primeira parada. */
  multi: boolean;
  stops: Stop[];
  endDate: string;
  adults: number;
  childAges: number[];
  interests: string[];
  budget: TripBudget;
  notes: string;
}

export const EMPTY_DRAFT: Draft = {
  multi: false,
  stops: [EMPTY_STOP],
  endDate: '',
  adults: 1,
  childAges: [],
  interests: [],
  budget: 'medium',
  notes: '',
};

/** Hoje no fuso do aparelho, em "AAAA-MM-DD" */
export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Apaga as datas que deixaram de fazer sentido: passadas, fora de ordem ou além do limite de dias.
 * `dates` são as chegadas em ordem e, por último, a volta (que pode ser no dia da última chegada).
 */
export function validDates(dates: string[]): string[] {
  const valid: string[] = [];
  let previous = '';
  dates.forEach((date, i) => {
    const last = i === dates.length - 1;
    const inOrder = !previous || date > previous || (last && date === previous);
    const inLimit = i === 0 || !valid[0] || date <= addDays(valid[0], MAX_TRIP_DAYS - 1);
    const ok = date >= today() && inOrder && inLimit;
    valid.push(ok ? date : '');
    if (ok) previous = date;
  });
  return valid;
}
