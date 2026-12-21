import type { Trip } from '../types';
import { formatClock, formatMoney } from './format';
import { addDays, parseDay } from './tripConfig';
import type { I18n } from './tripExport';

/*
 * Roteiro em .ics, o formato que Agenda da Apple, Google Agenda e Outlook importam.
 * Cada dia vira um evento de dia inteiro com a lista do dia; só os passeios com horário ganham evento próprio.
 */

const HOUR_MS = 60 * 60 * 1000;

const escapeText = (text: string) => text.replace(/\\/g, '\\\\').replace(/([;,])/g, '\\$1').replace(/\r?\n/g, '\\n');

/** O formato pede linhas de até 75 bytes; a continuação começa com um espaço */
function fold(line: string) {
  const encoder = new TextEncoder();
  let result = '';
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > 75) {
      result += '\r\n ';
      size = 1;
    }
    result += char;
    size += bytes;
  }
  return result;
}

/** Quanto o fuso está à frente do UTC naquele instante */
function offsetAt(time: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(time);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second')) - time;
}

const compact = (time: number) => new Date(time).toISOString().replace(/[-:]|\.\d{3}/g, '');

/** "2027-07-10" + "14:30" → instante em UTC ("…Z"). Sem fuso conhecido, a agenda usa o fuso do aparelho. */
function stamps(day: string, time: string, timeZone?: string) {
  const [hours, minutes] = time.split(':').map(Number);
  const local = parseDay(day) + hours * HOUR_MS + minutes * 60_000;
  const range = (start: number) => [compact(start), compact(start + HOUR_MS)];
  if (timeZone) {
    try {
      // Duas passadas: perto da troca do horário de verão a primeira pode pegar o lado errado
      const guess = local - offsetAt(local, timeZone);
      return range(local - offsetAt(guess, timeZone));
    } catch {
      // Navegador que não conhece este fuso
    }
  }
  return range(local).map((stamp) => stamp.replace('Z', ''));
}

/** Fuso da cidade do dia; undefined se não der para saber com certeza */
function zoneOf({ request }: Trip, city: string) {
  const zones = new Set(request.destinations.map((d) => d.timezone));
  return zones.size === 1 ? [...zones][0] : request.destinations.find((d) => d.name === city)?.timezone;
}

export function tripCalendar(trip: Trip, { t }: Pick<I18n, 't'>, now = Date.now()): string {
  const { plan, request } = trip;
  const event = (id: string, fields: Record<string, string>) => [
    'BEGIN:VEVENT',
    // Mesmo UID a cada exportação: importar de novo atualiza em vez de duplicar
    `UID:${trip.id}-${id}@isfair`,
    `DTSTAMP:${compact(now)}`,
    `SEQUENCE:${Math.floor(now / 60_000)}`,
    ...Object.entries(fields).map(([key, value]) => `${key}:${value}`),
    'END:VEVENT',
  ];

  const events = plan.days.flatMap((day, index) => {
    const date = addDays(request.startDate, index);
    const list = day.activities.map((a) => `${a.time ? formatClock(a.time) : t(`trip.period.${a.period}`)} - ${a.title}`);
    return [
      ...event(`d${index}`, {
        'DTSTART;VALUE=DATE': date.replace(/-/g, ''),
        'DTEND;VALUE=DATE': addDays(date, 1).replace(/-/g, ''),
        SUMMARY: escapeText(`${t('trip.day', { n: index + 1 })}: ${day.title}`),
        LOCATION: escapeText(day.city),
        DESCRIPTION: escapeText([...list, '', t('trip.disclaimer')].join('\n')),
        // Não deixa a pessoa como "ocupada" o dia todo
        TRANSP: 'TRANSPARENT',
      }),
      ...day.activities.flatMap((a, i) => {
        if (!a.time) return [];
        const [start, end] = stamps(date, a.time, zoneOf(trip, day.city));
        const notes = [`${formatClock(a.time)} (${day.city})`, a.description, a.cost > 0 ? formatMoney(a.cost, plan.currency) : ''];
        return event(`d${index}-${i}`, {
          DTSTART: start,
          DTEND: end,
          SUMMARY: escapeText(a.title),
          LOCATION: escapeText(a.kind === 'transfer' ? day.city : `${a.title}, ${day.city}`),
          DESCRIPTION: escapeText(notes.filter(Boolean).join('\n')),
        });
      }),
    ];
  });

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Fairuno//Trip planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...events,
    'END:VCALENDAR',
    '',
  ]
    .map(fold)
    .join('\r\n');
}
