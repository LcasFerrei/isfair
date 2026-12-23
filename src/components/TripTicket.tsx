import { Fragment, useMemo } from 'react';
import { useI18n } from '../i18n';
import { cityCode } from '../lib/cityCode';
import { cn } from '../lib/cn';
import { formatDay } from '../lib/format';
import { tripDate } from '../lib/tripConfig';
import type { CityContext, Trip } from '../types';
import { PLANE_PATH } from './FlightPath';
import { Logo } from './Logo';
import { Datum } from './ui/Section';
import { cityName } from '../data/cityNames';

/** "De → Para" em destaque: código do aeroporto ou da cidade quando ele é conhecido, nome e país. */
export function Leg({ label, place, className }: { label?: string; place: Pick<CityContext, 'name' | 'country' | 'currency'>; className?: string }) {
  const code = cityCode(place);
  return (
    <div className={cn('min-w-0', className)}>
      {label && <p className="label">{label}</p>}
      {code && <p className="font-mono text-3xl font-semibold leading-tight tracking-tight lg:text-4xl">{code}</p>}
      <p className={cn('break-words', code ? 'font-semibold leading-snug' : 'text-xl font-bold leading-tight tracking-tight lg:text-2xl')}>{cityName(place.name)}</p>
      {place.country && <p className="break-words text-sm text-ink-2">{place.country}</p>}
    </div>
  );
}

/** Rota pontilhada com o avião no meio */
function Route() {
  return (
    <div aria-hidden className="flex min-w-[4rem] flex-1 items-center gap-2 text-navy rtl:-scale-x-100">
      <span className="h-2 w-2 shrink-0 rounded-full border-2 border-current" />
      <span className="flex-1 border-t-2 border-dotted border-ink-3" />
      <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0 fill-[#F59E0B] stroke-navy lg:h-7 lg:w-7">
        <path d={PLANE_PATH} strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
      <span className="flex-1 border-t-2 border-dotted border-ink-3" />
      <span className="h-2 w-2 shrink-0 rounded-full bg-current" />
    </div>
  );
}

/** Código de barras só de enfeite: listras tiradas do id, então cada viagem tem as suas */
function Barcode({ seed, className }: { seed: string; className?: string }) {
  const { bars, width } = useMemo(() => {
    let hash = 7;
    for (const ch of seed) hash = (Math.imul(hash, 31) + ch.charCodeAt(0)) >>> 0;
    const next = () => {
      hash = (Math.imul(hash, 1664525) + 1013904223) >>> 0;
      return 1 + ((hash >>> 24) % 3);
    };
    let x = 0;
    const list = Array.from({ length: 44 }, () => {
      const bar = { x, w: next() };
      x += bar.w + next();
      return bar;
    });
    return { bars: list, width: list[43].x + list[43].w };
  }, [seed]);
  return (
    <svg aria-hidden viewBox={`0 0 ${width} 10`} preserveAspectRatio="none" className={cn('block fill-navy', className)}>
      {bars.map((bar) => (
        <rect key={bar.x} x={bar.x} width={bar.w} height="10" />
      ))}
    </svg>
  );
}

const NOTCH = 'absolute z-10 h-5 w-5 rounded-full border border-line bg-ground print:hidden';

/** Bilhete da viagem: rota e datas no corpo, viajantes e código de barras no canhoto. Sai com as cores também no PDF. */
export function TripTicket({ trip }: { trip: Trip }) {
  const { t, tp } = useI18n();
  const { request, plan } = trip;
  const stops = [...(request.origin ? [request.origin] : []), ...request.destinations];
  return (
    <header className="relative rounded-2xl border border-line bg-ticket [print-color-adjust:exact]">
      <h2 className="sr-only">{request.destinations.map((d) => d.name).join(' · ')}</h2>
      <div className="flex h-14 items-center justify-between gap-3 rounded-t-[9px] bg-navy px-5 text-white lg:px-8">
        <Logo inverted />
        <p className="text-sm font-semibold">{tp('trip.days', plan.days.length)}</p>
      </div>

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="px-5 py-5 lg:px-8 lg:py-6">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-4 lg:gap-x-6">
            {stops.map((place, i) => (
              <Fragment key={i}>
                {i > 0 && <Route />}
                <Leg label={request.origin && i === 0 ? t('trip.from') : t('trip.to')} place={place} />
              </Fragment>
            ))}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4">
            <Datum label={t('trip.start')} mono={false}>{formatDay(tripDate(request.startDate, 0))}</Datum>
            <Datum label={t('trip.end')} mono={false}>{formatDay(tripDate(request.endDate, 0))}</Datum>
          </div>
        </div>

        {/* Canhoto: picote deitado no celular e em pé no computador */}
        <div className="relative flex items-end justify-between gap-6 border-t-2 border-dashed border-ink-3/50 px-5 py-5 lg:flex-col lg:items-stretch lg:border-s-2 lg:border-t-0 lg:px-6 lg:py-6">
          <span aria-hidden className={cn(NOTCH, '-start-[11px] -top-[11px]')} />
          <span aria-hidden className={cn(NOTCH, '-end-[11px] -top-[11px] lg:-bottom-[11px] lg:-start-[11px] lg:end-auto lg:top-auto')} />
          <Datum label={t('trip.who')} mono={false}>{tp('trip.people', request.adults + request.childAges.length)}</Datum>
          <Barcode seed={trip.id} className="h-12 w-36 lg:h-16 lg:w-full" />
        </div>
      </div>
      <div className="h-3 rounded-b-[9px] bg-navy" />
    </header>
  );
}
