import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Trash2 } from './icons';
import { useI18n } from '../i18n';
import { cn } from '../lib/cn';
import { currencySymbol, formatDay, parseMoney, sanitizeMoneyInput, toInputValue } from '../lib/format';
import { TRIP_PERIODS, tripDate } from '../lib/tripConfig';
import { periodOfTime, type ActivitySpot } from '../lib/tripEdit';
import type { Trip, TripActivity, TripDay, TripPeriod } from '../types';
import { Button } from './ui/Button';

const input =
  'mt-1.5 block w-full min-w-0 rounded-lg border border-line bg-white px-3.5 text-base outline-none transition-shadow placeholder:text-ink-3 focus:ring-2 focus:ring-action';

/** Campo vazio ou inválido vale 0 (grátis) */
const amount = (text: string) => {
  const value = parseMoney(text);
  return Number.isFinite(value) && value > 0 ? Math.round(value * 100) / 100 : 0;
};
const amountText = (value: number) => (value > 0 ? toInputValue(value) : '');

function Field({ id, label, children }: { id?: string; label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="text-sm font-medium text-ink-2">
        {label}
      </label>
      {children}
    </div>
  );
}

function MoneyInput({ id, currency, value, onChange }: { id: string; currency: string; value: string; onChange: (value: string) => void }) {
  return (
    // Valores em dinheiro ficam sempre da esquerda para a direita, também em árabe
    <div dir="ltr" className="mt-1.5 flex h-12 items-center gap-2 rounded-lg border border-line bg-white px-3.5 transition-shadow focus-within:ring-2 focus-within:ring-action">
      <span className="text-sm font-semibold text-ink-2">{currencySymbol(currency)}</span>
      <input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        placeholder="0"
        value={value}
        onChange={(e) => onChange(sanitizeMoneyInput(e.target.value))}
        className="w-full min-w-0 bg-transparent text-base font-semibold font-mono tabular-nums outline-none placeholder:text-ink-3"
      />
    </div>
  );
}

interface InlineFormProps {
  label: string;
  /** Põe o cursor no primeiro campo (no celular isso abre o teclado) */
  focusFirst?: boolean;
  disabled?: boolean;
  onSubmit: () => void;
  onCancel: () => void;
  /** Botão extra no fim da linha */
  extra?: ReactNode;
  children: ReactNode;
}

/** Formulário que abre dentro do próprio roteiro, no lugar do que está sendo mudado. */
function InlineForm({ label, focusFirst, disabled, onSubmit, onCancel, extra, children }: InlineFormProps) {
  const { t } = useI18n();
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const form = ref.current;
    if (!form) return;
    (focusFirst ? form.querySelector('input') : form)?.focus({ preventScroll: true });
    form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [focusFirst]);

  return (
    <form
      ref={ref}
      tabIndex={-1}
      aria-label={label}
      onSubmit={(e) => {
        e.preventDefault();
        if (!disabled) onSubmit();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onCancel();
      }}
      className="scroll-mb-28 scroll-mt-32 space-y-4 rounded-xl border border-action bg-ground p-4 outline-none lg:scroll-mb-6 lg:scroll-mt-32 lg:p-5 print:hidden"
    >
      {children}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" className="h-11 rounded-lg px-6" disabled={disabled}>
          {t('trip.save')}
        </Button>
        <Button variant="ghost" className="h-11 rounded-lg hover:bg-muted-2" onClick={onCancel}>
          {t('common.cancel')}
        </Button>
        {extra}
      </div>
    </form>
  );
}

interface ActivityEditorProps {
  trip: Trip;
  spot: ActivitySpot;
  /** Dias que ainda aceitam mais um passeio */
  hasRoom: (day: number) => boolean;
  onCancel: () => void;
  onSave: (day: number, activity: TripActivity) => void;
  onDelete: () => void;
}

/** Cria ou muda um passeio: nome, dia, horário, valor. Montar só quando for abrir. */
export function ActivityEditor({ trip, spot, hasRoom, onCancel, onSave, onDelete }: ActivityEditorProps) {
  const { t } = useI18n();
  const { plan, request } = trip;
  const original = spot.index === null ? null : plan.days[spot.day].activities[spot.index];
  const [title, setTitle] = useState(original?.title ?? '');
  const [description, setDescription] = useState(original?.description ?? '');
  const [day, setDay] = useState(spot.day);
  const [time, setTime] = useState(original?.time ?? '');
  const [period, setPeriod] = useState<TripPeriod>(original?.period ?? 'morning');
  const [cost, setCost] = useState(amountText(original?.cost ?? 0));
  const [confirming, setConfirming] = useState(false);
  const kind = original?.kind ?? 'sight';

  const submit = () =>
    onSave(day, {
      kind,
      title: title.trim(),
      description: description.trim(),
      time: time || undefined,
      period: time ? periodOfTime(time) : period,
      cost: amount(cost),
    });

  return (
    <InlineForm
      label={t(original ? 'trip.editActivity' : 'trip.addActivity')}
      focusFirst={!original}
      disabled={!title.trim()}
      onSubmit={submit}
      onCancel={onCancel}
      extra={
        original && (
          <Button
            variant="ghost"
            className={cn('ms-auto h-11 rounded-lg text-abusive-text hover:bg-muted-2', confirming && 'bg-abusive text-white hover:bg-abusive')}
            onBlur={() => setConfirming(false)}
            onClick={() => (confirming ? onDelete() : setConfirming(true))}
          >
            {confirming ? (
              t('common.confirm')
            ) : (
              <>
                <Trash2 className="h-5 w-5 sm:hidden" aria-hidden />
                <span className="sr-only sm:not-sr-only">{t('trip.activityDelete')}</span>
              </>
            )}
          </Button>
        )
      }
    >
      <Field id="activity-title" label={t('trip.activityName')}>
        <input id="activity-title" value={title} maxLength={100} autoComplete="off" onChange={(e) => setTitle(e.target.value)} className={cn(input, 'h-12 font-semibold')} />
      </Field>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-[1.3fr_1fr_1fr]">
        <div className="col-span-2 min-w-0 xl:col-span-1">
          <Field id="activity-day" label={t('trip.col.day')}>
            <select id="activity-day" value={day} onChange={(e) => setDay(Number(e.target.value))} className={cn(input, 'h-12 font-semibold')}>
              {plan.days.map((_, i) => (
                <option key={i} value={i} disabled={i !== spot.day && !hasRoom(i)}>
                  {t('trip.day', { n: i + 1 })} · {formatDay(tripDate(request.startDate, i))}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field id="activity-time" label={t('trip.activityTime')}>
          <input id="activity-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} className={cn(input, 'h-12 appearance-none font-semibold')} />
        </Field>
        <Field id="activity-cost" label={t('trip.activityCost')}>
          <MoneyInput id="activity-cost" currency={plan.currency} value={cost} onChange={setCost} />
        </Field>
      </div>
      {(kind === 'meal' || kind === 'transfer') && <p className="!mt-2 text-sm text-ink-2">{t(kind === 'meal' ? 'trip.mealHint' : 'trip.transferHint')}</p>}

      {time ? (
        <button type="button" onClick={() => setTime('')} className="text-sm font-semibold underline underline-offset-2">
          {t('trip.noTime')}
        </button>
      ) : (
        <div role="group" aria-label={t('trip.activityPeriod')} className="flex flex-wrap gap-2">
          {TRIP_PERIODS.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={p === period}
              onClick={() => setPeriod(p)}
              className={cn('h-11 rounded-lg px-4 text-sm font-semibold transition-colors', p === period ? 'bg-petrol text-white' : 'border border-line bg-white hover:border-ink-3')}
            >
              {t(`trip.period.${p}`)}
            </button>
          ))}
        </div>
      )}

      <Field id="activity-description" label={t('trip.activityDescription')}>
        <textarea
          id="activity-description"
          rows={2}
          maxLength={300}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={cn(input, 'resize-none py-3')}
        />
      </Field>
    </InlineForm>
  );
}

interface DayEditorProps {
  day: TripDay;
  currency: string;
  onCancel: () => void;
  onSave: (patch: Pick<TripDay, 'title' | 'food' | 'transport'>) => void;
}

/** Título do dia e os gastos que não são de um passeio só. */
export function DayEditor({ day, currency, onCancel, onSave }: DayEditorProps) {
  const { t } = useI18n();
  const [title, setTitle] = useState(day.title);
  const [food, setFood] = useState(amountText(day.food));
  const [transport, setTransport] = useState(amountText(day.transport));

  return (
    <InlineForm
      label={t('trip.editDay')}
      onSubmit={() => onSave({ title: title.trim() || day.title, food: amount(food), transport: amount(transport) })}
      onCancel={onCancel}
    >
      <Field id="day-title" label={t('trip.dayTitle')}>
        <input id="day-title" value={title} maxLength={80} autoComplete="off" onChange={(e) => setTitle(e.target.value)} className={cn(input, 'h-12 font-semibold')} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field id="day-food" label={t('trip.cost.food')}>
          <MoneyInput id="day-food" currency={currency} value={food} onChange={setFood} />
        </Field>
        <Field id="day-transport" label={t('trip.cost.transport')}>
          <MoneyInput id="day-transport" currency={currency} value={transport} onChange={setTransport} />
        </Field>
      </div>
    </InlineForm>
  );
}
