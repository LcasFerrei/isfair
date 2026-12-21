import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { PLACES, type PlacePhoto } from '../data/places';
import { useI18n } from '../i18n';
import { cn } from '../lib/cn';
import { ChevronLeft, ChevronRight, Luggage, Pause, Play } from './icons';
import { PhotoCredit } from './PhotoCredit';
import { PhotoViewer } from './PhotoViewer';

const COUNT = PLACES.length;
const CONTROL = 'grid h-11 w-11 shrink-0 place-items-center rounded-lg transition-colors hover:bg-petrol-2';

/**
 * Topo da página inicial: fotos de destinos com o título (children) numa placa azul encaixada embaixo.
 * As fotos passam sozinhas, param com o mouse ou o foco em cima e têm botão de pausa.
 */
interface PlacesCarouselProps {
  className?: string;
  children: ReactNode;
  /** "Planejar viagem para…": leva o lugar da foto ao destino da viagem */
  onPlan: (place: PlacePhoto) => void;
}

export function PlacesCarousel({ className, children, onPlan }: PlacesCarouselProps) {
  const { t, lang, info } = useI18n();
  // A anterior continua no zoom enquanto some; sem isso ela daria um pulo
  const [{ index, previous }, setPhoto] = useState({ index: 0, previous: -1 });
  // Quem pediu menos movimento no aparelho começa com as fotos paradas
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [held, setHeld] = useState(false);
  /** Foto aberta em tela cheia */
  const [viewing, setViewing] = useState(false);
  /** Só baixa a foto atual, as já vistas e a próxima */
  const [wanted, setWanted] = useState(() => new Set([0]));
  const touch = useRef<{ x: number; y: number } | null>(null);

  const place = PLACES[index];
  const country = useMemo(() => {
    const regions = new Intl.DisplayNames([info.intl], { type: 'region' });
    return (code: string) => regions.of(code);
  }, [info.intl]);

  const move = (step: 1 | -1) => setPhoto((p) => ({ index: (p.index + step + COUNT) % COUNT, previous: p.index }));

  useEffect(() => {
    setWanted((w) => new Set(w).add(index));
    // A próxima vem depois, sem disputar a internet com a primeira
    const timer = window.setTimeout(() => setWanted((w) => new Set(w).add((index + 1) % COUNT)), 1500);
    return () => window.clearTimeout(timer);
  }, [index]);

  const moving = playing && !held && !viewing;

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t('home.photos')}
      className="bg-petrol text-white"
      // Só mouse e teclado: o toque deixaria as fotos presas, porque não tem "sair de cima"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={(e) => e.target.matches(':focus-visible') && setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div
        className="relative h-52 touch-pan-y overflow-hidden sm:h-72 lg:h-[400px]"
        onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
        onTouchEnd={(e) => {
          if (!touch.current) return;
          const dx = e.changedTouches[0].clientX - touch.current.x;
          const dy = e.changedTouches[0].clientY - touch.current.y;
          touch.current = null;
          if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
          move(dx < 0 === (info.dir === 'ltr') ? 1 : -1);
        }}
      >
        {PLACES.map(
          (p, i) =>
            wanted.has(i) && (
              <img
                key={p.id}
                src={`/places/${p.id}.webp`}
                srcSet={`/places/${p.id}-960.webp 960w, /places/${p.id}.webp 1920w`}
                sizes="100vw"
                alt={i === index ? `${p.names[lang]}, ${country(p.countryCode)}` : ''}
                aria-hidden={i !== index}
                draggable={false}
                style={{ objectPosition: p.focus }}
                className={cn(
                  'absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 motion-reduce:transition-none',
                  (i === index || i === previous) && 'motion-safe:animate-kenburns',
                  !moving && '[animation-play-state:paused]',
                  i === index ? 'opacity-100' : 'opacity-0',
                )}
              />
            ),
        )}
        <button
          type="button"
          aria-label={t('home.zoom')}
          onClick={() => setViewing(true)}
          className="absolute inset-0 w-full cursor-zoom-in focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-white"
        />
        {/* Por cima da foto, no canto: tocar na foto continua ampliando */}
        <PlanButton key={place.id} label={t('home.planTo', { place: place.names[lang] })} onClick={() => onPlan(place)} className="absolute bottom-3 end-3 motion-safe:animate-rise lg:bottom-auto lg:top-5 lg:end-6" />
      </div>

      {/* O tempo da foto: a barra enche e, no fim, chama a próxima. Pausar a barra pausa tudo. */}
      <div aria-hidden className="relative h-[3px] bg-petrol-2">
        <div
          key={index}
          onAnimationEnd={() => move(1)}
          className={cn('h-full origin-left animate-progress bg-white rtl:origin-right', !moving && '[animation-play-state:paused]')}
        />
      </div>

      <div className={cn(className, 'flex flex-col-reverse pb-24 lg:flex-row lg:items-start lg:justify-between lg:gap-8')}>
        {/* No computador a placa do título sobe sobre a foto */}
        <div className="relative pt-3 lg:-mt-16 lg:-ms-8 lg:max-w-2xl lg:bg-petrol lg:pe-10 lg:ps-8 lg:pt-8">{children}</div>

        <div className="flex items-center gap-1 border-b border-white/15 py-1.5 lg:border-0 lg:py-3">
          <div className="me-auto min-w-0 lg:me-4 lg:text-end">
            <p aria-live={moving ? 'off' : 'polite'} className="text-sm font-semibold">
              <span key={place.id} className="block truncate motion-safe:animate-rise">
                {place.names[lang]} <span className="font-normal text-white/75">· {country(place.countryCode)}</span>
              </span>
            </p>
            <PhotoCredit place={place} />
          </div>
          <button type="button" aria-label={t('common.previous')} onClick={() => move(-1)} className={CONTROL}>
            <ChevronLeft className="h-5 w-5 rtl:-scale-x-100" />
          </button>
          <bdi dir="ltr" className="hidden shrink-0 font-mono text-sm tabular-nums sm:block">
            {index + 1}/{COUNT}
          </bdi>
          <button type="button" aria-label={t('common.next')} onClick={() => move(1)} className={CONTROL}>
            <ChevronRight className="h-5 w-5 rtl:-scale-x-100" />
          </button>
          <button type="button" aria-label={t(playing ? 'home.pause' : 'home.play')} onClick={() => {
              setPlaying(!playing);
              setHeld(false);
            }} className={CONTROL}>
            {playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {viewing && (
        <PhotoViewer
          src={`/places/${place.id}.webp`}
          alt={`${place.names[lang]}, ${country(place.countryCode)}`}
          caption={
            <>
              <p className="truncate text-sm font-semibold">
                {place.names[lang]} <span className="font-normal text-white/75">· {country(place.countryCode)}</span>
              </p>
              <PhotoCredit place={place} />
            </>
          }
          action={
            <PlanButton
              compact
              label={t('home.planTo', { place: place.names[lang] })}
              onClick={() => {
                setViewing(false);
                onPlan(place);
              }}
              className="me-2 shrink-0"
            />
          }
          counter={`${index + 1}/${COUNT}`}
          onMove={move}
          onClose={() => setViewing(false)}
        />
      )}
    </section>
  );
}

interface PlanButtonProps {
  label: string;
  onClick: () => void;
  /** Na barra da foto ampliada o celular não tem espaço: fica só a mala (o texto segue para leitores de tela) */
  compact?: boolean;
  className?: string;
}

function PlanButton({ label, onClick, compact = false, className }: PlanButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={compact ? label : undefined}
      className={cn(
        'flex h-11 max-w-[calc(100%-1.5rem)] items-center gap-2 rounded-lg bg-white px-4 text-sm font-bold text-petrol transition-colors hover:bg-muted',
        compact && 'max-w-none max-sm:w-11 max-sm:justify-center max-sm:px-0',
        className,
      )}
    >
      <Luggage className="h-5 w-5 shrink-0" />
      <span className={cn('truncate', compact && 'max-sm:sr-only')}>{label}</span>
    </button>
  );
}
