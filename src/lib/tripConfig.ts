/** Regras do planejador de viagem, compartilhadas pelo app e pelo servidor (server/trip.ts). */

/** Roteiros maiores demoram demais e a IA começa a repetir passeios */
export const MAX_TRIP_DAYS = 14;
export const MAX_DESTINATIONS = 5;
export const MAX_ADULTS = 12;
export const MAX_CHILDREN = 6;
export const MAX_NOTES_LENGTH = 300;

/** Ideias que servem para qualquer cidade, usadas só quando a IA não consegue sugerir (por isso sem neve nem praia) */
export const TRIP_INTERESTS = ['nature', 'history', 'shopping', 'busTour', 'food', 'museums', 'nightlife', 'kids'] as const;
export const MAX_INTERESTS = 20;
export const MAX_INTEREST_LENGTH = 60;
export const TRIP_BUDGETS = ['low', 'medium', 'high'] as const;
export const TRIP_PERIODS = ['morning', 'afternoon', 'evening'] as const;
export const TRIP_KINDS = ['sight', 'meal', 'transfer'] as const;

const DAY_MS = 24 * 60 * 60 * 1000;

/** "AAAA-MM-DD" → meia-noite UTC (em UTC para o fuso e o horário de verão não mudarem o dia). NaN se for inválida. */
export function parseDay(iso: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return NaN;
  const time = Date.parse(`${iso}T00:00:00Z`);
  // "2026-02-31" viraria 3 de março em alguns navegadores
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(iso) ? time : NaN;
}

/** Dias da viagem contando a ida e a volta; NaN se alguma data for inválida, ≤ 0 se a volta for antes da ida. */
export const tripDays = (start: string, end: string) => Math.round((parseDay(end) - parseDay(start)) / DAY_MS) + 1;

/** Meia-noite UTC → "AAAA-MM-DD" */
export const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);

/** Soma dias a uma data "AAAA-MM-DD" (que, nesse formato, também pode ser comparada com < e >) */
export const addDays = (iso: string, days: number) => isoDay(parseDay(iso) + days * DAY_MS);

/** Data (meia-noite UTC) do dia `index` da viagem, começando em 0 */
export const tripDate = (start: string, index: number) => parseDay(start) + index * DAY_MS;
