import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n, type Lang } from '../i18n';
import { cn } from '../lib/cn';
import { addDays, isoDay, parseDay } from '../lib/tripConfig';

/** Primeiro dia da semana no calendário de cada idioma (0 = domingo; o padrão) */
const WEEK_START: Partial<Record<Lang, number>> = { es: 1, fr: 1, it: 1, zh: 1, ar: 6 };

/** Mês como número corrido (ano × 12 + mês), para somar e comparar sem tratar a virada do ano */
const monthOf = (iso: string) => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1;
const firstDay = (month: number) => isoDay(Date.UTC(Math.floor(month / 12), month % 12, 1));
const visibleMonths = () => (window.matchMedia('(min-width: 1024px)').matches ? 2 : 1);

interface RangeCalendarProps {
  /** O que está sendo escolhido agora (ex.: "Agora escolha a volta") */
  title: string;
  hint?: string;
  /** Data do campo que está sendo preenchido */
  selected: string;
  /** Viagem inteira: os dias entre as duas ficam pintados */
  start: string;
  end: string;
  /** Datas já escolhidas, destacadas */
  marks: string[];
  /** Escolhendo a volta: pinta o período até o dia sob o mouse */
  previewRange: boolean;
  min: string;
  max?: string;
  onPick: (iso: string) => void;
}

/** Calendário de viagem: dois meses no computador, um no celular. Quem usa decide quando abrir e fechar. */
export function RangeCalendar({ title, hint, selected, start, end, marks, previewRange, min, max, onPick }: RangeCalendarProps) {
  const { t, lang, info } = useI18n();
  const root = useRef<HTMLDivElement>(null);
  const [month, setMonth] = useState(() => monthOf(selected || start || min));
  const [hover, setHover] = useState('');

  const format = useMemo(() => {
    const make = (options: Intl.DateTimeFormatOptions) => {
      const formatter = new Intl.DateTimeFormat(info.intl, { ...options, timeZone: 'UTC' });
      return (iso: string) => formatter.format(parseDay(iso));
    };
    return {
      month: make({ month: 'long', year: 'numeric' }),
      // Em árabe a forma curta é o nome inteiro, que não cabe na coluna
      weekday: make({ weekday: lang === 'ar' ? 'narrow' : 'short' }),
      full: make({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
    };
  }, [info.intl, lang]);

  // Abre dentro da tela, sem ficar atrás da barra de baixo do celular
  useEffect(() => {
    // Com chaves: nos navegadores novos scrollIntoView devolve uma Promise, e o efeito não pode devolver nada
    root.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, []);

  // Trocou de campo: vai para o mês da data dele, se não estiver à vista
  const selectedMonth = selected ? monthOf(selected) : null;
  useEffect(() => {
    if (selectedMonth !== null) setMonth((m) => (selectedMonth >= m && selectedMonth < m + visibleMonths() ? m : selectedMonth));
  }, [selectedMonth]);

  const isOff = (iso: string) => iso < min || (max !== undefined && iso > max);
  const rangeEnd = previewRange && hover > start && !isOff(hover) ? hover : end;
  // Só um dia entra na ordem do Tab; as setas andam entre os dias
  const firstVisible = firstDay(month);
  const tabStop = selected >= firstVisible && selected < firstDay(month + 2) ? selected : firstVisible < min ? min : firstVisible;

  const onKeyDown = (e: KeyboardEvent, iso: string) => {
    const side = info.dir === 'rtl' ? -1 : 1;
    const step = { ArrowLeft: -side, ArrowRight: side, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = addDays(iso, step);
    if (isOff(next)) return;
    const target = monthOf(next);
    if (target < month) setMonth(target);
    else if (target >= month + visibleMonths()) setMonth(target - visibleMonths() + 1);
    setHover(next);
    // Espera o mês novo aparecer
    window.setTimeout(() => root.current?.querySelector<HTMLElement>(`[data-day="${next}"]`)?.focus(), 0);
  };

  const arrow = (direction: -1 | 1) => {
    const Icon = direction < 0 ? ChevronLeft : ChevronRight;
    const disabled = direction < 0 ? month <= monthOf(min) : max !== undefined && month >= monthOf(max);
    return (
      <button
        type="button"
        aria-label={t(direction < 0 ? 'common.previous' : 'common.next')}
        disabled={disabled}
        onClick={() => setMonth(month + direction)}
        className={cn(
          'absolute top-0 grid h-10 w-10 place-items-center rounded-full transition-colors hover:bg-muted disabled:invisible',
          direction < 0 ? 'start-0' : 'end-0',
        )}
      >
        <Icon className="h-5 w-5 rtl:-scale-x-100" />
      </button>
    );
  };

  const renderMonth = (value: number, className?: string) => {
    const first = firstDay(value);
    const weekStart = WEEK_START[lang] ?? 0;
    const blanks = (new Date(parseDay(first)).getUTCDay() - weekStart + 7) % 7;
    const count = new Date(Date.UTC(Math.floor(value / 12), (value % 12) + 1, 0)).getUTCDate();
    // 4 de janeiro de 1970 foi um domingo
    const weekdays = Array.from({ length: 7 }, (_, i) => format.weekday(isoDay(Date.UTC(1970, 0, 4 + weekStart + i))).replace('.', ''));
    return (
      <div className={cn('min-w-0 flex-1', className)}>
        <p aria-live="polite" className="flex h-10 items-center justify-center font-bold">
          <span className="inline-block first-letter:uppercase">{format.month(first)}</span>
        </p>
        <div className="mt-2 grid grid-cols-7 gap-y-1 text-center" onMouseLeave={() => setHover('')}>
          {weekdays.map((name, i) => (
            <span key={i} aria-hidden className="pb-1 text-xs text-ink-2">
              {name}
            </span>
          ))}
          {Array.from({ length: count }, (_, i) => {
            const iso = addDays(first, i);
            const marked = marks.includes(iso);
            const inRange = start !== '' && rangeEnd !== '' && iso >= start && iso <= rangeEnd;
            return (
              <button
                key={iso}
                type="button"
                data-day={iso}
                disabled={isOff(iso)}
                tabIndex={iso === tabStop ? 0 : -1}
                aria-label={format.full(iso)}
                aria-pressed={marked}
                onClick={() => onPick(iso)}
                onMouseEnter={() => setHover(iso)}
                onKeyDown={(e) => onKeyDown(e, iso)}
                style={i === 0 ? { gridColumnStart: blanks + 1 } : undefined}
                className={cn(
                  'h-10 text-sm font-semibold tabular-nums transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-fair',
                  'disabled:font-normal disabled:text-ink-3',
                  marked ? 'rounded-lg bg-ink text-white disabled:text-white' : inRange ? 'bg-fair/15 hover:bg-fair/30' : 'rounded-lg enabled:hover:bg-muted',
                )}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div
      ref={root}
      className="absolute end-0 top-full z-20 mt-2 w-full max-w-[40rem] scroll-mb-24 animate-fade-in rounded-2xl border border-line bg-white p-4 shadow-xl shadow-ink/10 lg:scroll-mb-6 lg:p-5"
    >
      <p role="status" className="mb-2 text-sm">
        <span className="font-semibold">{title}</span>
        {hint && <span className="text-ink-2"> · {hint}</span>}
      </p>
      <div className="relative flex gap-8">
        {arrow(-1)}
        {renderMonth(month)}
        {renderMonth(month + 1, 'hidden lg:block')}
        {arrow(1)}
      </div>
    </div>
  );
}
