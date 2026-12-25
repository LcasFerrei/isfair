import { useEffect, useRef, useState } from 'react';
import { SOCIAL_LINKS } from '../config';
import { ArrowRight, Bed, Car, ChevronDown, Coins, Facebook, Instagram, Luggage, TikTok, WhatsApp, XBrand, ScanLine, TrafficCone, Users, Volume2, Wallet as WalletIcon, type IconType } from '../components/icons';
import { useAuth } from '../auth/AuthContext';
import { AdSlot } from '../components/AdSlot';
import { CurrencyTabs } from '../components/CurrencyTabs';
import { LanguageMenu } from '../components/Choices';
import { Logo } from '../components/Logo';
import { Banknote, Coin } from '../components/Money';
import { PlaneScrollbar } from '../components/PlaneScrollbar';
import { PlacesCarousel } from '../components/PlacesCarousel';
import type { PlacePhoto } from '../data/places';
import { placeCity } from '../lib/placeTrip';
import { readLandingDraft, writeLandingDraft, type Draft } from '../lib/tripDraft';
import { PriceRangeBar } from '../components/PriceRangeBar';
import { PANEL_TABS, QuickPanel, type PanelTab } from '../components/QuickPanel';
import { RateTicker } from '../components/RateTicker';
import { CountUp, Reveal, prefersReducedMotion, useInView } from '../components/Reveal';
import { HeaderFlight } from '../components/HeaderFlight';
import { FlightPath } from '../components/FlightPath';
import { Button } from '../components/ui/Button';
import { Flag } from '../components/ui/Flag';
import { Datum } from '../components/ui/Section';
import { Stamp } from '../components/ui/Stamp';
import { CURATED_CITIES, DEFAULT_CITY } from '../data/cities';
import { CURRENCIES, PRODUCTS, getCurrency, getProduct } from '../data/mockData';
import { MONEY } from '../data/money';
import { LANGUAGES, useI18n, type UiKey } from '../i18n';
import { CAR_SITE, HOTEL_SITE } from '../lib/bookingLinks';
import { cn } from '../lib/cn';
import { formatForeign, formatMoney } from '../lib/format';
import { getPriceRange, getVerdict } from '../lib/pricing';
import { Link } from '../router';
import type { VerdictLevel, WalletCurrency } from '../types';
import { cityName } from '../data/cityNames';

const PAGE = 'mx-auto max-w-6xl px-4 sm:px-6';
const H2 = 'text-2xl font-bold tracking-tight sm:text-3xl';
const CTA = 'flex h-14 items-center justify-center gap-2 rounded-lg px-6 font-bold transition-colors';

export function Landing() {
  const { t, lang, info } = useI18n();
  const [panelTab, setPanelTab] = useState<PanelTab>('price');
  const panel = useRef<HTMLDivElement>(null);

  /** Menu do topo e seções da página: abrem a aba certa e levam até o painel */
  const openPanel = (tab: PanelTab) => {
    setPanelTab(tab);
    document.getElementById(`quick-tab-${tab}`)?.focus({ preventScroll: true });
    panel.current?.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  };

  // Foto do carrossel → destino da viagem no painel (as datas e o resto do rascunho ficam)
  const [draftVersion, setDraftVersion] = useState(0);
  const planPlace = (place: PlacePhoto) => {
    const city = placeCity(place, lang, info.intl);
    // Só o rascunho da própria página inicial, nunca a viagem que está no app
    const draft = readLandingDraft();
    const next: Draft = {
      ...draft,
      multi: false,
      // Sair e chegar no mesmo lugar não faz sentido: a origem fica vazia
      origin: draft.origin?.id === city.id ? null : draft.origin,
      stops: draft.stops.length ? draft.stops.map((s, i) => (i === 0 ? { ...s, city } : s)) : [{ city, arrival: '' }],
    };
    writeLandingDraft(next);
    setDraftVersion((v) => v + 1);
    openPanel('trip');
  };

  return (
    // pr-5: o lugar do PlaneScrollbar
    <div className="min-h-dvh bg-ground desk:pr-5 print:pr-0">
      <LandingHeader onOpen={openPanel} />
      <PlaneScrollbar />

      <main>
        {/* Fotos de destinos com o título e, encaixado na borda, o painel que leva direto ao que a pessoa quer fazer */}
        <PlacesCarousel className={PAGE} onPlan={planPlace}>
          <h1 className="motion-safe:animate-rise text-balance text-[26px] font-bold leading-tight tracking-tight sm:text-4xl">{t('landing.heroTitle')}</h1>
          <p className="mt-2 text-sm text-white/75 motion-safe:animate-rise motion-safe:[animation-delay:120ms] sm:text-base">{t('landing.heroNote')}</p>
        </PlacesCarousel>
        {/* z-10: o calendário do painel abre por cima das seções animadas de baixo */}
        <div ref={panel} className={cn(PAGE, 'relative z-10 -mt-[4.5rem] scroll-mt-20 motion-safe:animate-rise motion-safe:[animation-delay:200ms]')}>
          <QuickPanel tab={panelTab} onTabChange={setPanelTab} draftVersion={draftVersion} />
        </div>
        <RateTicker />
        <PlanTrip onOpen={openPanel} />

        <HowItWorks />
        <Features />
        <div className={PAGE}>
          <AdSlot placement="landing" className="mt-10" />
        </div>
        <MoneyShowcase />
        <Languages />
        <Faq />
        <FinalCta />
      </main>

      <footer className="border-t border-line bg-white">
        <div className={cn(PAGE, 'flex flex-col items-start justify-between gap-4 py-8 text-sm text-ink-2 sm:flex-row sm:items-center')}>
          <Logo />
          <nav className="flex gap-5">
            <Link to="terms" className="transition-colors hover:text-ink hover:underline">
              {t('landing.terms')}
            </Link>
            <Link to="privacy" className="transition-colors hover:text-ink hover:underline">
              {t('landing.privacy')}
            </Link>
          </nav>
          <SocialLinks />
          <p>{t('landing.rights')}</p>
        </div>
      </footer>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function LandingHeader({ onOpen }: { onOpen: (tab: PanelTab) => void }) {
  const { t } = useI18n();
  const { user, ready } = useAuth();
  return (
    <header className="sticky top-0 z-30 border-b border-white/15 bg-navy text-white">
      <HeaderFlight />
      <div className={cn(PAGE, 'relative flex h-14 items-center gap-1 sm:h-16 sm:gap-2')}>
        <Link to="landing" aria-label="Fairuno" className="me-auto shrink-0">
          <Logo inverted />
        </Link>
        {/* Em telas menores as mesmas opções estão nas abas do painel */}
        <nav className="me-auto hidden xl:flex">
          {PANEL_TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => onOpen(id)}
              className="h-11 whitespace-nowrap rounded-lg px-3 text-sm font-semibold text-white/85 transition-colors hover:bg-navy-2 hover:text-white"
            >
              {t(label)}
            </button>
          ))}
        </nav>
        <LanguageMenu tone="dark" />
        {/* Logado: só "Abrir app" */}
        {ready && !user && (
          <Link to="login" className="hidden h-11 items-center rounded-lg px-3 text-sm font-semibold transition-colors hover:bg-navy-2 sm:flex">
            {t('landing.login')}
          </Link>
        )}
        <Link to="app" className="flex h-11 items-center rounded-lg bg-white px-4 text-sm font-bold text-navy transition-colors hover:bg-muted">
          {t('landing.openApp')}
        </Link>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */

/** Viagem, hotel e carro: o que o app faz antes de a pessoa chegar na rua */
function PlanTrip({ onOpen }: { onOpen: (tab: PanelTab) => void }) {
  const { t } = useI18n();
  const items: { tab: PanelTab; icon: IconType; title: UiKey; text: string; action: UiKey }[] = [
    { tab: 'trip', icon: Luggage, title: 'home.trips', text: t('home.tripText'), action: 'trip.create' },
    { tab: 'hotel', icon: Bed, title: 'home.hotel', text: t('home.hotelText', { site: HOTEL_SITE }), action: 'home.searchHotel' },
    { tab: 'car', icon: Car, title: 'home.car', text: t('home.carText', { site: CAR_SITE }), action: 'home.searchCar' },
  ];
  return (
    <section className="border-b border-line bg-white">
      <div className={cn(PAGE, 'grid gap-6 py-12 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-16 lg:py-16')}>
        <div>
          <h2 className={H2}>{t('home.planTitle')}</h2>
          <p className="mt-2 text-ink-2">{t('home.planText')}</p>
        </div>
        <ul className="divide-y divide-line border-y border-line">
          {items.map((item, i) => (
            <Reveal as="li" key={item.tab} delay={i * 120} className="group grid gap-x-4 gap-y-3 py-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div className="flex gap-4">
                <item.icon className="mt-0.5 h-6 w-6 shrink-0 text-action transition-transform duration-300 group-hover:-translate-y-1 motion-reduce:transition-none" />
                <div>
                  <h3 className="font-bold">{t(item.title)}</h3>
                  <p className="mt-0.5 max-w-xl text-ink-2">{item.text}</p>
                </div>
              </div>
              <Button variant="secondary" className="w-full sm:w-56" onClick={() => onOpen(item.tab)}>
                {t(item.action)}
                <ArrowRight className="h-5 w-5 rtl:-scale-x-100" />
              </Button>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

function HowItWorks() {
  const { t } = useI18n();
  const steps: { title: UiKey; text: UiKey }[] = [
    { title: 'landing.step1Title', text: 'landing.step1Text' },
    { title: 'landing.step2Title', text: 'landing.step2Text' },
    { title: 'landing.step3Title', text: 'landing.step3Text' },
  ];
  return (
    <section className={cn(PAGE, 'grid items-start gap-8 py-12 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-16 lg:py-16')}>
      <div>
        <h2 className={H2}>{t('landing.howTitle')}</h2>
        <p className="mt-2 max-w-2xl text-ink-2">{t('landing.heroSubtitle')}</p>
        <ol className="mt-6 divide-y divide-line border-y border-line">
          {steps.map((s, i) => (
            <Reveal as="li" key={s.title} delay={i * 150} className="flex gap-4 py-4">
              <span className="w-6 shrink-0 font-mono text-lg font-semibold tabular-nums text-action">{i + 1}</span>
              <div>
                <h3 className="font-bold">{t(s.title)}</h3>
                <p className="mt-0.5 text-ink-2">{t(s.text)}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
      <Reveal delay={150}>
        <SampleTicket />
      </Reveal>
    </section>
  );
}

/** Um preço de cada faixa: turístico, justo e abusivo */
const DEMO_PRICES = [15, 10, 25];
const DEMO_POSITION: Record<VerdictLevel, string> = { fair: '16.66%', tourist: '50%', abusive: '83.33%' };

/** Exemplo do resultado do app, com os mesmos preços de referência do catálogo. O preço pedido vai mudando. */
function SampleTicket() {
  const { t, productName, productUnit } = useI18n();
  const coco = getProduct('coco');
  const range = getPriceRange(coco, DEFAULT_CITY);
  const [step, setStep] = useState(0);
  const [held, setHeld] = useState(false);
  const [ref, inView] = useInView<HTMLDivElement>(0.4);
  const asked = DEMO_PRICES[step];
  const verdict = getVerdict(asked, range);

  useEffect(() => {
    if (!inView || held || prefersReducedMotion()) return;
    const timer = window.setTimeout(() => setStep((step + 1) % DEMO_PRICES.length), 3500);
    return () => window.clearTimeout(timer);
  }, [step, held, inView]);

  return (
    <div ref={ref} className="panel" onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)}>
      <div className="flex items-start justify-between gap-3 p-5">
        <div className="min-w-0">
          <p className="label">{cityName(DEFAULT_CITY.name)}</p>
          <p className="mt-0.5 font-bold">{productName(coco)}</p>
          <p className="text-sm text-ink-2">{productUnit(coco)}</p>
        </div>
        <Stamp key={verdict} verdict={verdict} className="motion-safe:animate-stamp-flat" />
      </div>
      <div className="perforation" />
      <div className="grid grid-cols-2 gap-4 p-5">
        <Datum label={t('result.presetCharged')} className="text-xl">
          <bdi dir="ltr">{formatMoney(asked, 'BRL')}</bdi>
        </Datum>
        <Datum label={t('settings.currency')} className="text-xl">
          <bdi dir="ltr">{formatForeign(asked, { code: 'USD', local: 'BRL', rates: { BRL: 1, USD: getCurrency('USD').baseRate } })}</bdi>
        </Datum>
        <div className="col-span-2">
          {/* Ponteiro que anda até a faixa do preço pedido */}
          <div aria-hidden className="relative mb-1 h-2">
            <span
              className="absolute -ms-1.5 border-x-[6px] border-t-8 border-x-transparent border-t-ink transition-all duration-700 ease-out motion-reduce:transition-none"
              style={{ insetInlineStart: DEMO_POSITION[verdict] }}
            />
          </div>
          <PriceRangeBar range={range} verdict={verdict} currency="BRL" />
        </div>
      </div>
    </div>
  );
}

function Features() {
  const { t } = useI18n();
  const items: { icon: IconType; title: UiKey; text: UiKey }[] = [
    { icon: ScanLine, title: 'landing.featureAiTitle', text: 'landing.featureAiText' },
    { icon: TrafficCone, title: 'landing.featureTrafficTitle', text: 'landing.featureTrafficText' },
    { icon: WalletIcon, title: 'landing.featureWalletTitle', text: 'landing.featureWalletText' },
    { icon: Coins, title: 'landing.featureFxTitle', text: 'landing.featureFxText' },
    { icon: Volume2, title: 'landing.featureVoiceTitle', text: 'landing.featureVoiceText' },
    { icon: Users, title: 'landing.featureCommunityTitle', text: 'landing.featureCommunityText' },
  ];
  const stats = [
    { value: LANGUAGES.length, label: t('landing.statLanguages') },
    { value: CURRENCIES.length, label: t('landing.statCurrencies') },
    { value: CURATED_CITIES.length, label: t('landing.statCities') },
    { value: PRODUCTS.length, label: t('landing.statProducts') },
  ];
  return (
    <section className="border-y border-line bg-white">
      <div className={cn(PAGE, 'grid gap-8 py-12 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-16 lg:py-16')}>
        <div>
          <h2 className={H2}>{t('landing.featuresTitle')}</h2>
          <dl className="mt-6 grid grid-cols-2 gap-x-6 lg:grid-cols-1">
            {stats.map((stat) => (
              <div key={stat.label} className="flex items-baseline gap-3 border-t border-line py-2.5">
                <dd className="w-8 shrink-0 text-end font-mono text-lg font-semibold tabular-nums">
                  <CountUp to={stat.value} />
                </dd>
                <dt className="text-sm text-ink-2">{stat.label}</dt>
              </div>
            ))}
          </dl>
        </div>
        <ul className="grid gap-x-10 sm:grid-cols-2">
          {items.map((f, i) => (
            <Reveal as="li" key={f.title} delay={(i % 2) * 120} className="group flex gap-4 border-t border-line py-5">
              <f.icon className="mt-0.5 h-6 w-6 shrink-0 text-action transition-transform duration-300 group-hover:-translate-y-1 motion-reduce:transition-none" />
              <div>
                <h3 className="font-bold">{t(f.title)}</h3>
                <p className="mt-1 text-sm text-ink-2">{t(f.text)}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Tela de celular (abaixo do breakpoint sm do Tailwind), acompanhando giros e redimensionamento */
function useIsSmallScreen() {
  const query = '(max-width: 639px)';
  const [small, setSmall] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const onChange = () => setSmall(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);
  return small;
}

/** As cédulas da moeda escolhida em leque; ao passar o mouse (ou tocar) elas se abrem. */
function MoneyShowcase() {
  const { t, noteLabel } = useI18n();
  const [open, setOpen] = useState(false);
  const [currency, setCurrency] = useState<WalletCurrency>('BRL');
  const compact = useIsSmallScreen();
  // O leque se abre sozinho quando aparece na tela
  const [fanRef, fanInView] = useInView<HTMLButtonElement>(0.6);
  useEffect(() => {
    if (fanInView) setOpen(true);
  }, [fanInView]);
  const notes = [...MONEY[currency].notes].reverse();
  const mid = (notes.length - 1) / 2;

  return (
    // grid-cols-1 = minmax(0, 1fr): sem isso a coluna cresce até caber o carrossel inteiro e a página estoura no celular.
    // overflow-x-clip: o leque aberto pode passar das bordas sem criar rolagem lateral.
    <section className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 overflow-x-clip px-4 py-12 lg:py-16 sm:px-6 md:grid-cols-2">
      <div>
        <h2 className={H2}>{t('landing.moneyTitle')}</h2>
        <p className="mt-2 text-ink-2">{t('landing.moneyText')}</p>
        <CurrencyTabs value={currency} onChange={setCurrency} label={t('wallet.chooseCurrency')} autoPlay className="mt-6" />
        <div key={currency} className="mt-6 flex animate-fade-in flex-wrap items-end gap-3">
          {MONEY[currency].coins.map((coin) => (
            <span key={coin.value} className="transition-transform hover:-translate-y-1">
              <Coin denom={coin} scale={1.9} />
            </span>
          ))}
        </div>
      </div>

      <div>
        {/* A animação de entrada fica no container: nas cédulas ela sobrescreveria o transform do leque */}
        <button
          ref={fanRef}
          type="button"
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={() => setOpen(false)}
          onClick={() => setOpen((o) => !o)}
          className="relative mx-auto block h-56 w-full max-w-md sm:h-72"
          aria-label={t('landing.moneyTitle')}
        >
          <span key={currency} className="absolute inset-0 animate-fade-in">
            {notes.map((note, i) => {
              const offset = i - mid;
              // No celular o leque abre menos, para caber na tela
              const spread = compact ? 0.6 : 0.8;
              const rotate = (open ? offset * 9 : offset * 3) * spread;
              const x = (open ? offset * 34 : offset * 6) * spread;
              const y = (open ? Math.abs(offset) * 10 : 0) * spread;
              return (
                <span
                  key={note.value}
                  className="absolute left-1/2 top-1/2 block w-44 transition-transform duration-500 ease-out sm:w-56"
                  style={{
                    transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) rotate(${rotate}deg)`,
                    transformOrigin: '50% 140%',
                    zIndex: i,
                  }}
                  title={[formatMoney(note.value, currency), noteLabel(note)].filter(Boolean).join(' · ')}
                >
                  <Banknote denom={note} />
                </span>
              );
            })}
          </span>
        </button>
      </div>
    </section>
  );
}

function Languages() {
  const { t, setLang, lang } = useI18n();
  return (
    <section className="border-y border-line bg-white">
      <div className={cn(PAGE, 'grid gap-6 py-12 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-16')}>
        <div>
          <h2 className={H2}>{t('landing.langsTitle')}</h2>
          <p className="mt-2 text-ink-2">{t('landing.langsText')}</p>
        </div>
        <Reveal className="grid grid-cols-2 gap-x-10 self-center lg:grid-cols-4">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              aria-pressed={l.code === lang}
              onClick={() => setLang(l.code)}
              className={cn(
                'flex min-h-[52px] items-center gap-3 border-b text-start font-semibold transition-colors hover:text-action',
                l.code === lang ? 'border-action text-action' : 'border-line',
              )}
            >
              <Flag code={l.flag} className="h-4" />
              <bdi dir={l.dir}>{l.name}</bdi>
            </button>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

function Faq() {
  const { t } = useI18n();
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const items: [UiKey, UiKey][] = [
    ['landing.faq1Q', 'landing.faq1A'],
    ['landing.faq2Q', 'landing.faq2A'],
    ['landing.faq3Q', 'landing.faq3A'],
    ['landing.faq4Q', 'landing.faq4A'],
  ];
  return (
    <section className={cn(PAGE, 'grid gap-6 py-12 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-16 lg:py-16')}>
      <h2 className={H2}>{t('landing.faqTitle')}</h2>
      <div className="divide-y divide-line border-y border-line">
        {items.map(([q, a], i) => {
          const open = openIndex === i;
          return (
            <div key={q}>
              <button
                type="button"
                onClick={() => setOpenIndex(open ? null : i)}
                aria-expanded={open}
                className="flex min-h-[56px] w-full items-center justify-between gap-4 py-3 text-start font-semibold hover:text-action"
              >
                {t(q)}
                <ChevronDown className={cn('h-5 w-5 shrink-0 text-ink-2 transition-transform duration-300', open && 'rotate-180')} />
              </button>
              {/* Altura animada sem medir: grid-rows de 0fr para 1fr */}
              <div className={cn('grid transition-[grid-template-rows] duration-300 ease-out', open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
                <div className="overflow-hidden">
                  <p className="max-w-2xl pb-5 text-ink-2">{t(a)}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function FinalCta() {
  const { t } = useI18n();
  return (
    <section className="overflow-hidden bg-navy text-white">
      <FlightPath className="h-20 pt-4 sm:h-24" />
      <div className={cn(PAGE, 'flex flex-col gap-6 pb-10 pt-4 lg:flex-row lg:items-center lg:justify-between')}>
        <div>
          <h2 className={H2}>{t('landing.finalTitle')}</h2>
          <p className="mt-1 text-white/75">{t('landing.finalText')}</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link to="signup" className={cn(CTA, 'group bg-white text-navy hover:bg-muted')}>
            {t('landing.ctaPrimary')}
            <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1" />
          </Link>
          <Link to="app" className={cn(CTA, 'border border-white/40 hover:bg-navy-2')}>
            {t('landing.ctaSecondary')}
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Redes sociais (links em src/config.ts; a que estiver sem link não aparece) */
const SOCIALS = [
  { key: 'instagram', name: 'Instagram', icon: Instagram },
  { key: 'facebook', name: 'Facebook', icon: Facebook },
  { key: 'whatsapp', name: 'WhatsApp', icon: WhatsApp },
  { key: 'tiktok', name: 'TikTok', icon: TikTok },
  { key: 'x', name: 'X', icon: XBrand },
] as const;

function SocialLinks() {
  const { t } = useI18n();
  const networks = SOCIALS.filter((s) => SOCIAL_LINKS[s.key]);
  if (networks.length === 0) return null;
  return (
    <nav aria-label={t('landing.follow')} className="-mx-2.5 flex items-center gap-1 sm:mx-0">
      {networks.map(({ key, name, icon: Icon }) => (
        <a
          key={key}
          href={SOCIAL_LINKS[key]}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t('landing.socialLink', { name })}
          title={name}
          className="grid h-11 w-11 place-items-center rounded-lg text-ink-2 transition-colors hover:bg-muted hover:text-navy"
        >
          <Icon className="h-6 w-6" stroke={1.75} />
        </a>
      ))}
    </nav>
  );
}
