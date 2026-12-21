import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useI18n } from '../i18n';
import { cn } from '../lib/cn';
import { formatDay, formatDayShort } from '../lib/format';
import { addDays, MAX_TRIP_DAYS, tripDate } from '../lib/tripConfig';
import { today } from '../lib/tripDraft';
import { CalendarDays } from './icons';
import { RangeCalendar } from './RangeCalendar';

interface DateRowProps {
  /** Todas as datas da viagem: as chegadas e, por último, a volta */
  dates: string[];
  /** Quais delas são preenchidas nesta linha */
  fields: number[];
  multi?: boolean;
  /** Reserva (hotel, carro): nomes do início e do fim. Sem o limite de dias da viagem, e o fim é pelo menos no dia seguinte. */
  booking?: [start: string, end: string];
  /** Campos estreitos: data sem o dia da semana */
  short?: boolean;
  onChange: (dates: string[]) => void;
  /** Recebe os botões das datas para encaixar no layout da linha */
  children: (dateFields: ReactNode) => ReactNode;
}

/** Linha com campos de data e o calendário embaixo. Escolheu a ida, ele continua aberto para a volta. */
export function DateRow({ dates, fields, multi = false, booking, short = Boolean(booking), onChange, children }: DateRowProps) {
  const { t } = useI18n();
  const root = useRef<HTMLDivElement>(null);
  /** Data sendo escolhida; null = calendário fechado */
  const [open, setOpen] = useState<number | null>(null);
  const last = dates.length - 1;
  const [start] = dates;

  useEffect(() => {
    if (open === null) return;
    const onPointerDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(null);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null);
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const labelOf = (index: number) => booking?.[index] ?? t(index === last ? 'trip.end' : multi ? 'trip.arrival' : 'trip.start');

  const pick = (index: number, date: string) => {
    // Escolhendo a volta, um dia antes da ida recomeça pela ida
    const target = !multi && index === last && start && (booking ? date <= start : date < start) ? 0 : index;
    onChange(dates.map((d, i) => (i === target ? date : d)));
    // Com só uma das duas escolhida, continua aberto para a outra
    setOpen(multi || last === 0 ? null : target === 0 ? last : start ? null : 0);
  };

  /** Primeiro dia possível: depois da chegada anterior, ou no mesmo dia se for a volta */
  const minOf = (index: number) => {
    const previous = dates.slice(0, index).filter(Boolean).pop();
    if (!previous || !multi) return today();
    return index === last ? previous : addDays(previous, 1);
  };

  return (
    <div ref={root} className="relative">
      {children(
        fields.map((index) => (
          <button
            key={index}
            type="button"
            aria-expanded={open === index}
            onClick={() => setOpen(open === index ? null : index)}
            className={cn(
              'flex h-14 w-full min-w-0 items-center justify-between gap-2 rounded-lg border px-3 text-start transition-colors sm:px-4',
              open === index ? 'border-action bg-white ring-1 ring-action' : 'border-line bg-muted hover:border-ink-3',
            )}
          >
            <span className="min-w-0">
              <span className="block text-xs text-ink-2">{labelOf(index)}</span>
              <span className={cn('block truncate', dates[index] ? 'font-mono text-[15px] font-semibold tabular-nums' : 'text-ink-2')}>
                {!dates[index] ? (
                  t('trip.pickDate')
                ) : (
                  <>
                    {/* Nos campos estreitos o dia da semana cortaria a data */}
                    <span className={cn(!short && 'sm:hidden')}>{formatDayShort(tripDate(dates[index], 0))}</span>
                    {!short && <span className="hidden sm:inline">{formatDay(tripDate(dates[index], 0))}</span>}
                  </>
                )}
              </span>
            </span>
            <CalendarDays className="hidden h-5 w-5 shrink-0 text-ink-2 sm:block" />
          </button>
        )),
      )}
      {open !== null && (
        <RangeCalendar
          title={multi || booking ? labelOf(open) : t(open === last ? 'trip.pickEnd' : 'trip.pickStart')}
          hint={open > 0 && !booking ? t('trip.datesHint', { max: MAX_TRIP_DAYS }) : undefined}
          selected={dates[open]}
          start={start}
          end={dates[last]}
          marks={dates}
          previewRange={open === last}
          min={minOf(open)}
          max={open > 0 && start && !booking ? addDays(start, MAX_TRIP_DAYS - 1) : undefined}
          onPick={(date) => pick(open, date)}
        />
      )}
    </div>
  );
}
