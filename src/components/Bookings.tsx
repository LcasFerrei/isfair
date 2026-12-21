import { useId, useState, type ReactNode } from 'react';
import { useI18n } from '../i18n';
import { sortBookings, useBookings, type BookingKind, type SavedBooking } from '../lib/bookings';
import { cn } from '../lib/cn';
import { formatDayShort, formatMoney, parseMoney, sanitizeMoneyInput } from '../lib/format';
import { tripDate } from '../lib/tripConfig';
import { today } from '../lib/tripDraft';
import { Bed, BookmarkPlus, Car, CheckCircle2, Plane, Trash2 } from './icons';
import { Button } from './ui/Button';

export const BOOKING_ICON: Record<BookingKind, typeof Plane> = { flight: Plane, hotel: Bed, car: Car };

/** "10 jan. – 17 jan." (ou só a ida) */
export const bookingDates = (b: Pick<SavedBooking, 'start' | 'end'>) =>
  b.end ? `${formatDayShort(tripDate(b.start, 0))} – ${formatDayShort(tripDate(b.end, 0))}` : formatDayShort(tripDate(b.start, 0));

interface BookingSaverProps {
  kind: BookingKind;
  title: string;
  start: string;
  end?: string;
  /** Moedas para o valor; a primeira vem marcada */
  currencies: string[];
}

/**
 * Depois de reservar no site parceiro, a pessoa volta e salva a reserva aqui (o parceiro não avisa o app).
 * Fica embaixo da busca, sem janela por cima: um convite que abre os campos no lugar.
 */
export function BookingSaver({ kind, title, start, end, currencies }: BookingSaverProps) {
  const { t } = useI18n();
  const { add } = useBookings();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [provider, setProvider] = useState('');
  const [code, setCode] = useState('');
  const [price, setPrice] = useState('');
  const options = [...new Set(currencies.filter(Boolean))];
  const [currency, setCurrency] = useState(options[0] ?? 'USD');

  const save = () => {
    const value = parseMoney(price);
    add({
      kind,
      title,
      start,
      end,
      provider: provider.trim() || undefined,
      code: code.trim().toUpperCase() || undefined,
      price: Number.isFinite(value) && value > 0 ? value : undefined,
      currency: Number.isFinite(value) && value > 0 ? currency : undefined,
    });
    setOpen(false);
    setSaved(true);
    setProvider('');
    setCode('');
    setPrice('');
  };

  if (!open) {
    return (
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-dashed border-line pt-4">
        <p role="status" className={cn('min-w-0 flex-1 text-sm', saved ? 'flex items-center gap-1.5 font-semibold text-fair' : 'text-ink-2')}>
          {saved && <CheckCircle2 className="h-5 w-5 shrink-0" />}
          {t(saved ? 'book.saved' : 'book.prompt')}
        </p>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setSaved(false);
            setOpen(true);
          }}
        >
          <BookmarkPlus className="h-5 w-5" />
          {t('book.save')}
        </Button>
      </div>
    );
  }

  const Icon = BOOKING_ICON[kind];
  return (
    <form
      className="mt-4 border-t border-dashed border-line pt-4 motion-safe:animate-fade-in"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <p className="flex items-center gap-2 font-semibold">
        <Icon className="h-5 w-5 shrink-0 text-navy" />
        <bdi>{title}</bdi>
        <span className="font-mono text-sm font-normal text-ink-2 tabular-nums">{bookingDates({ start, end })}</span>
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <Field label={t(`book.provider.${kind}`)} htmlFor={`${id}-provider`}>
          <input
            id={`${id}-provider`}
            autoFocus
            autoComplete="off"
            maxLength={80}
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            className="w-full bg-transparent font-semibold outline-none"
          />
        </Field>
        <Field label={t('book.code')} htmlFor={`${id}-code`}>
          <input
            id={`${id}-code`}
            dir="ltr"
            autoComplete="off"
            autoCapitalize="characters"
            maxLength={40}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full bg-transparent font-mono font-semibold uppercase outline-none"
          />
        </Field>
        <Field label={t('book.price')} htmlFor={`${id}-price`} className="sm:col-span-2 lg:col-span-1">
          <div dir="ltr" className="flex items-center gap-2">
            <input
              id={`${id}-price`}
              inputMode="decimal"
              autoComplete="off"
              placeholder="0,00"
              value={price}
              onChange={(e) => setPrice(sanitizeMoneyInput(e.target.value))}
              className="w-full min-w-0 bg-transparent font-mono font-semibold tabular-nums outline-none placeholder:text-ink-3"
            />
            {options.length > 1 ? (
              <select
                aria-label={t('book.currency')}
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="bg-transparent font-mono text-sm font-semibold outline-none"
              >
                {options.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            ) : (
              <span className="font-mono text-sm font-semibold text-ink-2">{currency}</span>
            )}
          </div>
        </Field>
      </div>
      <p className="mt-2 text-sm text-ink-2">{t('book.hint')}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="submit">{t('book.confirm')}</Button>
        <Button variant="ghost" onClick={() => setOpen(false)}>
          {t('common.cancel')}
        </Button>
      </div>
    </form>
  );
}

function Field({ label, htmlFor, className, children }: { label: string; htmlFor: string; className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        'flex h-14 flex-col justify-center rounded-lg border border-line bg-muted px-3 focus-within:border-action focus-within:bg-white focus-within:ring-1 focus-within:ring-action',
        className,
      )}
    >
      <label htmlFor={htmlFor} className="text-xs text-ink-2">
        {label}
      </label>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */

/** Reservas salvas, próximas primeiro. Sem `kind`, todas. */
export function BookingList({ kind, limit, className }: { kind?: BookingKind; limit?: number; className?: string }) {
  const { bookings, remove } = useBookings();
  const [confirming, setConfirming] = useState<string | null>(null);
  const list = sortBookings(
    bookings.filter((b) => !kind || b.kind === kind),
    today(),
  ).slice(0, limit);
  if (list.length === 0) return null;

  return (
    <ul className={cn('divide-y divide-line', className)}>
      {list.map((b) => (
        <BookingRow
          key={b.id}
          booking={b}
          confirming={confirming === b.id}
          onAsk={() => setConfirming(confirming === b.id ? null : b.id)}
          onRemove={() => {
            remove(b.id);
            setConfirming(null);
          }}
        />
      ))}
    </ul>
  );
}

function BookingRow({ booking: b, confirming, onAsk, onRemove }: { booking: SavedBooking; confirming: boolean; onAsk: () => void; onRemove: () => void }) {
  const { t } = useI18n();
  const Icon = BOOKING_ICON[b.kind];
  const past = (b.end ?? b.start) < today();
  const details = [b.provider, b.code].filter(Boolean);

  return (
    <li className={cn('flex items-center gap-3 py-3', past && 'opacity-60')}>
      <Icon className="h-6 w-6 shrink-0 text-navy" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">
          <bdi>{b.title}</bdi>
          <span className="ms-2 text-xs font-medium text-ink-2">{t(`book.kind.${b.kind}`)}</span>
        </p>
        <p className="truncate text-sm text-ink-2">
          <span className="font-mono text-xs tabular-nums">{bookingDates(b)}</span>
          {details.length > 0 && (
            <>
              {' · '}
              {b.provider}
              {b.provider && b.code && ' · '}
              {b.code && (
                <bdi dir="ltr" className="font-mono text-xs font-semibold text-ink">
                  {b.code}
                </bdi>
              )}
            </>
          )}
        </p>
      </div>
      {b.price !== undefined && b.currency && !confirming && (
        <bdi dir="ltr" className="shrink-0 font-mono text-sm font-semibold tabular-nums">
          {formatMoney(b.price, b.currency)}
        </bdi>
      )}
      {confirming ? (
        <span className="flex shrink-0 gap-1">
          <Button size="sm" className="!bg-abusive !text-white" onClick={onRemove}>
            {t('book.remove')}
          </Button>
          <Button size="sm" variant="ghost" onClick={onAsk}>
            {t('common.cancel')}
          </Button>
        </span>
      ) : (
        <button
          type="button"
          onClick={onAsk}
          aria-label={`${t('book.remove')}: ${b.title}`}
          className="-me-2 grid h-11 w-11 shrink-0 place-items-center rounded-lg text-ink-3 transition-colors hover:bg-muted hover:text-abusive"
        >
          <Trash2 className="h-5 w-5" />
        </button>
      )}
    </li>
  );
}
