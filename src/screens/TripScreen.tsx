import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, CalendarDays, CalendarPlus, ChevronRight, FileSpreadsheet, FileText, Info, Lightbulb, Loader2, MapPin, Minus, Pencil, Plus, Sparkles, X } from 'lucide-react';
import { CityAutocomplete } from '../components/CityAutocomplete';
import { ActivityEditor, DayEditor } from '../components/TripEditors';
import { RangeCalendar } from '../components/RangeCalendar';
import { Button } from '../components/ui/Button';
import { ConfirmSheet } from '../components/ui/ConfirmSheet';
import { Divider, IconCircle, ListRow, PageTitle, SectionHeading } from '../components/ui/Section';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useTripSuggestions } from '../hooks/useTripSuggestions';
import type { TripsState } from '../hooks/useTrips';
import { useI18n } from '../i18n';
import { cn } from '../lib/cn';
import { cityContext } from '../lib/estimate';
import { convert, formatClock, formatDay, formatMoney, formatMoneyRounded, isSameCurrency } from '../lib/format';
import {
  MAX_ADULTS,
  MAX_CHILDREN,
  MAX_DESTINATIONS,
  MAX_NOTES_LENGTH,
  MAX_TRIP_DAYS,
  TRIP_BUDGETS,
  TRIP_INTERESTS,
  addDays,
  tripDate,
  tripDays,
} from '../lib/tripConfig';
import { MAX_ACTIVITIES_PER_DAY, removeActivity, saveActivity, saveDay, type ActivitySpot } from '../lib/tripEdit';
import { downloadTripCalendar, downloadTripSheet, printTrip } from '../lib/tripExport';
import type { City, FxContext, Trip, TripBudget, TripInterest, TripPlan } from '../types';

const INTEREST_EMOJI: Record<TripInterest, string> = {
  nature: '🏔️',
  history: '🏛️',
  shopping: '🛍️',
  busTour: '🚌',
  food: '🍷',
  museums: '🎨',
  nightlife: '🌃',
  kids: '🎡',
};

interface Stop {
  city: City | null;
  /** Dia da chegada; na primeira parada, é a ida. Vazio = ainda não escolhido */
  arrival: string;
}

const EMPTY_STOP: Stop = { city: null, arrival: '' };

/** O que a pessoa está preenchendo; fica salvo para não se perder ao trocar de aba */
interface Draft {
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

const EMPTY_DRAFT: Draft = {
  multi: false,
  stops: [EMPTY_STOP],
  endDate: '',
  adults: 1,
  childAges: [],
  interests: [],
  budget: 'medium',
  notes: '',
};

const NEW_CHILD_AGE = 6;

/** Valor na moeda de casa; vazio quando é a mesma da viagem ou falta cotação */
function inHome(value: number, fx: FxContext, currency: string) {
  const converted = isSameCurrency(fx, currency) ? null : convert(value, currency, fx.code, fx.rates);
  return converted === null ? '' : formatMoneyRounded(converted, fx.code);
}

/** Hoje no fuso do aparelho, em "AAAA-MM-DD" */
function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Apaga as datas que deixaram de fazer sentido: passadas, fora de ordem ou além do limite de dias.
 * `dates` são as chegadas em ordem e, por último, a volta (que pode ser no dia da última chegada).
 */
function validDates(dates: string[]): string[] {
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

const placesOf = (trip: Trip) => trip.request.destinations.map((d) => d.name).join(' · ');
const datesOf = (trip: Trip) =>
  `${formatDay(tripDate(trip.request.startDate, 0))} – ${formatDay(tripDate(trip.request.endDate, 0))}`;

function totalsOf(trip: Trip) {
  const { days } = trip.plan;
  const activities = days.reduce((sum, d) => sum + d.activities.reduce((s, a) => s + a.cost, 0), 0);
  const food = days.reduce((sum, d) => sum + d.food, 0);
  const transport = days.reduce((sum, d) => sum + d.transport, 0);
  return { activities, food, transport, total: activities + food + transport };
}

export function TripScreen({ state, fx }: { state: TripsState; fx: FxContext }) {
  return state.current ? (
    <TripPlanView key={state.current.id} trip={state.current} fx={fx} onBack={() => state.open(null)} onEdit={state.edit} onRemove={state.remove} />
  ) : (
    <TripForm state={state} fx={fx} />
  );
}

/* ------------------------------------------------------------------ */
/* Formulário                                                          */
/* ------------------------------------------------------------------ */

function TripForm({ state, fx }: { state: TripsState; fx: FxContext }) {
  const { t, tp, info } = useI18n();
  const [draft, setDraft] = useLocalStorage<Draft>('isfair:trip-form', EMPTY_DRAFT);
  const update = (patch: Partial<Draft>) => setDraft((prev) => ({ ...prev, ...patch }));

  const { multi, origin = null } = draft;
  const stops = multi ? draft.stops : draft.stops.slice(0, 1);
  /** Chegadas e, por último, a volta */
  const dates = validDates([...stops.map((s) => s.arrival), draft.endDate]);
  const startDate = dates[0];
  const endDate = dates[dates.length - 1];
  const days = tripDays(startDate, endDate);
  const cities = stops.flatMap((s) => (s.city ? [s.city] : []));
  const ready = cities.length === stops.length && dates.every(Boolean);

  const setStop = (index: number, patch: Partial<Stop>) =>
    update({ stops: draft.stops.map((stop, i) => (i === index ? { ...stop, ...patch } : stop)) });
  const setDates = (next: string[]) => {
    const valid = validDates(next);
    update({
      stops: draft.stops.map((stop, i) => (i < stops.length ? { ...stop, arrival: valid[i] } : stop)),
      endDate: valid[valid.length - 1],
    });
  };

  // Santiago → Valparaíso → Santiago: a cidade repetida ganha um grupo só de sugestões
  const uniqueCities = cities.filter((city, i) => cities.findIndex((c) => c.id === city.id) === i);
  const suggested = useTripSuggestions(uniqueCities, info.api);
  /** Meses em que a pessoa estará na cidade; vazio enquanto faltar data */
  const monthsIn = (city: City) =>
    stops.flatMap((stop, i) =>
      stop.city?.id === city.id && dates[i] && dates[i + 1]
        ? Array.from({ length: tripDays(dates[i], dates[i + 1]) }, (_, d) => new Date(tripDate(dates[i], d)).getUTCMonth() + 1)
        : [],
    );
  // Com as datas escolhidas, some o que não dá para fazer na época (ex.: neve em Santiago em janeiro)
  const groups = suggested.map((group) => {
    const months = monthsIn(group.city);
    return {
      ...group,
      suggestions: group.suggestions.filter((s) => !s.months.length || !months.length || s.months.some((m) => months.includes(m))),
    };
  });
  const generic = groups.some((g) => g.status === 'error')
    ? TRIP_INTERESTS.map((interest) => ({ emoji: INTEREST_EMOJI[interest], label: t(`trip.interest.${interest}`) }))
    : [];
  // O que foi marcado e depois sumiu (trocou a cidade ou a data) não vai para a IA
  const visible = new Set([...groups.flatMap((g) => g.suggestions), ...generic].map((s) => s.label));
  const interests = draft.interests.filter((label) => visible.has(label));

  const toggleInterest = (interest: string) =>
    update({
      interests: draft.interests.includes(interest)
        ? draft.interests.filter((i) => i !== interest)
        : [...draft.interests, interest],
    });

  const setChildren = (count: number) =>
    update({
      childAges: count > draft.childAges.length ? [...draft.childAges, NEW_CHILD_AGE] : draft.childAges.slice(0, count),
    });

  const submit = () =>
    state.create({
      origin: origin ? cityContext(origin) : undefined,
      destinations: cities.map((city) => ({ ...cityContext(city), timezone: city.timezone })),
      startDate,
      endDate,
      arrivals: multi ? dates.slice(0, -1) : undefined,
      adults: draft.adults,
      childAges: draft.childAges,
      interests,
      budget: draft.budget,
      notes: draft.notes,
      language: info.api,
    });

  const originField = (
    <CityAutocomplete
      id="trip-origin"
      label={t('trip.from')}
      showLabel
      placeholder={t('trip.fromPlaceholder')}
      value={origin}
      exclude={stops[0].city ? [stops[0].city] : []}
      onChange={(city) => update({ origin: city })}
    />
  );

  return (
    <div>
      <PageTitle title={t('trip.title')} subtitle={t('trip.subtitle')} />

      {/* No site: formulário à esquerda; viagens salvas e resumo com o botão à direita */}
      <div className="lg:mt-4 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-[auto_1fr] lg:gap-x-12">
        {state.trips.length > 0 && (
          <section className="mt-6 lg:col-start-2 lg:row-start-1">
            <SectionHeading title={t('trip.saved')} />
            {state.trips.map((trip) => {
              const { total } = totalsOf(trip);
              return (
                <ListRow
                  key={trip.id}
                  icon={<IconCircle><CalendarDays className="h-5 w-5" /></IconCircle>}
                  title={placesOf(trip)}
                  subtitle={`${datesOf(trip)} · ${inHome(total, fx, trip.plan.currency) || formatMoneyRounded(total, trip.plan.currency)}`}
                  trailing={<ChevronRight className="h-5 w-5 self-center text-ink-3 rtl:-scale-x-100" />}
                  onClick={() => state.open(trip.id)}
                />
              );
            })}
            <Divider className="lg:hidden" />
          </section>
        )}

        <fieldset disabled={state.loading} className="mt-6 min-w-0 space-y-7 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:space-y-10">
          <Field label={t('trip.route')}>
            <div className="mb-4 flex gap-2">
              <Chip selected={!multi} onClick={() => update({ multi: false })}>
                {t('trip.oneCity')}
              </Chip>
              <Chip
                selected={multi}
                onClick={() => update({ multi: true, stops: draft.stops.length > 1 ? draft.stops : [...draft.stops, EMPTY_STOP] })}
              >
                {t('trip.multiCity')}
              </Chip>
            </div>

            {multi ? (
              <div className="space-y-5">
                {originField}
                {stops.map((stop, index) => (
                  <DateRow key={index} dates={dates} fields={[index]} multi onChange={setDates}>
                    {(dateFields) => (
                      <>
                        <div className="mb-2 flex h-9 items-center justify-between">
                          <p className="font-semibold">{t('trip.stop', { n: index + 1 })}</p>
                          {stops.length > 2 && (
                            <button
                              type="button"
                              aria-label={t('trip.removeStop', { n: index + 1 })}
                              onClick={() => update({ stops: draft.stops.filter((_, i) => i !== index) })}
                              className="-me-2 grid h-9 w-9 place-items-center rounded-full text-ink-2 transition-colors hover:bg-muted"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_220px]">
                          <CityAutocomplete
                            id={`trip-city-${index}`}
                            label={t('trip.stop', { n: index + 1 })}
                            placeholder={t('trip.cityPlaceholder')}
                            value={stop.city}
                            // Ir de uma cidade para ela mesma não faz sentido; voltar a ela depois, sim
                            exclude={[index === 0 ? origin : stops[index - 1].city, stops[index + 1]?.city].filter((c): c is City => Boolean(c))}
                            onChange={(city) => setStop(index, { city })}
                          />
                          {dateFields}
                        </div>
                      </>
                    )}
                  </DateRow>
                ))}
                <DateRow dates={dates} fields={[stops.length]} multi onChange={setDates}>
                  {(dateFields) => (
                    <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_220px]">
                      <div>
                        {stops.length < MAX_DESTINATIONS && (
                          <Button
                            variant="secondary"
                            className="h-14 w-full"
                            onClick={() => update({ stops: [...draft.stops, EMPTY_STOP] })}
                          >
                            <Plus className="h-5 w-5" /> {t('trip.addStop')}
                          </Button>
                        )}
                      </div>
                      {dateFields}
                    </div>
                  )}
                </DateRow>
              </div>
            ) : (
              <DateRow dates={dates} fields={[0, 1]} onChange={setDates}>
                {(dateFields) => (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-2 lg:col-span-1">{originField}</div>
                    <div className="col-span-2 lg:col-span-1">
                      <CityAutocomplete
                        id="trip-city-0"
                        label={t('trip.to')}
                        showLabel
                        placeholder={t('trip.toPlaceholder')}
                        value={stops[0].city}
                        exclude={origin ? [origin] : []}
                        onChange={(city) => setStop(0, { city })}
                      />
                    </div>
                    {dateFields}
                  </div>
                )}
              </DateRow>
            )}
            <p role="status" className="mt-2 text-sm text-ink-2">
              {days >= 1 ? tp('trip.days', days) : t('trip.datesHint', { max: MAX_TRIP_DAYS })}
            </p>
          </Field>

          <Field label={t('trip.who')}>
            <div className="lg:grid lg:grid-cols-2 lg:gap-x-12">
              <Stepper label={t('trip.adults')} value={draft.adults} min={1} max={MAX_ADULTS} onChange={(adults) => update({ adults })} />
              <Stepper label={t('trip.children')} value={draft.childAges.length} min={0} max={MAX_CHILDREN} onChange={setChildren} />
            </div>
            {draft.childAges.length > 0 && (
              <div className="mt-2 grid grid-cols-3 gap-2 lg:grid-cols-6">
                {draft.childAges.map((age, index) => (
                  <label key={index} className="text-xs text-ink-2">
                    {t('trip.childAge', { n: index + 1 })}
                    <select
                      value={age}
                      onChange={(e) => update({ childAges: draft.childAges.map((a, i) => (i === index ? Number(e.target.value) : a)) })}
                      className="mt-1 h-12 w-full rounded-lg bg-muted px-3 text-base font-semibold text-ink outline-none focus:ring-2 focus:ring-ink"
                    >
                      {Array.from({ length: 18 }, (_, i) => (
                        <option key={i} value={i}>
                          {i === 0 ? '< 1' : i}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            )}
          </Field>

          <Field label={t('trip.interests')}>
            {groups.length === 0 && <p className="text-ink-2">{t('trip.interestsHint')}</p>}
            <div className="space-y-5">
              {groups
                .filter((g) => g.status !== 'error')
                .map(({ city, status, suggestions }) => (
                  <div key={city.id}>
                    {groups.length > 1 && <p className="mb-2 text-sm font-semibold text-ink-2">{city.name}</p>}
                    {status === 'loading' ? (
                      <p role="status" className="flex min-h-[2.75rem] items-center gap-2 text-sm text-ink-2">
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin" /> {t('trip.interestsLoading', { city: city.name })}
                      </p>
                    ) : (
                      <InterestChips items={suggestions} selected={interests} onToggle={toggleInterest} />
                    )}
                  </div>
                ))}
              {generic.length > 0 && (
                <div>
                  <p className="mb-2 text-sm text-ink-2">{t('trip.interestsFallback')}</p>
                  <InterestChips items={generic} selected={interests} onToggle={toggleInterest} />
                </div>
              )}
            </div>
          </Field>

          <Field label={t('trip.budget')}>
            <div className="flex flex-wrap gap-2">
              {TRIP_BUDGETS.map((budget) => (
                <Chip key={budget} selected={draft.budget === budget} onClick={() => update({ budget })}>
                  {t(`trip.budget.${budget}`)}
                </Chip>
              ))}
            </div>
          </Field>

          <div>
            <label htmlFor="trip-notes" className="text-lg font-bold">
              {t('trip.notes')}
            </label>
            <textarea
              id="trip-notes"
              rows={3}
              maxLength={MAX_NOTES_LENGTH}
              value={draft.notes}
              onChange={(e) => update({ notes: e.target.value })}
              placeholder={t('trip.notesPlaceholder')}
              className="mt-3 w-full resize-none rounded-lg bg-muted p-4 text-base outline-none transition-colors placeholder:text-ink-3 focus:bg-white focus:ring-2 focus:ring-ink"
            />
            <p className="mt-1 text-sm text-ink-2">{t('trip.notesPrivacy')}</p>
          </div>
        </fieldset>

        <div className="lg:sticky lg:top-24 lg:col-start-2 lg:row-start-2 lg:mt-6 lg:self-start lg:rounded-2xl lg:bg-muted lg:p-6">
          {cities.length > 0 && (
            <div className="hidden lg:block">
              <p className="text-xl font-bold tracking-tight">{cities.map((c) => c.name).join(' · ')}</p>
              {origin && <p className="mt-1 text-ink-2">{t('trip.leaving', { city: origin.name })}</p>}
              {days >= 1 && (
                <p className="mt-1 text-ink-2">
                  {formatDay(tripDate(startDate, 0))} – {formatDay(tripDate(endDate, 0))} · {tp('trip.days', days)}
                </p>
              )}
              <p className="text-ink-2">{tp('trip.people', draft.adults + draft.childAges.length)}</p>
            </div>
          )}
          {state.error && (
            <p role="alert" className="mt-5 text-sm font-medium text-abusive-text">
              {t(`trip.err.${state.error}`)}
            </p>
          )}
          <Button size="lg" className={cn('mt-6 w-full lg:disabled:bg-muted-2 lg:disabled:text-ink-2', cities.length === 0 && 'lg:mt-0')} disabled={!ready || state.loading} onClick={submit}>
            {state.loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Sparkles className="h-5 w-5" />}
            {state.loading ? t('trip.creating') : t('trip.create')}
          </Button>
          <p role="status" className="mt-3 text-center text-sm text-ink-2">
            {state.loading ? t('trip.creatingHint') : !ready && t(multi ? 'trip.missingMulti' : 'trip.missing')}
          </p>
        </div>
      </div>
    </div>
  );
}

interface InterestChipsProps {
  items: { emoji: string; label: string }[];
  selected: string[];
  onToggle: (label: string) => void;
}

function InterestChips({ items, selected, onToggle }: InterestChipsProps) {
  return (
    <div className="flex animate-fade-in flex-wrap gap-2">
      {items.map(({ emoji, label }) => (
        <Chip key={label} selected={selected.includes(label)} onClick={() => onToggle(label)}>
          <span aria-hidden>{emoji}</span> {label}
        </Chip>
      ))}
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <p className="mb-3 text-lg font-bold">{label}</p>
      {children}
    </div>
  );
}

interface DateRowProps {
  /** Todas as datas da viagem: as chegadas e, por último, a volta */
  dates: string[];
  /** Quais delas são preenchidas nesta linha */
  fields: number[];
  multi?: boolean;
  onChange: (dates: string[]) => void;
  /** Recebe os botões das datas para encaixar no layout da linha */
  children: (dateFields: ReactNode) => ReactNode;
}

/** Linha com campos de data e o calendário embaixo. Escolheu a ida, ele continua aberto para a volta. */
function DateRow({ dates, fields, multi = false, onChange, children }: DateRowProps) {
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

  const labelOf = (index: number) => t(index === last ? 'trip.end' : multi ? 'trip.arrival' : 'trip.start');

  const pick = (index: number, date: string) => {
    // Escolhendo a volta, um dia antes da ida recomeça pela ida
    const target = !multi && index === last && start && date < start ? 0 : index;
    onChange(dates.map((d, i) => (i === target ? date : d)));
    // Com só uma das duas escolhida, continua aberto para a outra
    setOpen(multi ? null : target === 0 ? last : start ? null : 0);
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
              'flex h-14 w-full min-w-0 items-center justify-between gap-2 rounded-lg px-4 text-start transition-colors',
              open === index ? 'bg-white ring-2 ring-ink' : 'bg-muted hover:bg-muted-2',
            )}
          >
            <span className="min-w-0">
              <span className="block text-xs text-ink-2">{labelOf(index)}</span>
              <span className={cn('block truncate', dates[index] ? 'font-semibold' : 'text-ink-2')}>
                {dates[index] ? formatDay(tripDate(dates[index], 0)) : t('trip.pickDate')}
              </span>
            </span>
            <CalendarDays className="hidden h-5 w-5 shrink-0 text-ink-2 min-[380px]:block" />
          </button>
        )),
      )}
      {open !== null && (
        <RangeCalendar
          title={multi ? labelOf(open) : t(open === last ? 'trip.pickEnd' : 'trip.pickStart')}
          hint={open > 0 ? t('trip.datesHint', { max: MAX_TRIP_DAYS }) : undefined}
          selected={dates[open]}
          start={start}
          end={dates[last]}
          marks={dates}
          previewRange={open === last}
          min={minOf(open)}
          max={open > 0 && start ? addDays(start, MAX_TRIP_DAYS - 1) : undefined}
          onPick={(date) => pick(open, date)}
        />
      )}
    </div>
  );
}

function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn('h-11 rounded-full px-4 text-sm font-semibold transition-colors', selected ? 'bg-ink text-white' : 'bg-muted hover:bg-muted-2')}
    >
      {children}
    </button>
  );
}

interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

function Stepper({ label, value, min, max, onChange }: StepperProps) {
  const { t } = useI18n();
  const button = 'grid h-11 w-11 place-items-center rounded-full bg-muted transition-colors hover:bg-muted-2 disabled:text-ink-3';
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="font-medium">{label}</span>
      <div dir="ltr" className="flex items-center gap-2">
        <button type="button" aria-label={t('trip.less', { label })} disabled={value <= min} onClick={() => onChange(value - 1)} className={button}>
          <Minus className="h-5 w-5" />
        </button>
        <span aria-live="polite" className="w-8 text-center text-lg font-bold tabular-nums">
          {value}
        </span>
        <button type="button" aria-label={t('trip.more', { label })} disabled={value >= max} onClick={() => onChange(value + 1)} className={button}>
          <Plus className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Roteiro                                                             */
/* ------------------------------------------------------------------ */

const mapUrl = (place: string, city: string) =>
  `https://www.google.com/maps/search/?${new URLSearchParams({ api: '1', query: `${place}, ${city}` })}`;

interface TripPlanViewProps {
  trip: Trip;
  fx: FxContext;
  onBack: () => void;
  onEdit: (id: string, change: (plan: TripPlan) => TripPlan) => void;
  onRemove: (id: string) => void;
}

function TripPlanView({ trip, fx, onBack, onEdit, onRemove }: TripPlanViewProps) {
  const i18n = useI18n();
  const { t, tp } = i18n;
  /** Passeio aberto para editar ou criar */
  const [editing, setEditing] = useState<ActivitySpot | null>(null);
  const [editingDay, setEditingDay] = useState<number | null>(null);
  const [confirming, setConfirming] = useState(false);
  /** Depois de baixar o arquivo da agenda, explica como abrir */
  const [calendarHelp, setCalendarHelp] = useState(false);
  const focusNext = useRef('');
  const dayRefs = useRef<(HTMLLIElement | null)[]>([]);
  const { plan, request } = trip;
  const totals = totalsOf(trip);
  const money = (value: number) => formatMoneyRounded(value, plan.currency);
  // Valor digitado pela pessoa pode ter centavos; os da IA são redondos
  const price = (value: number) => (Number.isInteger(value) ? money(value) : formatMoney(value, plan.currency));
  const home = (value: number) => inHome(value, fx, plan.currency);
  const hasRoom = (day: number) => plan.days[day].activities.length < MAX_ACTIVITIES_PER_DAY;
  /** Um formulário por vez: os outros lápis somem até salvar ou cancelar, para ninguém perder o que digitou */
  const idle = editing === null && editingDay === null;

  /** Fecha o formulário e devolve o foco para `id` (ver os id dos botões abaixo) */
  const close = (id: string) => {
    focusNext.current = id;
    setEditing(null);
    setEditingDay(null);
  };
  useEffect(() => {
    if (!idle || !focusNext.current) return;
    const target = document.getElementById(focusNext.current);
    focusNext.current = '';
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [idle]);

  const activityEditor = (spot: ActivitySpot) => (
    <ActivityEditor
      trip={trip}
      spot={spot}
      hasRoom={hasRoom}
      onCancel={() => close(spot.index === null ? `trip-add-${spot.day}` : `trip-edit-${spot.day}-${spot.index}`)}
      onSave={(day, activity) => {
        // O horário ou o dia novo pode mudar o passeio de lugar: a tela vai atrás dele
        const index = saveActivity(plan, spot, day, activity).days[day].activities.indexOf(activity);
        onEdit(trip.id, (p) => saveActivity(p, spot, day, activity));
        close(`trip-edit-${day}-${index}`);
      }}
      onDelete={() => {
        onEdit(trip.id, (p) => removeActivity(p, spot));
        close(`trip-add-${spot.day}`);
      }}
    />
  );
  const pencil = 'grid h-9 w-9 shrink-0 scroll-mb-28 scroll-mt-40 place-items-center rounded-full text-ink-2 transition-colors hover:bg-muted hover:text-ink print:hidden';

  return (
    <div>
      <button type="button" onClick={onBack} className="-ms-2 mb-3 inline-flex h-11 items-center gap-1.5 rounded-full px-2 font-semibold hover:bg-muted print:hidden">
        <ArrowLeft className="h-5 w-5 rtl:-scale-x-100" /> {t('trip.title')}
      </button>
      <PageTitle
        title={placesOf(trip)}
        subtitle={`${datesOf(trip)} · ${tp('trip.people', request.adults + request.childAges.length)}`}
      />
      {request.origin && <p className="text-ink-2 lg:text-lg">{t('trip.leaving', { city: request.origin.name })}</p>}
      {plan.summary && <p className="mt-4 lg:max-w-3xl lg:text-lg">{plan.summary}</p>}

      {/* No site: dias à esquerda; custo, clima e atalhos dos dias acompanham a rolagem à direita */}
      <div className="lg:mt-3 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-x-12">
        <aside className="lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1 lg:self-start">
          <section className="mt-5 rounded-2xl bg-muted p-5 lg:p-6">
            <p className="text-sm text-ink-2">{t('trip.total')}</p>
            <p className="text-3xl font-bold tabular-nums">
              <span dir="ltr">{home(totals.total) || money(totals.total)}</span>
            </p>
            {home(totals.total) && (
              <p className="text-sm text-ink-2">
                <span dir="ltr">{money(totals.total)}</span>
              </p>
            )}
            <dl className="mt-4 space-y-2 border-t border-muted-2 pt-4 text-sm">
              {(['activities', 'food', 'transport'] as const).map((key) => (
                <div key={key} className="flex justify-between gap-3">
                  <dt className="text-ink-2">{t(`trip.cost.${key}`)}</dt>
                  <dd dir="ltr" className="font-semibold tabular-nums">
                    {home(totals[key]) || money(totals[key])}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm font-medium">{t('trip.notIncluded')}</p>
            <div className="mt-4 grid grid-cols-2 gap-2 print:hidden">
              <Button size="sm" variant="secondary" className="h-11 bg-white px-2" onClick={() => downloadTripSheet(trip, fx, i18n)}>
                <FileSpreadsheet className="h-4 w-4 shrink-0" /> {t('trip.exportSheet')}
              </Button>
              <Button size="sm" variant="secondary" className="h-11 bg-white px-2" onClick={() => printTrip(trip)}>
                <FileText className="h-4 w-4 shrink-0" /> {t('trip.exportPdf')}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                className="col-span-2 h-11 bg-white px-2"
                onClick={() => {
                  downloadTripCalendar(trip, i18n);
                  setCalendarHelp(true);
                }}
              >
                <CalendarPlus className="h-4 w-4 shrink-0" /> {t('trip.exportCalendar')}
              </Button>
              <div role="status" className="col-span-2 text-sm text-ink-2 empty:hidden">
                {calendarHelp && (
                  <>
                    <p className="mt-1">{t('trip.calendarApple')}</p>
                    <p className="mt-2">
                      {t('trip.calendarGoogle')}{' '}
                      <a
                        href="https://calendar.google.com/calendar/r/settings/export"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-ink underline underline-offset-2"
                      >
                        {t('trip.calendarGoogleLink')}
                      </a>
                    </p>
                  </>
                )}
              </div>
            </div>
          </section>

          {plan.season && (
            <div className="mt-4">
              <ListRow icon={<IconCircle><Info className="h-5 w-5" /></IconCircle>} title={t('trip.season')} subtitle={plan.season} />
            </div>
          )}

          {plan.days.length > 1 && (
            <div className="mt-4 hidden flex-wrap gap-2 lg:flex">
              {plan.days.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => dayRefs.current[index]?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                  className="h-9 rounded-full bg-muted px-3.5 text-sm font-semibold transition-colors hover:bg-muted-2"
                >
                  {t('trip.day', { n: index + 1 })}
                </button>
              ))}
            </div>
          )}
        </aside>

        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <p className="mt-6 flex items-center gap-2 text-sm text-ink-2 lg:mt-5 print:hidden">
            <Pencil className="h-4 w-4 shrink-0" /> {t('trip.editHint')}
          </p>
          <ol className="mt-4 space-y-8 lg:space-y-6">
            {plan.days.map((day, index) => (
              <li
                key={index}
                ref={(el) => {
                  dayRefs.current[index] = el;
                }}
                className="lg:scroll-mt-24 lg:rounded-2xl lg:border lg:border-line lg:p-6"
              >
                <p className="break-after-avoid text-sm text-ink-2">
                  {t('trip.day', { n: index + 1 })} · {formatDay(tripDate(request.startDate, index))} · {day.city}
                </p>
                <h3 className="break-after-avoid text-xl font-bold tracking-tight">{day.title}</h3>
                <ul className="mt-2 divide-y divide-line border-y border-line lg:mt-4 lg:grid lg:grid-cols-2 lg:gap-x-10 lg:gap-y-6 lg:divide-y-0 lg:border-y-0">
                  {day.activities.map((activity, i) => {
                    const open = editing?.day === index && editing.index === i;
                    return (
                      <li key={i} className={cn('break-inside-avoid py-4 lg:!border-t lg:border-line lg:pb-0', open && 'lg:col-span-2')}>
                        {open && activityEditor(editing)}
                        {/* Com o formulário aberto, o passeio só aparece se a pessoa gerar o PDF */}
                        <div className={cn(open && 'hidden print:block')}>
                          <div className="flex items-baseline justify-between gap-3 text-sm">
                            {activity.time ? (
                              <span className="font-semibold tabular-nums">{formatClock(activity.time)}</span>
                            ) : (
                              <span className="text-ink-2">{t(`trip.period.${activity.period}`)}</span>
                            )}
                            <span dir="ltr" className="shrink-0 font-semibold tabular-nums">{activity.cost > 0 ? price(activity.cost) : t('trip.noCost')}</span>
                          </div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 break-words">
                              <p className="font-semibold">{activity.title}</p>
                              {activity.description && <p className="mt-0.5 text-sm text-ink-2">{activity.description}</p>}
                            </div>
                            {idle && (
                              <button
                                type="button"
                                id={`trip-edit-${index}-${i}`}
                                aria-label={`${t('trip.editActivity')}: ${activity.title}`}
                                onClick={() => setEditing({ day: index, index: i })}
                                className={cn(pencil, '-me-2')}
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                          {activity.kind !== 'transfer' && (
                            <a
                              href={mapUrl(activity.title, day.city)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1 inline-flex min-h-[2.25rem] items-center gap-1 text-sm font-semibold underline underline-offset-2 print:hidden"
                            >
                              <MapPin className="h-4 w-4" /> {t('trip.map')}
                            </a>
                          )}
                        </div>
                      </li>
                    );
                  })}
                  {editing?.day === index && editing.index === null && (
                    <li className="py-4 lg:col-span-2 lg:!border-t lg:border-line lg:pb-0 print:hidden">{activityEditor(editing)}</li>
                  )}
                </ul>
                {editingDay === index && (
                  <div className="mt-4 lg:mt-6">
                    <DayEditor
                      day={day}
                      currency={plan.currency}
                      onCancel={() => close(`trip-day-${index}`)}
                      onSave={(patch) => {
                        onEdit(trip.id, (p) => saveDay(p, index, patch));
                        close(`trip-day-${index}`);
                      }}
                    />
                  </div>
                )}
                <div className={cn('mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 lg:mt-6', editingDay === index && 'hidden print:flex')}>
                  <div className="flex items-center gap-1">
                    <p className="text-sm text-ink-2">
                      {t('trip.cost.food')}: <span dir="ltr" className="font-semibold text-ink">{price(day.food)}</span> · {t('trip.cost.transport')}:{' '}
                      <span dir="ltr" className="font-semibold text-ink">{price(day.transport)}</span>
                    </p>
                    {idle && (
                      <button
                        type="button"
                        id={`trip-day-${index}`}
                        aria-label={`${t('trip.editDay')}: ${t('trip.day', { n: index + 1 })}`}
                        onClick={() => setEditingDay(index)}
                        className={pencil}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  {idle && hasRoom(index) && (
                    <Button id={`trip-add-${index}`} size="sm" variant="secondary" className="scroll-mb-28 print:hidden" onClick={() => setEditing({ day: index, index: null })}>
                      <Plus className="h-4 w-4" /> {t('trip.addActivity')}
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ol>

          {plan.tips.length > 0 && (
            <section className="mt-8">
              <SectionHeading title={t('trip.tips')} />
              {plan.tips.map((tip, i) => (
                <ListRow key={i} icon={<IconCircle><Lightbulb className="h-5 w-5" /></IconCircle>} title={<span className="font-normal">{tip}</span>} />
              ))}
            </section>
          )}

          <p className="mt-6 rounded-xl bg-tourist/15 p-4 text-sm">{t('trip.disclaimer')}</p>
          <Button variant="ghost" className="mt-4 w-full text-abusive-text lg:w-auto print:hidden" onClick={() => setConfirming(true)}>
            {t('trip.remove')}
          </Button>
        </div>
      </div>
      <ConfirmSheet
        open={confirming}
        onClose={() => setConfirming(false)}
        title={t('trip.removeTitle')}
        description={t('trip.removeText')}
        confirmLabel={t('trip.remove')}
        onConfirm={() => onRemove(trip.id)}
        danger
      />
    </div>
  );
}
