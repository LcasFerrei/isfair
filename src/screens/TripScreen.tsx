import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Bed, CalendarDays, Car, Luggage, type IconType, CalendarPlus, ChevronRight, FileSpreadsheet, FileText, Info, Lightbulb, Loader2, MapPin, Minus, Pencil, Plus, X } from '../components/icons';
import { CityAutocomplete } from '../components/CityAutocomplete';
import { ActivityEditor, DayEditor } from '../components/TripEditors';
import { DateRow } from '../components/DateRow';
import { Button } from '../components/ui/Button';
import { ConfirmSheet } from '../components/ui/ConfirmSheet';
import { Datum, IconCircle, ListRow, PageTitle, SectionHeading } from '../components/ui/Section';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useTripSuggestions } from '../hooks/useTripSuggestions';
import type { TripsState } from '../hooks/useTrips';
import { useI18n, type UiKey } from '../i18n';
import { firstStay, StayTab, type Stay } from '../components/QuickPanel';
import { cn } from '../lib/cn';
import { cityCode } from '../lib/cityCode';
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
  tripDate,
  tripDays,
} from '../lib/tripConfig';
import { EMPTY_DRAFT, EMPTY_STOP, TRIP_DRAFT_KEY, validDates, type Draft, type Stop } from '../lib/tripDraft';
import { MAX_ACTIVITIES_PER_DAY, removeActivity, saveActivity, saveDay, type ActivitySpot } from '../lib/tripEdit';
import { downloadTripCalendar, downloadTripSheet, printTrip } from '../lib/tripExport';
import type { City, CityContext, FxContext, Trip, TripInterest, TripPlan } from '../types';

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

const NEW_CHILD_AGE = 6;

/** Valor na moeda de casa; vazio quando é a mesma da viagem ou falta cotação */
function inHome(value: number, fx: FxContext, currency: string) {
  const converted = isSameCurrency(fx, currency) ? null : convert(value, currency, fx.code, fx.rates);
  return converted === null ? '' : formatMoneyRounded(converted, fx.code);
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

export type TripSection = 'plan' | 'hotel' | 'car';

const SECTIONS: { id: TripSection; label: UiKey; icon: IconType }[] = [
  { id: 'plan', label: 'trip.sectionPlan', icon: Luggage },
  { id: 'hotel', label: 'home.hotel', icon: Bed },
  { id: 'car', label: 'home.car', icon: Car },
];

interface TripScreenProps {
  state: TripsState;
  fx: FxContext;
  /** Cidade atual do app: hotel e carro começam nela quando não há viagem sendo montada */
  city: City;
  section: TripSection;
  onSectionChange: (section: TripSection) => void;
}

/** Viagem: o roteiro e, ao lado, a busca de hotel e de carro (as mesmas do painel da página inicial) */
export function TripScreen({ state, fx, city, section, onSectionChange }: TripScreenProps) {
  const { t } = useI18n();
  // Hotel e carro dividem a cidade e as datas, como no painel da página inicial
  const [stay, setStay] = useState<Stay>(() => {
    const first = firstStay();
    return first.city ? first : { ...first, city };
  });

  if (state.current) {
    return <TripPlanView key={state.current.id} trip={state.current} fx={fx} onBack={() => state.open(null)} onEdit={state.edit} onRemove={state.remove} />;
  }

  return (
    <div>
      <div role="tablist" aria-label={t('nav.trip')} className="-mt-1 mb-5 grid grid-cols-3 border-b border-line sm:flex lg:mb-8">
        {SECTIONS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`trip-tab-${id}`}
            aria-selected={section === id}
            aria-controls="trip-section"
            onClick={() => onSectionChange(id)}
            className={cn(
              'relative -mb-px flex min-h-[52px] min-w-0 items-center justify-center gap-2 px-2 text-sm font-semibold leading-tight transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:bg-action after:transition-transform after:duration-300 sm:px-5 lg:text-base',
              section === id ? 'text-action' : 'text-ink-2 after:scale-x-0 hover:text-ink',
            )}
          >
            <Icon className="h-5 w-5 shrink-0" />
            <span className="min-w-0 text-center">{t(label)}</span>
          </button>
        ))}
      </div>
      <div id="trip-section" role="tabpanel" aria-labelledby={`trip-tab-${section}`} key={section} className="motion-safe:animate-fade-in">
        {section === 'plan' ? (
          <TripForm state={state} fx={fx} />
        ) : (
          <>
            <PageTitle title={t(section === 'hotel' ? 'home.hotel' : 'home.car')} subtitle={t(section === 'hotel' ? 'trip.hotelText' : 'trip.carText')} />
            <div className="panel mt-5 p-4 sm:p-6">
              <StayTab kind={section} stay={stay} onChange={setStay} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Formulário                                                          */
/* ------------------------------------------------------------------ */

function TripForm({ state, fx }: { state: TripsState; fx: FxContext }) {
  const { t, tp, info } = useI18n();
  const [draft, setDraft] = useLocalStorage<Draft>(TRIP_DRAFT_KEY, EMPTY_DRAFT);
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
    }, cities);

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
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-[auto_1fr] lg:gap-x-8">
        {state.trips.length > 0 && (
          <section className="mt-5 lg:col-start-2 lg:row-start-1">
            <h3 className="label mb-2">{t('trip.saved')}</h3>
            <div className="panel divide-y divide-line overflow-hidden px-4">
            {state.trips.map((trip) => {
              const { total } = totalsOf(trip);
              return (
                <ListRow
                  key={trip.id}
                  icon={<IconCircle><CalendarDays className="h-5 w-5" /></IconCircle>}
                  title={placesOf(trip)}
                  subtitle={
                    <span className="font-mono text-xs tabular-nums">
                      {datesOf(trip)}
                      <bdi dir="ltr" className="block font-semibold text-ink">
                        {inHome(total, fx, trip.plan.currency) || formatMoneyRounded(total, trip.plan.currency)}
                      </bdi>
                    </span>
                  }
                  trailing={<ChevronRight className="h-5 w-5 self-center text-ink-3 rtl:-scale-x-100" />}
                  onClick={() => state.open(trip.id)}
                />
              );
            })}
            </div>
          </section>
        )}

        <fieldset disabled={state.loading} className="mt-5 min-w-0 space-y-4 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <Field label={t('trip.route')}>
            <div className="mb-4 grid grid-cols-2 gap-2 sm:flex">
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
                        <div className="mb-1 flex h-11 items-center justify-between">
                          <p className="font-semibold">{t('trip.stop', { n: index + 1 })}</p>
                          {stops.length > 2 && (
                            <button
                              type="button"
                              aria-label={t('trip.removeStop', { n: index + 1 })}
                              onClick={() => update({ stops: draft.stops.filter((_, i) => i !== index) })}
                              className="-me-2 grid h-11 w-11 place-items-center rounded-lg text-ink-2 transition-colors hover:bg-muted"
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
            <div className="lg:grid lg:grid-cols-2 lg:gap-x-8">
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
                      className="mt-1 h-12 w-full rounded-lg border border-line bg-muted px-3 text-base font-semibold text-ink outline-none focus:border-action focus:ring-1 focus:ring-action"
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

          <div className="panel p-4 lg:p-6">
            <label htmlFor="trip-notes" className="font-bold">
              {t('trip.notes')}
            </label>
            <textarea
              id="trip-notes"
              rows={3}
              maxLength={MAX_NOTES_LENGTH}
              value={draft.notes}
              onChange={(e) => update({ notes: e.target.value })}
              placeholder={t('trip.notesPlaceholder')}
              className="mt-3 block w-full resize-none rounded-lg border border-line bg-muted p-4 text-base outline-none transition-colors placeholder:text-ink-2 focus:border-action focus:bg-white focus:ring-1 focus:ring-action"
            />
            <p className="mt-1 text-sm text-ink-2">{t('trip.notesPrivacy')}</p>
          </div>
        </fieldset>

        <div className="lg:sticky lg:top-32 lg:col-start-2 lg:row-start-2 lg:mt-5 lg:self-start lg:rounded-xl lg:border lg:border-line lg:bg-white lg:p-6">
          {cities.length > 0 && (
            <div className="hidden lg:block">
              <p className="text-xl font-bold tracking-tight">{cities.map((c) => c.name).join(' · ')}</p>
              {origin && <p className="mt-1 text-ink-2">{t('trip.leaving', { city: origin.name })}</p>}
              {days >= 1 && (
                <p className="mt-2 font-mono text-sm tabular-nums text-ink-2">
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
          <Button size="lg" className={cn('mt-5 w-full', cities.length === 0 && 'lg:mt-0')} disabled={!ready || state.loading} onClick={submit}>
            {state.loading && <Loader2 className="h-5 w-5 animate-spin" />}
            {state.loading ? t('trip.creating') : t('trip.create')}
            {!state.loading && <ArrowRight className="h-5 w-5 rtl:-scale-x-100" />}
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
    <div role="group" aria-label={label} className="panel p-4 lg:p-6">
      <p className="mb-3 font-bold">{label}</p>
      {children}
    </div>
  );
}

function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        'min-h-[44px] rounded-lg border px-3.5 py-2 text-start text-sm font-semibold transition-colors',
        selected ? 'border-petrol bg-petrol text-white' : 'border-line bg-white hover:border-ink-3',
      )}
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
  const button = 'grid h-11 w-11 place-items-center rounded-lg border border-ink-3 bg-white transition-colors hover:bg-muted disabled:border-line disabled:text-ink-3/60';
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="font-medium">{label}</span>
      <div dir="ltr" className="flex items-center gap-2">
        <button type="button" aria-label={t('trip.less', { label })} disabled={value <= min} onClick={() => onChange(value - 1)} className={button}>
          <Minus className="h-5 w-5" />
        </button>
        <span aria-live="polite" className="w-8 text-center text-lg font-bold font-mono tabular-nums">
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

type Place = Pick<CityContext, 'name' | 'currency'>;

/** "De → Para" em destaque. Com o código da cidade quando ele é conhecido; senão, só o nome. */
function Leg({ label, place }: { label: string; place: Place }) {
  const code = cityCode(place);
  return (
    <div className="min-w-0">
      <p className="label">{label}</p>
      {code && <p className="font-mono text-3xl font-semibold leading-tight tracking-tight lg:text-4xl">{code}</p>}
      <p className={cn('break-words', code ? 'text-sm text-ink-2' : 'text-xl font-bold leading-tight tracking-tight lg:text-2xl')}>{place.name}</p>
    </div>
  );
}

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
  const pencil = 'grid h-11 w-11 shrink-0 scroll-mb-28 scroll-mt-32 place-items-center rounded-lg text-ink-2 transition-colors hover:bg-muted hover:text-ink print:hidden';

  return (
    <div>
      <button type="button" onClick={onBack} className="-ms-2 mb-3 inline-flex h-11 items-center gap-1.5 rounded-lg px-2 font-semibold hover:bg-muted print:hidden">
        <ArrowLeft className="h-5 w-5 rtl:-scale-x-100" /> {t('trip.title')}
      </button>
      {/* Cartão de embarque da viagem */}
      <header className="panel">
        <h2 className="sr-only">{placesOf(trip)}</h2>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 p-4 lg:gap-x-8 lg:p-6">
          {[...(request.origin ? [request.origin] : []), ...request.destinations].map((place, i) => (
            <Fragment key={i}>
              {i > 0 && <ArrowRight className="h-6 w-6 shrink-0 text-action rtl:-scale-x-100" />}
              <Leg label={request.origin && i === 0 ? t('trip.from') : t('trip.to')} place={place} />
            </Fragment>
          ))}
        </div>
        <div className="perforation" />
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 p-4 text-sm sm:grid-cols-4 lg:px-6 lg:text-base">
          <Datum label={t('trip.start')}>{formatDay(tripDate(request.startDate, 0))}</Datum>
          <Datum label={t('trip.end')}>{formatDay(tripDate(request.endDate, 0))}</Datum>
          <Datum label={t('trip.who')}>{tp('trip.people', request.adults + request.childAges.length)}</Datum>
          <Datum label={t('trip.route')}>{tp('trip.days', plan.days.length)}</Datum>
        </div>
      </header>
      {plan.summary && <p className="mt-4 text-ink-2 lg:max-w-3xl">{plan.summary}</p>}

      {/* No site: dias à esquerda; custo, clima e atalhos dos dias acompanham a rolagem à direita */}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-8">
        <aside className="lg:sticky lg:top-32 lg:col-start-2 lg:row-start-1 lg:self-start">
          <section className="panel mt-4 p-4 lg:p-6">
            <p className="label">{t('trip.total')}</p>
            <p className="text-3xl font-semibold tracking-tight font-mono tabular-nums">
              <span dir="ltr">{home(totals.total) || money(totals.total)}</span>
            </p>
            {home(totals.total) && (
              <p className="font-mono text-sm tabular-nums text-ink-2">
                <span dir="ltr">{money(totals.total)}</span>
              </p>
            )}
            <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
              {(['activities', 'food', 'transport'] as const).map((key) => (
                <div key={key} className="flex justify-between gap-3">
                  <dt className="text-ink-2">{t(`trip.cost.${key}`)}</dt>
                  <dd dir="ltr" className="font-semibold font-mono tabular-nums">
                    {home(totals[key]) || money(totals[key])}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm text-ink-2">{t('trip.notIncluded')}</p>
            <div className="mt-4 grid grid-cols-2 gap-2 print:hidden">
              <Button size="sm" variant="secondary" className="h-12 px-2" onClick={() => downloadTripSheet(trip, fx, i18n)}>
                <FileSpreadsheet className="h-5 w-5 shrink-0" /> {t('trip.exportSheet')}
              </Button>
              <Button size="sm" variant="secondary" className="h-12 px-2" onClick={() => printTrip(trip)}>
                <FileText className="h-5 w-5 shrink-0" /> {t('trip.exportPdf')}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                className="col-span-2 h-12 px-2"
                onClick={() => {
                  downloadTripCalendar(trip, i18n);
                  setCalendarHelp(true);
                }}
              >
                <CalendarPlus className="h-5 w-5 shrink-0" /> {t('trip.exportCalendar')}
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
                        className="font-semibold text-action underline underline-offset-2"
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
            <div className="panel mt-4 px-4 lg:px-6">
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
                  className="h-11 rounded-lg border border-line bg-white px-3.5 text-sm font-semibold transition-colors hover:border-ink-3"
                >
                  {t('trip.day', { n: index + 1 })}
                </button>
              ))}
            </div>
          )}
        </aside>

        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <p className="mt-5 flex items-center gap-2 text-sm text-ink-2 print:hidden">
            <Pencil className="h-4 w-4 shrink-0" /> {t('trip.editHint')}
          </p>
          <ol className="mt-3 space-y-4">
            {plan.days.map((day, index) => {
              // Dia em que se troca de cidade (ou se chega da de origem): mostra o trecho, como um voo
              const previous = index === 0 ? request.origin?.name : plan.days[index - 1].city;
              const moved = Boolean(previous) && previous !== day.city;
              return (
              <li
                key={index}
                ref={(el) => {
                  dayRefs.current[index] = el;
                }}
                className="panel scroll-mt-32"
              >
                <div className="break-after-avoid border-b border-line px-4 py-3 lg:px-6 lg:py-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                    <p className="font-mono text-sm tabular-nums text-ink-2">
                      <span className="font-semibold text-action">{t('trip.day', { n: index + 1 })}</span> · {formatDay(tripDate(request.startDate, index))}
                    </p>
                    <p className="flex min-w-0 items-center gap-1.5 text-sm font-semibold">
                      {moved && (
                        <>
                          {previous} <ArrowRight className="h-4 w-4 shrink-0 text-action rtl:-scale-x-100" />
                        </>
                      )}
                      {day.city}
                    </p>
                  </div>
                  <h3 className="mt-1 text-lg font-bold leading-snug tracking-tight">{day.title}</h3>
                </div>
                <ul className="px-4 pt-4 lg:px-6 lg:pt-5">
                  {day.activities.map((activity, i) => {
                    const open = editing?.day === index && editing.index === i;
                    return (
                      <li key={i} className={cn('break-inside-avoid', open && 'pb-5')}>
                        {open && activityEditor(editing)}
                        {/* Linha do tempo: horário, trilho e passeio, sempre nas mesmas colunas.
                            Com o formulário aberto, o passeio só aparece se a pessoa gerar o PDF */}
                        <div className={cn('grid grid-cols-[4.25rem_0.75rem_minmax(0,1fr)] gap-x-2.5 lg:grid-cols-[5rem_0.75rem_minmax(0,1fr)] lg:gap-x-4', open && 'hidden print:grid')}>
                          <p className={cn('text-sm leading-6', activity.time ? 'whitespace-nowrap font-mono font-semibold tabular-nums' : 'break-words text-ink-2')}>
                            {activity.time ? formatClock(activity.time) : t(`trip.period.${activity.period}`)}
                          </p>
                          <div aria-hidden className="relative">
                            <span className="absolute inset-y-0 start-[5.5px] w-px bg-ink-3/50" />
                            <span className="absolute start-0 top-1.5 h-3 w-3 rounded-full border-2 border-action bg-white" />
                          </div>
                          <div className="min-w-0 pb-5">
                            <div className="flex items-start justify-between gap-1">
                              <p className="min-w-0 break-words font-semibold leading-6">{activity.title}</p>
                              {idle && (
                                <button
                                  type="button"
                                  id={`trip-edit-${index}-${i}`}
                                  aria-label={`${t('trip.editActivity')}: ${activity.title}`}
                                  onClick={() => setEditing({ day: index, index: i })}
                                  className={cn(pencil, '-me-3 -mt-2.5')}
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                            {activity.description && <p className="break-words text-sm text-ink-2">{activity.description}</p>}
                            <div className="mt-1 flex flex-wrap items-center gap-x-4 text-sm">
                              {activity.cost > 0 ? (
                                <span dir="ltr" className="font-mono font-semibold tabular-nums">{price(activity.cost)}</span>
                              ) : (
                                <span className="text-ink-2">{t('trip.noCost')}</span>
                              )}
                              {activity.kind !== 'transfer' && (
                                <a
                                  href={mapUrl(activity.title, day.city)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-[2.25rem] items-center gap-1 font-semibold text-action underline-offset-4 hover:underline print:hidden"
                                >
                                  <MapPin className="h-4 w-4" /> {t('trip.map')}
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                  {editing?.day === index && editing.index === null && (
                    <li className="pb-5 print:hidden">{activityEditor(editing)}</li>
                  )}
                </ul>
                {editingDay === index && (
                  <div className="px-4 pb-4 lg:px-6 lg:pb-6">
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
                <div className={cn('flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line px-4 py-2 lg:px-6 lg:py-3', editingDay === index && 'hidden print:flex')}>
                  <div className="flex items-center gap-1">
                    <p className="text-sm text-ink-2">
                      {t('trip.cost.food')}: <span dir="ltr" className="font-mono font-semibold tabular-nums text-ink">{price(day.food)}</span> · {t('trip.cost.transport')}:{' '}
                      <span dir="ltr" className="font-mono font-semibold tabular-nums text-ink">{price(day.transport)}</span>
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
              );
            })}
          </ol>

          {plan.tips.length > 0 && (
            <section className="mt-6">
              <SectionHeading title={t('trip.tips')} />
              <div className="panel divide-y divide-line px-4 lg:px-6">
              {plan.tips.map((tip, i) => (
                <ListRow key={i} icon={<IconCircle><Lightbulb className="h-5 w-5" /></IconCircle>} title={<span className="font-normal">{tip}</span>} />
              ))}
              </div>
            </section>
          )}

          <p className="mt-4 rounded-lg border border-tourist-line bg-tourist-soft p-4 text-sm text-tourist">{t('trip.disclaimer')}</p>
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
