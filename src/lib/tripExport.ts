import type { useI18n } from '../i18n';
import type { FxContext, Trip } from '../types';
import { convert, formatClock, isSameCurrency } from './format';
import { tripDate } from './tripConfig';
import { tripCalendar } from './tripCalendar';
import { buildXlsx, columnName, type Cell } from './xlsx';

export type I18n = ReturnType<typeof useI18n>;

const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** "Santiago - Valparaíso 2027-07-10", sem os caracteres que o Windows não aceita em nome de arquivo */
export const tripFileName = (trip: Trip) =>
  `${trip.request.destinations.map((d) => d.name).join(' - ')} ${trip.request.startDate}`.replace(/[\\/:*?"<>|]/g, '');

/** Uma linha por passeio, mais comida e transporte de cada dia, e o total com fórmula. */
export function tripSheet(trip: Trip, fx: FxContext, { t, info }: Pick<I18n, 't' | 'info'>): Uint8Array {
  const { plan, request } = trip;
  const toHome = (value: number) => {
    const converted = isSameCurrency(fx, plan.currency) ? null : convert(value, plan.currency, fx.code, fx.rates);
    return converted === null ? null : Math.round(converted * 100) / 100;
  };
  const hasHome = toHome(1) !== null;
  const text = (value: string, bold = false): Cell => ({ type: 'text', value, bold });
  const wrapped = (value: string): Cell => ({ type: 'text', value, wrap: true });
  // Peso e iene não têm centavos; só mostra se alguém digitou um valor quebrado
  const localDecimals = plan.days.some((d) => [d.food, d.transport, ...d.activities.map((a) => a.cost)].some((v) => !Number.isInteger(v)));

  const header = [
    t('trip.col.day'),
    t('trip.col.date'),
    t('trip.col.time'),
    t('trip.col.city'),
    t('trip.col.what'),
    t('trip.col.notes'),
    t('trip.col.cost', { currency: plan.currency }),
    ...(hasHome ? [t('trip.col.cost', { currency: fx.code })] : []),
  ].map((title) => text(title, true));

  const costs: number[] = [];
  const homeCosts: number[] = [];
  const body = plan.days.flatMap((day, index) => {
    const row = (time: string, what: string, notes: string, cost: number): Cell[] => {
      const home = toHome(cost);
      costs.push(cost);
      homeCosts.push(home ?? 0);
      return [
        { type: 'number', value: index + 1 },
        { type: 'date', value: tripDate(request.startDate, index) },
        wrapped(time),
        wrapped(day.city),
        wrapped(what),
        wrapped(notes),
        { type: 'number', value: cost, decimals: localDecimals },
        ...(home === null ? [] : [{ type: 'number', value: home, decimals: true } as Cell]),
      ];
    };
    return [
      ...day.activities.map((a) => row(a.time ? formatClock(a.time) : t(`trip.period.${a.period}`), a.title, a.description, a.cost)),
      row('', t('trip.cost.food'), '', day.food),
      row('', t('trip.cost.transport'), '', day.transport),
    ];
  });

  const total = (column: number, values: number[], decimals: boolean): Cell => ({
    type: 'formula',
    formula: `SUM(${columnName(column)}2:${columnName(column)}${body.length + 1})`,
    value: Math.round(values.reduce((sum, v) => sum + v, 0) * 100) / 100,
    bold: true,
    decimals,
  });

  return buildXlsx({
    name: t('nav.trip'),
    rows: [
      header,
      ...body,
      [null, null, null, null, text(t('trip.total'), true), null, total(6, costs, localDecimals), ...(hasHome ? [total(7, homeCosts, true)] : [])],
      [],
      [null, null, null, null, text(t('trip.notIncluded'))],
      [null, null, null, null, text(t('trip.disclaimer'))],
    ],
    widths: [6, 12, 12, 18, 36, 48, 16, ...(hasHome ? [16] : [])],
    rtl: info.dir === 'rtl',
  });
}

function download(content: BlobPart, type: string, name: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  // O Safari ainda está lendo o arquivo logo depois do clique
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export const downloadTripSheet = (trip: Trip, fx: FxContext, i18n: Pick<I18n, 't' | 'info'>) =>
  download(tripSheet(trip, fx, i18n) as BlobPart, XLSX_TYPE, `${tripFileName(trip)}.xlsx`);

export const downloadTripCalendar = (trip: Trip, i18n: Pick<I18n, 't'>) =>
  download(tripCalendar(trip, i18n), 'text/calendar;charset=utf-8', `${tripFileName(trip)}.ics`);

/** Abre a impressão do navegador, que tem "Salvar como PDF". O título da página vira o nome do arquivo. */
export function printTrip(trip: Trip) {
  const title = document.title;
  window.addEventListener('afterprint', () => (document.title = title), { once: true });
  document.title = tripFileName(trip);
  window.print();
}
