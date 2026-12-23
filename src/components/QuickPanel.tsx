import { useEffect, useState, type ReactNode } from 'react';
import { DEFAULT_CITY, getCity } from '../data/cities';
import { PRODUCTS, detectCurrency } from '../data/mockData';
import { WALLET_CURRENCIES } from '../data/money';
import { localCurrencyFor } from '../data/worldCurrencies';
import { useLiveRates } from '../hooks/useLiveRates';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useI18n, type UiKey } from '../i18n';
import { walletTotal } from '../lib/cash';
import { CAR_SITE, HOTEL_SITE, carUrl, flightUrl, hotelUrl } from '../lib/bookingLinks';
import { cityCode } from '../lib/cityCode';
import { BookingSaver } from './Bookings';
import { cn } from '../lib/cn';
import { formatFx, formatMoney } from '../lib/format';
import { setStartAt, type StartAt } from '../lib/startTab';
import { MAX_ADULTS } from '../lib/tripConfig';
import { EMPTY_DRAFT, TRIP_DRAFT_KEY, validDates, type Draft } from '../lib/tripDraft';
import { useRouter } from '../router';
import type { City, CurrencyCode, Wallet, WalletCurrency } from '../types';
import { CityAutocomplete } from './CityAutocomplete';
import { DateRow } from './DateRow';
import { ArrowRight, Bed, Camera, Car, ExternalLink, Luggage, Plane, ScanLine, Wallet as WalletIcon, type IconType } from './icons';
import { Button } from './ui/Button';
import { Datum } from './ui/Section';
import { ProductIcon } from './ProductIcon';
import { cityName } from '../data/cityNames';

export type PanelTab = 'price' | 'trip' | 'flight' | 'hotel' | 'car' | 'wallet';

export const PANEL_TABS: { id: PanelTab; label: UiKey; icon: IconType }[] = [
  { id: 'price', label: 'menu.checkPrice', icon: ScanLine },
  { id: 'trip', label: 'home.trips', icon: Luggage },
  { id: 'flight', label: 'home.flight', icon: Plane },
  { id: 'hotel', label: 'home.hotel', icon: Bed },
  { id: 'car', label: 'home.car', icon: Car },
  { id: 'wallet', label: 'nav.wallet', icon: WalletIcon },
];

/** Acesso rápido da página inicial, como o "Comprar / Check-in / Status do voo" das companhias aéreas. */
interface QuickPanelProps {
  tab: PanelTab;
  onTabChange: (tab: PanelTab) => void;
  /** Muda quando alguém de fora grava o rascunho da viagem (foto do carrossel): o conteúdo relê o rascunho */
  draftVersion?: number;
}

export function QuickPanel({ tab, onTabChange, draftVersion = 0 }: QuickPanelProps) {
  const { t } = useI18n();
  const { navigate } = useRouter();
  // Hotel e carro dividem a cidade e as datas: quem procura um costuma procurar o outro
  const [stay, setStay] = useState<Stay>(firstStay);
  const [flight, setFlight] = useState<Flight>(firstFlight);
  // Destino novo vindo da foto: hotel e carro passam a usar a mesma cidade (datas e hóspedes ficam)
  useEffect(() => {
    if (draftVersion === 0) return;
    const { city } = firstStay();
    if (city) setStay((s) => ({ ...s, city }));
    const { to } = firstFlight();
    if (to) setFlight((f) => ({ ...f, to }));
  }, [draftVersion]);

  const start = (at: StartAt) => {
    setStartAt(at);
    navigate('app');
  };

  return (
    <section className="panel text-ink" aria-label={t('landing.openApp')}>
      <div role="tablist" className="grid grid-cols-6 border-b border-line sm:flex">
        {PANEL_TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`quick-tab-${id}`}
            aria-selected={tab === id}
            aria-controls="quick-panel"
            onClick={() => onTabChange(id)}
            className={cn(
              'relative -mb-px flex min-h-[72px] min-w-0 flex-col items-center justify-start gap-1 px-0.5 after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:bg-action after:transition-transform after:duration-300 pb-2 pt-3 text-center text-[11px] font-semibold leading-tight transition-colors sm:min-h-[60px] sm:flex-1 sm:flex-row sm:justify-center sm:gap-2 sm:px-3 sm:py-2 sm:text-sm lg:flex-none lg:px-6 lg:text-base',
              tab === id ? 'text-action' : 'text-ink-2 after:scale-x-0 hover:text-ink',
            )}
          >
            <Icon className="h-5 w-5 shrink-0" />
            {t(label)}
          </button>
        ))}
      </div>
      <div id="quick-panel" role="tabpanel" aria-labelledby={`quick-tab-${tab}`} className="p-4 sm:p-6">
        <div key={`${tab}:${draftVersion}`} className="motion-safe:animate-fade-in">
          {tab === 'price' && <PriceTab onStart={start} />}
          {tab === 'trip' && <TripTab onStart={start} />}
          {tab === 'flight' && <FlightTab flight={flight} onChange={setFlight} />}
          {(tab === 'hotel' || tab === 'car') && <StayTab kind={tab} stay={stay} onChange={setStay} />}
          {tab === 'wallet' && <WalletTab onStart={start} />}
        </div>
      </div>
    </section>
  );
}

interface TabProps {
  onStart: (at: StartAt) => void;
}

/** Campos à esquerda e botão à direita; no celular, empilhados com o botão na largura toda */
function Row({ children, action }: { children: ReactNode; action: ReactNode }) {
  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-stretch lg:gap-4">
      {children}
      {action}
    </div>
  );
}

const CTA = 'w-full lg:w-auto lg:min-w-[220px]';

function PriceTab({ onStart }: TabProps) {
  const { t, productShort, productUnit } = useI18n();
  const [storedCity, setCity] = useLocalStorage<City>('isfair:city-v2', DEFAULT_CITY);
  const [currency] = useLocalStorage<CurrencyCode>('isfair:currency', detectCurrency());
  const { rates } = useLiveRates();
  const city = storedCity.curated ? getCity(storedCity.id) : storedCity;
  const local = city.currency ?? localCurrencyFor(city.countryCode);
  const rate = formatFx(currency, local, rates);
  const products = PRODUCTS.filter((p) => p.quick && (local === 'BRL' || p.global)).slice(0, 4);

  return (
    <>
      <Row
        action={
          <Button size="lg" className={CTA} onClick={() => onStart({ tab: 'scanner' })}>
            <Camera className="h-5 w-5" /> {t('menu.checkPrice')}
          </Button>
        }
      >
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-6">
          <CityAutocomplete
            id="quick-city"
            label={t('settings.city')}
            showLabel
            placeholder={t('trip.cityPlaceholder')}
            value={city}
            // Apagar o campo não muda a cidade: ela só troca ao escolher outra
            onChange={(next) => next && setCity(next.currency ? next : { ...next, currency: localCurrencyFor(next.countryCode) })}
          />
          <Datum label={t('settings.currency')} className="self-center">
            <span className="flex flex-wrap items-baseline gap-x-3">
              <bdi dir="ltr">{currency === local ? currency : `${currency} → ${local}`}</bdi>
              {rate && (
                <bdi dir="ltr" className="text-sm font-medium text-ink-2">
                  {rate}
                </bdi>
              )}
            </span>
          </Datum>
        </div>
      </Row>
      <p className="label mt-5 border-t border-line pt-4">{t('scanner.quickTitle')}</p>
      <ul className="mt-1 grid grid-cols-2 gap-x-4 lg:grid-cols-4">
        {products.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onStart({ tab: 'scanner', productId: p.id })}
              className="group flex min-h-[52px] w-full items-center gap-2.5 text-start"
            >
              <ProductIcon productId={p.id} className="group-hover:text-action" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold group-hover:text-action">{productShort(p)}</span>
                <span className="block truncate text-xs text-ink-2">{productUnit(p)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Só leitura: quem grava (e migra a carteira antiga) é o app */
function readWallets(): Partial<Record<WalletCurrency, Wallet>> {
  try {
    const raw = localStorage.getItem('isfair:wallets');
    if (raw) return JSON.parse(raw) as Partial<Record<WalletCurrency, Wallet>>;
    const legacy = localStorage.getItem('isfair:wallet');
    return legacy ? { BRL: JSON.parse(legacy) as Wallet } : {};
  } catch {
    return {};
  }
}

function WalletTab({ onStart }: TabProps) {
  const { t } = useI18n();
  const [wallets] = useState(readWallets);
  const balances = WALLET_CURRENCIES.map((code) => ({ code, cents: walletTotal(wallets[code] ?? {}) })).filter((b) => b.cents > 0);
  const empty = balances.length === 0;

  return (
    <Row
      action={
        <Button size="lg" className={CTA} onClick={() => onStart({ tab: 'cash' })}>
          <WalletIcon className="h-5 w-5" /> {t(empty ? 'wallet.addMoney' : 'menu.myWallet')}
        </Button>
      }
    >
      {empty ? (
        <div className="self-center">
          <p className="font-semibold">{t('wallet.emptyTitle')}</p>
          <p className="mt-0.5 text-sm text-ink-2">{t('wallet.emptyText')}</p>
        </div>
      ) : (
        <div className="flex flex-wrap gap-x-8 gap-y-3 self-center">
          {balances.slice(0, 4).map(({ code, cents }) => (
            <Datum key={code} label={code} className="text-2xl">
              <bdi dir="ltr">{formatMoney(cents / 100, code)}</bdi>
            </Datum>
          ))}
        </div>
      )}
    </Row>
  );
}

function TripTab({ onStart }: TabProps) {
  const { t } = useI18n();
  const [draft, setDraft] = useLocalStorage<Draft>(TRIP_DRAFT_KEY, EMPTY_DRAFT);
  const origin = draft.origin ?? null;
  const to = draft.stops[0]?.city ?? null;
  const dates = validDates([draft.stops[0]?.arrival ?? '', draft.endDate]);

  return (
    <Row
      action={
        <Button size="lg" className={CTA} onClick={() => onStart({ tab: 'trip' })}>
          {t('trip.create')} <ArrowRight className="h-5 w-5 rtl:-scale-x-100" />
        </Button>
      }
    >
      <DateRow
        dates={dates}
        fields={[0, 1]}
        short
        onChange={(next) => {
          const [arrival, endDate] = validDates(next);
          setDraft((d) => ({ ...d, multi: false, endDate, stops: d.stops.map((s, i) => (i === 0 ? { ...s, arrival } : s)) }));
        }}
      >
        {(dateFields) => (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1.3fr)_1fr_1fr]">
            <div className="col-span-2 sm:col-span-1">
              <CityAutocomplete
                id="quick-from"
                label={t('trip.from')}
                showLabel
                placeholder={t('trip.fromPlaceholder')}
                value={origin}
                exclude={to ? [to] : []}
                onChange={(city) => setDraft((d) => ({ ...d, origin: city }))}
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <CityAutocomplete
                id="quick-to"
                label={t('trip.to')}
                showLabel
                placeholder={t('trip.toPlaceholder')}
                value={to}
                exclude={origin ? [origin] : []}
                // Aqui só há um destino: volta para o modo simples, sem apagar as outras paradas do rascunho
                onChange={(city) => setDraft((d) => ({ ...d, multi: false, stops: d.stops.map((s, i) => (i === 0 ? { ...s, city } : s)) }))}
              />
            </div>
            {dateFields}
          </div>
        )}
      </DateRow>
    </Row>
  );
}

export interface Stay {
  city: City | null;
  /** Entrada e saída, ou retirada e devolução */
  dates: string[];
  adults: number;
}

/** Começa com o destino da viagem que a pessoa já estava montando, se houver */
export function firstStay(): Stay {
  let city: City | null = null;
  try {
    const draft = JSON.parse(localStorage.getItem(TRIP_DRAFT_KEY) ?? 'null') as Draft | null;
    city = draft?.stops?.[0]?.city ?? null;
  } catch {
    // Rascunho ilegível: começa vazio
  }
  return { city, dates: ['', ''], adults: 2 };
}

interface StayTabProps {
  kind: 'hotel' | 'car';
  stay: Stay;
  onChange: (stay: Stay) => void;
}

/** Hotel ou carro: a busca abre já preenchida no site parceiro, em outra aba */
export function StayTab({ kind, stay, onChange }: StayTabProps) {
  const { t, lang } = useI18n();
  const { city, dates, adults } = stay;
  const [start, end] = dates;
  const hotel = kind === 'hotel';
  const url = city && start && end ? (hotel ? hotelUrl(city, start, end, adults, lang) : carUrl(city, start, end)) : null;

  return (
    <>
      <Row
        action={
          <Button size="lg" className={CTA} disabled={!url} onClick={() => url && window.open(url, '_blank', 'noopener,noreferrer')}>
            {t(hotel ? 'home.searchHotel' : 'home.searchCar')} <ExternalLink className="h-5 w-5 rtl:-scale-x-100" />
          </Button>
        }
      >
        <DateRow
          dates={dates}
          fields={[0, 1]}
          booking={hotel ? [t('home.checkin'), t('home.checkout')] : [t('home.pickup'), t('home.dropoff')]}
          // Mudar o início para depois do fim apaga o fim
          onChange={([from, to]) => onChange({ ...stay, dates: [from, to > from ? to : ''] })}
        >
          {(dateFields) => (
            <div className={cn('grid grid-cols-2 gap-3', hotel ? 'lg:grid-cols-[minmax(0,1.5fr)_1fr_1fr_6.5rem]' : 'lg:grid-cols-[minmax(0,1.5fr)_1fr_1fr]')}>
              <div className="col-span-2 lg:col-span-1">
                <CityAutocomplete
                  id="quick-stay"
                  label={t(hotel ? 'settings.city' : 'home.pickupCity')}
                  showLabel
                  placeholder={t('trip.cityPlaceholder')}
                  value={city}
                  onChange={(next) => onChange({ ...stay, city: next })}
                />
              </div>
              {dateFields}
              {hotel && (
                <label className="col-span-2 flex h-14 flex-col justify-center rounded-lg border border-line bg-muted px-3 focus-within:border-action focus-within:ring-1 focus-within:ring-action lg:col-span-1">
                  <span className="text-xs text-ink-2">{t('trip.adults')}</span>
                  <select
                    value={adults}
                    onChange={(e) => onChange({ ...stay, adults: Number(e.target.value) })}
                    className="-ms-1 w-full bg-transparent font-mono text-[15px] font-semibold outline-none"
                  >
                    {Array.from({ length: MAX_ADULTS }, (_, i) => (
                      <option key={i} value={i + 1}>
                        {i + 1}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          )}
        </DateRow>
      </Row>
      <p role="status" className="mt-3 text-sm text-ink-2">
        {url ? t('home.opensPartner', { site: hotel ? HOTEL_SITE : CAR_SITE }) : t('home.missing')}
      </p>
      {url && city && <BookingSaver kind={kind} title={cityName(city.name)} start={start} end={end} currencies={[readHomeCurrency(), city.currency]} />}
    </>
  );
}

/** Moeda de casa escolhida no app; quem grava é o app */
function readHomeCurrency(): string {
  try {
    return (JSON.parse(localStorage.getItem('isfair:currency') ?? 'null') as string | null) ?? detectCurrency();
  } catch {
    return detectCurrency();
  }
}

export interface Flight {
  from: City | null;
  to: City | null;
  /** Ida e volta (a volta fica vazia em "só ida") */
  dates: string[];
  oneWay: boolean;
}

/** Começa com a origem e o destino da viagem que a pessoa já estava montando, se houver */
export function firstFlight(): Flight {
  let from: City | null = null;
  let to: City | null = null;
  try {
    const draft = JSON.parse(localStorage.getItem(TRIP_DRAFT_KEY) ?? 'null') as Draft | null;
    from = draft?.origin ?? null;
    to = draft?.stops?.[0]?.city ?? null;
  } catch {
    // Rascunho ilegível: começa vazio
  }
  return { from, to, dates: ['', ''], oneWay: false };
}

const placeLabel = (city: City) => cityCode(city) ?? cityName(city.name);

/** Passagens: a busca abre já preenchida no Google Voos, em outra aba */
export function FlightTab({ flight, onChange }: { flight: Flight; onChange: (flight: Flight) => void }) {
  const { t, lang } = useI18n();
  const { from, to, dates, oneWay } = flight;
  const [depart, back] = dates;
  const home = readHomeCurrency();
  const ready = from && to && depart && (oneWay || back);
  const url = ready ? flightUrl(from, to, depart, oneWay ? null : back, lang, home) : null;

  return (
    <>
      <div role="radiogroup" aria-label={t('home.flight')} className="mb-3 flex gap-2">
        {([false, true] as const).map((value) => (
          <button
            key={String(value)}
            type="button"
            role="radio"
            aria-checked={oneWay === value}
            onClick={() => onChange({ ...flight, oneWay: value })}
            className={cn(
              'h-11 rounded-full border px-4 text-sm font-semibold transition-colors',
              oneWay === value ? 'border-action bg-action-soft text-action' : 'border-line bg-white text-ink-2 hover:border-ink-3',
            )}
          >
            {t(value ? 'home.oneWay' : 'home.roundTrip')}
          </button>
        ))}
      </div>
      <Row
        action={
          <Button size="lg" className={CTA} disabled={!url} onClick={() => url && window.open(url, '_blank', 'noopener,noreferrer')}>
            {t('home.searchFlight')} <ExternalLink className="h-5 w-5 rtl:-scale-x-100" />
          </Button>
        }
      >
        <DateRow
          key={oneWay ? 'one' : 'round'}
          dates={oneWay ? [depart] : dates}
          fields={oneWay ? [0] : [0, 1]}
          booking={oneWay ? [t('home.depart'), ''] : [t('home.depart'), t('home.return')]}
          onChange={(next) => onChange({ ...flight, dates: oneWay ? [next[0], back] : [next[0], next[1] >= next[0] ? next[1] : ''] })}
        >
          {(dateFields) => (
            <div className={cn('grid grid-cols-2 gap-3', oneWay ? 'lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1.3fr)_1fr]' : 'lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1.3fr)_1fr_1fr]')}>
              <div className="col-span-2 sm:col-span-1">
                <CityAutocomplete
                  id="quick-flight-from"
                  label={t('trip.from')}
                  showLabel
                  placeholder={t('trip.fromPlaceholder')}
                  value={from}
                  exclude={to ? [to] : []}
                  onChange={(city) => onChange({ ...flight, from: city })}
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <CityAutocomplete
                  id="quick-flight-to"
                  label={t('trip.to')}
                  showLabel
                  placeholder={t('trip.toPlaceholder')}
                  value={to}
                  exclude={from ? [from] : []}
                  onChange={(city) => onChange({ ...flight, to: city })}
                />
              </div>
              <div className={cn('contents', oneWay && '[&>*]:col-span-2 [&>*]:sm:col-span-1')}>{dateFields}</div>
            </div>
          )}
        </DateRow>
      </Row>
      <p role="status" className="mt-3 text-sm text-ink-2">
        {url ? t('home.opensPartner', { site: t('home.flightSite') }) : t('home.missingFlight')}
      </p>
      {url && from && to && (
        <BookingSaver
          kind="flight"
          title={`${placeLabel(from)} → ${placeLabel(to)}`}
          start={depart}
          end={oneWay ? undefined : back}
          currencies={[home, to.currency, from.currency]}
        />
      )}
    </>
  );
}
