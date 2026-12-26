import type { ReactNode } from 'react';
import {
  ArrowRight,
  ArrowsExchange,
  ArrowUpRight,
  Bed,
  Car,
  ChevronRight,
  MapPin,
  PlaneDeparture,
  Plane,
  Receipt,
  BookmarkPlus,
  ScanLine,
  Smartphone,
  Wallet as WalletIcon,
} from '../components/icons';
import { Leg } from '../components/TripTicket';
import { AdSlot } from '../components/AdSlot';
import { ItemThumb } from '../components/DetectedItem';
import { Button } from '../components/ui/Button';
import { Datum, PageTitle } from '../components/ui/Section';
import { Stamp } from '../components/ui/Stamp';
import { cityOf } from '../data/cities';
import { findProduct } from '../data/mockData';
import { MOBILE_PAY } from '../data/mobilePay';
import { tipCustom } from '../data/tipping';
import type { TripsState } from '../hooks/useTrips';
import { useI18n } from '../i18n';
import { CAR_PARTNER, CAR_SITE, carUrl, flightUrl, HOTEL_PARTNER, HOTEL_SITE, hotelUrl } from '../lib/bookingLinks';
import { BookingList } from '../components/Bookings';
import { useBookings } from '../lib/bookings';
import { walletTotal } from '../lib/cash';
import { cn } from '../lib/cn';
import { convert, formatDate, formatDay, formatFx, formatMoney, formatForeign, isSameCurrency } from '../lib/format';
import { parseDay, tripDays } from '../lib/tripConfig';
import { today } from '../lib/tripDraft';
import type { City, Consultation, FxContext, Tab, Trip, Wallet, WalletCurrency } from '../types';
import { cityName } from '../data/cityNames';

const DAY_MS = 24 * 60 * 60 * 1000;
const RECENT_CHECKS = 3;

interface HomeScreenProps {
  name: string | null;
  city: City;
  fx: FxContext;
  trips: TripsState;
  history: Consultation[];
  wallet: Wallet;
  walletCurrency: WalletCurrency;
  onNavigate: (tab: Tab) => void;
  /** Abre a Viagem na busca de passagem, hotel ou carro */
  onOpenSearch: (section: 'flight' | 'hotel' | 'car') => void;
  onOpenConsultation: (consultation: Consultation) => void;
}

/** Painel de entrada do app: próxima viagem, dinheiro, preços consultados e o que saber na cidade atual. */
export function HomeScreen({ name, city, fx, trips, history, wallet, walletCurrency, onNavigate, onOpenSearch, onOpenConsultation }: HomeScreenProps) {
  const { t } = useI18n();
  const { bookings } = useBookings();
  const firstName = name?.trim().split(/\s+/)[0];

  return (
    <div>
      <PageTitle title={firstName ? t('dash.hello', { name: firstName }) : t('dash.helloGuest')} subtitle={t('dash.subtitle')} />

      {/* Celular: um cartão embaixo do outro. Site: viagem e consultas largas à esquerda; carteira e cidade à direita */}
      <div className="mt-5 grid gap-4 lg:mt-8 lg:grid-cols-3 lg:gap-6">
        <TripCard
          trips={trips.trips}
          fxCode={fx.code}
          onOpen={(id) => {
            trips.open(id);
            onNavigate('trip');
          }}
          onPlan={() => {
            trips.open(null);
            onNavigate('trip');
          }}
          className="lg:col-span-2"
        />
        <WalletCard wallet={wallet} currency={walletCurrency} fx={fx} onOpen={() => onNavigate('cash')} />
        {/* Com reservas: elas ao lado da cidade, e as consultas na largura toda embaixo */}
        {bookings.length > 0 ? (
          <>
            <BookingsCard onOpenSearch={onOpenSearch} className="lg:col-span-2" />
            <CityCard city={city} fx={fx} onOpen={() => onNavigate('cash')} />
            <ChecksCard history={history} fx={fx} onOpen={onOpenConsultation} onNavigate={onNavigate} className="lg:col-span-3" />
          </>
        ) : (
          <>
            <ChecksCard history={history} fx={fx} onOpen={onOpenConsultation} onNavigate={onNavigate} className="lg:col-span-2" />
            <CityCard city={city} fx={fx} onOpen={() => onNavigate('cash')} />
          </>
        )}
      </div>

      <AdSlot placement="history" className="mt-8" />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Card({ title, icon, action, children, className }: { title: string; icon: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('panel flex min-w-0 flex-col overflow-hidden', className)}>
      <div className="flex min-h-[52px] items-center gap-2 border-b border-line px-4 lg:px-5">
        <span className="text-navy">{icon}</span>
        <h3 className="min-w-0 flex-1 truncate font-bold">{title}</h3>
        {action}
      </div>
      <div className="flex flex-1 flex-col p-4 lg:p-5">{children}</div>
    </section>
  );
}

/** Link discreto no canto do cartão ("Ver tudo") */
function CornerLink({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="-me-2 inline-flex h-11 shrink-0 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-action transition-colors hover:bg-action-soft"
    >
      {children}
      <ChevronRight className="h-4 w-4 rtl:-scale-x-100" />
    </button>
  );
}

/* ------------------------------------------------------------------ */

/** A viagem em andamento ou a próxima a começar; nenhuma se todas já acabaram */
function nextTrip(trips: Trip[], now: string) {
  return trips
    .filter((trip) => trip.request.endDate >= now)
    .sort((a, b) => a.request.startDate.localeCompare(b.request.startDate))[0];
}

function TripCard({ trips, fxCode, onOpen, onPlan, className }: { trips: Trip[]; fxCode: string; onOpen: (id: string) => void; onPlan: () => void; className?: string }) {
  const { t, tp, lang } = useI18n();
  const now = today();
  const trip = nextTrip(trips, now);

  if (!trip) {
    return (
      <Card title={t('dash.nextTrip')} icon={<PlaneDeparture className="h-5 w-5" />} className={className}>
        <p className="text-lg font-bold">{t('dash.noTrip')}</p>
        <p className="mt-1 text-ink-2">{t('dash.noTripText')}</p>
        <div className="mt-auto pt-5">
          <Button onClick={onPlan}>
            {t('trip.create')}
          </Button>
        </div>
      </Card>
    );
  }

  const { request } = trip;
  const days = tripDays(request.startDate, request.endDate);
  const until = Math.round((parseDay(request.startDate) - parseDay(now)) / DAY_MS);
  const status =
    until > 0
      ? tp('dash.inDays', until)
      : until === 0
        ? t('dash.startsToday')
        : t('dash.dayOf', { n: Math.min(days, 1 - until), total: days });
  // Hotel e carro na primeira parada; só roteiros novos guardam as coordenadas
  const stay = trip.places?.[0];
  const firstLeg = request.arrivals?.[0] ?? request.endDate;
  const people = request.adults + request.childAges.length;
  const stops = [request.origin, ...request.destinations].filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <Card
      title={t('dash.nextTrip')}
      icon={<PlaneDeparture className="h-5 w-5" />}
      action={trips.length > 1 ? <CornerLink onClick={onPlan}>{t('trip.saved')}</CornerLink> : undefined}
      className={className}
    >
      {/* Rota no estilo cartão de embarque: códigos grandes, nomes embaixo */}
      <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
        {stops.map((place, i) => (
          <div key={`${place.name}-${i}`} className="flex min-w-0 items-center gap-4">
            {i > 0 && <ArrowRight className="h-5 w-5 shrink-0 text-ink-3 rtl:-scale-x-100" />}
            <Leg place={place} />
          </div>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 border-t border-dashed border-line pt-4 sm:grid-cols-3">
        <Datum label={t('dash.dates')} mono={false} className="col-span-2 sm:col-span-1">
          <bdi>{`${formatDay(parseDay(request.startDate))} – ${formatDay(parseDay(request.endDate))}`}</bdi>
        </Datum>
        <Datum label={t('dash.travelers')} mono={false}>{tp('trip.people', people)}</Datum>
        <Datum label={t('dash.status')} mono={false}>
          <span className={cn(until <= 0 && 'text-action')}>{status}</span>
        </Datum>
      </div>

      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        <Button onClick={() => onOpen(trip.id)}>{t('dash.openTrip')}</Button>
        {request.origin && request.destinations.length === 1 && (
          <ExternalButton
            href={flightUrl(request.origin, request.destinations[0], request.startDate, request.endDate, lang, fxCode)}
            site={t('home.flightSite')}
            icon={<Plane className="h-5 w-5" />}
          >
            {t('home.searchFlight')}
          </ExternalButton>
        )}
        {stay && (
          <>
            <ExternalButton href={hotelUrl(stay, request.startDate, firstLeg, request.adults, lang)} site={HOTEL_SITE} icon={<Bed className="h-5 w-5" />}>
              {t('home.searchHotel')}
            </ExternalButton>
            <ExternalButton href={carUrl(stay, request.startDate, firstLeg)} site={CAR_SITE} icon={<Car className="h-5 w-5" />}>
              {t('home.searchCar')}
            </ExternalButton>
          </>
        )}
      </div>
      {stay && (HOTEL_PARTNER || CAR_PARTNER) && <p className="mt-3 text-xs text-ink-2">{t('home.partnerNote')}</p>}
    </Card>
  );
}

function ExternalButton({ href, site, icon, children }: { href: string; site: string; icon: ReactNode; children: ReactNode }) {
  const { t } = useI18n();
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${children} · ${t('dash.opensSite', { site })}`}
      className="inline-flex h-12 items-center gap-2 rounded-lg border border-line bg-white px-4 font-semibold text-navy transition-colors hover:border-ink-3 hover:bg-ground"
    >
      {icon}
      {children}
      <ArrowUpRight className="h-4 w-4 text-ink-3 rtl:-scale-x-100" />
    </a>
  );
}

/* ------------------------------------------------------------------ */

/** Reservas salvas (voo, hotel, carro), as próximas primeiro */
function BookingsCard({ onOpenSearch, className }: { onOpenSearch: (section: 'flight' | 'hotel' | 'car') => void; className?: string }) {
  const { t } = useI18n();
  return (
    <Card title={t('book.title')} icon={<BookmarkPlus className="h-5 w-5" />} className={className}>
      <BookingList limit={5} className="-my-3" />
      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        {(['flight', 'hotel', 'car'] as const).map((kind) => (
          <Button key={kind} variant="secondary" size="sm" onClick={() => onOpenSearch(kind)}>
            {t(`home.${kind}`)}
          </Button>
        ))}
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */

function WalletCard({ wallet, currency, fx, onOpen }: { wallet: Wallet; currency: WalletCurrency; fx: FxContext; onOpen: () => void }) {
  const { t } = useI18n();
  const cents = walletTotal(wallet);
  const home = isSameCurrency(fx, currency) ? '' : formatForeign(cents / 100, fx, currency);

  return (
    <Card title={t('wallet.title')} icon={<WalletIcon className="h-5 w-5" />}>
      {cents === 0 ? (
        <>
          <p className="text-lg font-bold">{t('wallet.emptyTitle')}</p>
          <p className="mt-1 text-ink-2">{t('dash.walletEmpty')}</p>
          <div className="mt-auto pt-5">
            <Button onClick={onOpen}>
              {t('dash.countCash')}
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className="label">{t('wallet.total')}</p>
          <p className="mt-1 font-mono text-3xl font-semibold tabular-nums tracking-tight">
            <bdi dir="ltr">{formatMoney(cents / 100, currency)}</bdi>
          </p>
          {home && (
            <p className="mt-0.5 font-mono text-sm text-ink-2 tabular-nums">
              <bdi dir="ltr">≈ {home}</bdi>
            </p>
          )}
          <div className="mt-auto pt-5">
            <Button variant="secondary" onClick={onOpen}>
              {t('wallet.payTitle')}
            </Button>
          </div>
        </>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------------ */

interface ChecksCardProps {
  history: Consultation[];
  fx: FxContext;
  onOpen: (c: Consultation) => void;
  onNavigate: (tab: Tab) => void;
  className?: string;
}

function ChecksCard({ history, fx, onOpen, onNavigate, className }: ChecksCardProps) {
  const { t, productName } = useI18n();
  const icon = <Receipt className="h-5 w-5" />;

  if (history.length === 0) {
    return (
      <Card title={t('dash.checks')} icon={icon} className={className}>
        <p className="text-lg font-bold">{t('history.emptyTitle')}</p>
        <p className="mt-1 text-ink-2">{t('history.emptyText')}</p>
        <div className="mt-auto pt-5">
          <Button onClick={() => onNavigate('scanner')}>
            <ScanLine className="h-5 w-5" />
            {t('menu.checkPrice')}
          </Button>
        </div>
      </Card>
    );
  }

  // Mesmas contas da tela Histórico
  const fairShare = Math.round((history.filter((h) => h.verdict === 'fair').length / history.length) * 100);
  const currencies = new Set(history.map((h) => h.currency ?? 'BRL'));
  const taxCurrency = currencies.size === 1 ? [...currencies][0] : fx.code;
  const gringoTax = history.reduce(
    (sum, h) => sum + (convert(Math.max(0, h.price - h.range.fairMax), h.currency ?? 'BRL', taxCurrency, fx.rates) ?? 0),
    0,
  );

  return (
    <Card title={t('dash.checks')} icon={icon} action={<CornerLink onClick={() => onNavigate('history')}>{t('dash.seeAll')}</CornerLink>} className={className}>
      <div className="grid grid-cols-3 divide-x divide-line rounded-lg border border-line rtl:divide-x-reverse">
        {[
          { label: t('history.checks'), value: String(history.length) },
          { label: t('history.fairShare'), value: `${fairShare}%` },
          { label: t('history.gringoTax'), value: formatMoney(gringoTax, taxCurrency) },
        ].map((stat) => (
          <Datum key={stat.label} label={stat.label} className="flex flex-col justify-between p-3 sm:text-xl">
            <bdi dir="ltr">{stat.value}</bdi>
          </Datum>
        ))}
      </div>

      <p className="label mt-5">{t('dash.recent')}</p>
      <ul className="mt-1 divide-y divide-line">
        {history.slice(0, RECENT_CHECKS).map((h) => {
          const product = findProduct(h.productId);
          return (
            <li key={h.id}>
              <button
                type="button"
                onClick={() => onOpen(h)}
                className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-lg px-2 py-2.5 text-start transition-colors hover:bg-ground"
              >
                <ItemThumb image={h.item?.image} productId={product?.id} className="h-10 w-10" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{h.item?.name ?? (product ? productName(product) : '')}</span>
                  <span className="block truncate text-sm text-ink-2">
                    {cityName(cityOf(h).name)} · <span className="font-mono text-xs tabular-nums">{formatDate(h.createdAt)}</span>
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <bdi dir="ltr" className="font-mono font-semibold tabular-nums">
                    {formatMoney(h.price, h.currency ?? 'BRL')}
                  </bdi>
                  <Stamp verdict={h.verdict} size="sm" />
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto pt-5">
        <Button variant="secondary" onClick={() => onNavigate('scanner')}>
          <ScanLine className="h-5 w-5" />
          {t('menu.checkPrice')}
        </Button>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */

/** Resumo do que muda na cidade atual: câmbio, gorjeta e pagamento pelo celular */
function CityCard({ city, fx, onOpen }: { city: City; fx: FxContext; onOpen: () => void }) {
  const { t, info } = useI18n();
  const percent = new Intl.NumberFormat(info.intl, { style: 'percent', maximumFractionDigits: 1 });
  const rate = formatFx(fx.code, city.currency, fx.rates);
  const custom = tipCustom(city.countryCode);
  const tip = !custom
    ? ''
    : custom.style === 'expected'
      ? custom.min === custom.max
        ? percent.format(custom.min / 100)
        : `${percent.format(custom.min / 100)}–${percent.format(custom.max / 100)}`
      : custom.style === 'onBill'
        ? t('dash.tipOnBill', { pct: percent.format(custom.min / 100) })
        : custom.style === 'inPrice'
          ? t('dash.tipInPrice')
          : t('dash.tipNone');
  const mobilePay = MOBILE_PAY.find((p) => p.countryCode === city.countryCode)?.name;

  type Row = { icon: ReactNode; label: string; value: ReactNode };
  const rows = ([
    rate && { icon: <ArrowsExchange className="h-5 w-5" />, label: t('rate.today'), value: <bdi dir="ltr" className="font-mono tabular-nums">{rate}</bdi> },
    tip && { icon: <Receipt className="h-5 w-5" />, label: t('tip.percent'), value: tip },
    mobilePay && { icon: <Smartphone className="h-5 w-5" />, label: t('pay.title'), value: <bdi dir="ltr">{mobilePay}</bdi> },
  ] as (Row | '' | undefined)[]).filter((row): row is Row => Boolean(row));

  return (
    <Card title={t('result.inCity', { city: cityName(city.name) })} icon={<MapPin className="h-5 w-5" />}>
      {rows.length === 0 ? (
        <p className="text-ink-2">{t('dash.cityNothing')}</p>
      ) : (
        <dl className="divide-y divide-line">
          {rows.map((row) => (
            <div key={row.label} className="flex items-center gap-3 py-3 first:pt-0">
              <span className="text-navy">{row.icon}</span>
              <dt className="min-w-0 flex-1 text-ink-2">{row.label}</dt>
              <dd className="text-end font-semibold">{row.value}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="mt-auto pt-5">
        <Button variant="secondary" onClick={onOpen}>
          {t('dash.cityMore')}
        </Button>
      </div>
    </Card>
  );
}
