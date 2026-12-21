import { useEffect, useMemo, useRef, useState } from 'react';
import { Bed, Car, Plane, History as HistoryIcon, Home, LayoutDashboard, LifeBuoy, Bell, FileText, Languages, Luggage, ScanLine, Settings, Wallet as WalletIcon } from './components/icons';
import { useAuth } from './auth/AuthContext';
import { AppFooter } from './components/AppFooter';
import { AppMenu, type MenuSection } from './components/AppMenu';
import { BottomNav } from './components/BottomNav';
import { Header } from './components/Header';
import { NotificationToast } from './components/NotificationToast';
import { ConfirmSheet } from './components/ui/ConfirmSheet';
import { DEFAULT_CITY, getCity } from './data/cities';
import { CURRENCIES, CUSTOM_PRODUCT_ID, detectCurrency, findProduct } from './data/mockData';
import { isWalletCurrency } from './data/money';
import { localCurrencyFor } from './data/worldCurrencies';
import { useLiveRates } from './hooks/useLiveRates';
import { applyMyRates, type MyRates } from './lib/myRates';
import { useNotifications, type NewNotification } from './hooks/useNotifications';
import { useTrips } from './hooks/useTrips';
import { useI18n } from './i18n';
import { useRouter } from './router';
import { useLocalStorage } from './hooks/useLocalStorage';
import { breakdown, mergeWallets, piecesToWallet, walletTotal } from './lib/cash';
import { convert, setLocalCurrency, uid } from './lib/format';
import { sendReport } from './lib/community';
import { clearStartAt, readStartAt } from './lib/startTab';
import { getVerdict, pickTipIndex } from './lib/pricing';
import { HistoryScreen } from './screens/HistoryScreen';
import { HomeScreen } from './screens/HomeScreen';
import { NotificationsScreen, describeNotification } from './screens/NotificationsScreen';
import { ResultScreen } from './screens/ResultScreen';
import { ScannerScreen, type Verification } from './screens/ScannerScreen';
import { SettingsScreen, type PickerKind } from './screens/SettingsScreen';
import { TripScreen, type TripSection } from './screens/TripScreen';
import { PlaneScrollbar } from './components/PlaneScrollbar';
import { WalletScreen } from './screens/WalletScreen';
import type {
  CashRequest,
  City,
  Consultation,
  AppNotification,
  CurrencyCode,
  FxContext,
  Tab,
  Wallet,
  WalletCurrency,
  WalletTx,
} from './types';
import { LanguageList } from './components/Choices';
import { CONTACT_EMAIL } from './config';

const HISTORY_LIMIT = 50;
const WALLET_TX_LIMIT = 100;
/** Variação do câmbio (desde o último aviso) que vira notificação */
const FX_ALERT_PCT = 1.5;

type Wallets = Partial<Record<WalletCurrency, Wallet>>;

/** Carteiras por moeda; a carteira antiga (só em reais, chave isfair:wallet) vira a de BRL. */
function initialWallets(): Wallets {
  try {
    const legacy = localStorage.getItem('isfair:wallet');
    return legacy ? { BRL: JSON.parse(legacy) as Wallet } : {};
  } catch {
    return {};
  }
}

/** Cidades salvas antes da mudança não tinham moeda local */
const withCurrency = (city: City): City => (city.currency ? city : { ...city, currency: localCurrencyFor(city.countryCode) });

export default function App() {
  // Consumir o contexto aqui faz a árvore inteira renderizar de novo ao trocar o idioma
  const i18n = useI18n();
  const { t } = i18n;
  const { user, signOut } = useAuth();
  const { navigate } = useRouter();
  // Vindo do painel da página inicial, abre direto na tela escolhida
  const [startAt] = useState(readStartAt);
  useEffect(clearStartAt, []);
  const [tab, setTab] = useState<Tab>(startAt?.tab ?? 'home');
  const [storedCity, setCity] = useLocalStorage<City>('isfair:city-v2', DEFAULT_CITY);
  const [currency, setCurrency] = useLocalStorage<CurrencyCode>('isfair:currency', detectCurrency());
  const [history, setHistory] = useLocalStorage<Consultation[]>('isfair:history', []);
  const [productId, setProductId] = useState<string | null>(startAt?.productId ?? null);
  const [priceInput, setPriceInput] = useState('');
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [cashRequest, setCashRequest] = useState<CashRequest | null>(null);
  const [wallets, setWallets] = useLocalStorage<Wallets>('isfair:wallets', initialWallets());
  const [walletTx, setWalletTx] = useLocalStorage<WalletTx[]>('isfair:wallet-tx', []);
  const [autoLocate, setAutoLocate] = useLocalStorage('isfair:auto-locate', true);
  const [tripSection, setTripSection] = useState<TripSection>('plan');
  const [menuOpen, setMenuOpen] = useState(false);
  const [picker, setPicker] = useState<PickerKind | null>(null);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const live = useLiveRates();
  const trips = useTrips();
  const notifications = useNotifications((n) => describeNotification(n, i18n, live.rates));
  /** Cotação no último aviso de câmbio, por par "casa/local" */
  const [fxBaseline, setFxBaseline] = useLocalStorage<Record<string, number>>('isfair:fx-baseline', {});

  // Cidades com dados locais são relidas do código, para refletir faixas e dicas atualizadas.
  const city = storedCity.curated ? getCity(storedCity.id) : withCurrency(storedCity);
  // Antes de renderizar as telas: valores sem moeda explícita são formatados na moeda da cidade
  setLocalCurrency(city.currency);
  // Cotação que o turista conseguiu na casa de câmbio, por moeda local (vale em todas as telas)
  const [myRates, setMyRates] = useLocalStorage<MyRates>('isfair:my-rates', {});
  const rates = useMemo(() => applyMyRates(live.rates, myRates, currency), [live.rates, myRates, currency]);
  const fx: FxContext = useMemo(() => ({ code: currency, local: city.currency, rates }), [currency, city.currency, rates]);
  // Carteira aberta: a da moeda local quando houver; senão a última usada
  const [walletCurrency, setWalletCurrency] = useState<WalletCurrency>(isWalletCurrency(city.currency) ? city.currency : 'BRL');
  useEffect(() => {
    if (isWalletCurrency(city.currency)) setWalletCurrency(city.currency);
  }, [city.currency]);
  const wallet = wallets[walletCurrency] ?? {};
  const current = history.find((h) => h.id === currentId) ?? null;

  // Aviso no topo da tela para notificações que chegam com o app aberto (não as antigas, nem ao apagar uma)
  const [toast, setToast] = useState<AppNotification | null>(null);
  const newestSeen = useRef(Math.max(0, ...notifications.items.map((n) => n.createdAt)));
  const newest = notifications.items[0];
  useEffect(() => {
    if (!newest || newest.read || newest.createdAt <= newestSeen.current) return;
    newestSeen.current = newest.createdAt;
    setToast(newest);
  }, [newest]);

  // Aviso ao chegar numa cidade nova (não no primeiro carregamento)
  const lastCityId = useRef(city.id);
  useEffect(() => {
    if (lastCityId.current === city.id) return;
    lastCityId.current = city.id;
    notifications.push({ kind: 'city', city: city.name, currency: city.currency });
  }, [city.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Aviso quando a moeda de casa sobe ou cai frente à local (só com cotação real, não a de reserva)
  useEffect(() => {
    if (!live.updatedAt || currency === city.currency) return;
    const pair = `${currency}/${city.currency}`;
    const rate = convert(1, currency, city.currency, live.rates);
    if (!rate) return;
    const base = fxBaseline[pair];
    if (base && Math.abs(((rate - base) / base) * 100) < FX_ALERT_PCT) return;
    setFxBaseline((prev) => ({ ...prev, [pair]: rate }));
    if (base) notifications.push({ kind: 'fx', home: currency, local: city.currency, pct: Math.round(((rate - base) / base) * 1000) / 10 });
  }, [live.updatedAt, currency, city.currency]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [tab, currentId, trips.current?.id]);

  const handleVerify = ({ product, price, range, detected, ai }: Verification) => {
    const now = Date.now();
    const consultation: Consultation = {
      id: uid(),
      productId: product?.id ?? CUSTOM_PRODUCT_ID,
      cityId: city.id,
      city,
      currency: city.currency,
      item: detected ?? undefined,
      ai: ai ? { unit: ai.unit, explanation: ai.explanation, tip: ai.tip } : undefined,
      price,
      verdict: getVerdict(price, range),
      range,
      tipIndex: product ? pickTipIndex(product, now) : undefined,
      createdAt: now,
    };
    setHistory((prev) => [consultation, ...prev].slice(0, HISTORY_LIMIT));
    if (consultation.verdict === 'abusive') {
      notifications.push({
        kind: 'gringoTax',
        consultationId: consultation.id,
        productId: consultation.productId,
        itemName: detected?.name,
        overAmount: Math.round((price - range.fairMax) * 100) / 100,
        currency: city.currency,
        city: city.name,
      });
    }
    setCurrentId(consultation.id);
    setTab('result');
  };

  /** De onde o turista é, pela moeda de casa (EUR → "EU"); vai no relato só se ele deixar */
  const homeFlag = CURRENCIES.find((x) => x.code === currency)?.flag ?? null;

  /** Muda quando um relato termina de ser gravado, para o resultado buscar a média de novo */
  const [reportTick, setReportTick] = useState(0);

  const handleReport = (c: Consultation, paid: number, origin: string | null) => {
    // O valor fica no histórico de qualquer jeito; o envio para a comunidade não bloqueia a tela
    void sendReport(c, paid, origin).then((ok) => ok && setReportTick((n) => n + 1));
    setHistory((prev) => prev.map((h) => (h.id === c.id ? { ...h, paidReported: paid } : h)));
  };

  const handlePay = (c: Consultation) => {
    const requestCurrency = c.currency ?? 'BRL';
    if (isWalletCurrency(requestCurrency)) setWalletCurrency(requestCurrency);
    setCashRequest({
      amount: c.paidReported ?? c.price,
      currency: requestCurrency,
      productId: findProduct(c.productId)?.id,
      itemName: c.item?.name,
    });
    setTab('cash');
  };

  const logWalletTx = (tx: Omit<WalletTx, 'id' | 'createdAt'>) =>
    setWalletTx((prev) => [{ ...tx, id: uid(), createdAt: Date.now() }, ...prev].slice(0, WALLET_TX_LIMIT));

  const setWallet = (next: Wallet) => setWallets((prev) => ({ ...prev, [walletCurrency]: next }));

  const saveWallet = (next: Wallet) => {
    const deltaCents = walletTotal(next) - walletTotal(wallet);
    setWallet(next);
    if (deltaCents !== 0) logWalletTx({ type: 'adjust', currency: walletCurrency, deltaCents });
  };

  const confirmPayment = (pay: Wallet, totalCents: number) => {
    const paidCents = walletTotal(pay);
    const changeCents = paidCents - totalCents;
    const change = piecesToWallet(breakdown(changeCents, walletCurrency));
    setWallet(mergeWallets(mergeWallets(wallet, pay, -1), change, 1));
    logWalletTx({
      type: 'payment',
      currency: walletCurrency,
      productId: cashRequest?.productId,
      itemName: cashRequest?.itemName,
      totalCents,
      paidCents,
      changeCents,
      deltaCents: walletTotal(change) - paidCents,
    });
    notifications.push({ kind: 'payment', currency: walletCurrency, paidCents, changeCents });
    setCashRequest(null);
  };

  const changeTab = (next: Tab) => {
    if (next !== 'cash') setCashRequest(null);
    setTab(next);
  };

  /** Viagem já na parte pedida (roteiro, hotel ou carro), fora de um roteiro aberto */
  const openTrip = (section: TripSection) => {
    trips.open(null);
    setTripSection(section);
    changeTab('trip');
  };

  // Sair da conta mantém os dados neste aparelho; apagar fica nas Configurações
  const logout = () => signOut();

  const menuSections: MenuSection[] = [
    {
      title: t('menu.navigate'),
      mobileOnly: true,
      items: [
        { id: 'dashboard', label: t('nav.home'), icon: LayoutDashboard, onSelect: () => changeTab('home'), active: tab === 'home' },
        { id: 'scanner', label: t('menu.checkPrice'), icon: ScanLine, onSelect: () => changeTab('scanner'), active: tab === 'scanner' || tab === 'result' },
        { id: 'trip', label: t('trip.title'), icon: Luggage, onSelect: () => openTrip('plan'), active: tab === 'trip' && tripSection === 'plan' },
        { id: 'flight', label: t('home.flight'), icon: Plane, onSelect: () => openTrip('flight'), active: tab === 'trip' && tripSection === 'flight' },
        { id: 'hotel', label: t('home.hotel'), icon: Bed, onSelect: () => openTrip('hotel'), active: tab === 'trip' && tripSection === 'hotel' },
        { id: 'car', label: t('home.car'), icon: Car, onSelect: () => openTrip('car'), active: tab === 'trip' && tripSection === 'car' },
        { id: 'cash', label: t('menu.myWallet'), icon: WalletIcon, onSelect: () => changeTab('cash'), active: tab === 'cash' },
        { id: 'history', label: t('menu.history'), icon: HistoryIcon, onSelect: () => changeTab('history'), active: tab === 'history' },
      ],
    },
    {
      title: t('menu.accountApp'),
      items: [
        { id: 'home', label: t('menu.home'), icon: Home, onSelect: () => navigate('landing') },
        { id: 'settings', label: t('menu.settings'), icon: Settings, onSelect: () => changeTab('settings'), active: tab === 'settings' },
        {
          id: 'language',
          label: t('menu.language'),
          icon: Languages,
          detail: <span className="uppercase">{i18n.info.api}</span>,
          expand: <LanguageList />,
        },
        {
          id: 'notifications',
          label: t('menu.notifications'),
          icon: Bell,
          onSelect: () => changeTab('notifications'),
          active: tab === 'notifications',
          badge: notifications.unread,
        },
        // Ajuda: abre o e-mail de atendimento
        { id: 'help', label: t('menu.help'), icon: LifeBuoy, onSelect: () => (window.location.href = `mailto:${CONTACT_EMAIL}`) },
        { id: 'terms', label: t('menu.terms'), icon: FileText, onSelect: () => navigate('terms') },
      ],
    },
  ];

  const openConsultation = (c: Consultation) => {
    setCurrentId(c.id);
    setTab('result');
  };

  /** Só no `npm run dev`: um aviso de exemplo de cada tipo, em rodízio */
  const demoIndex = useRef(0);
  const sendDemoNotification = () => {
    const samples: NewNotification[] = [
      { kind: 'gringoTax', consultationId: '', productId: 'coco', overAmount: 8, currency: city.currency, city: city.name },
      { kind: 'city', city: city.name, currency: city.currency },
      { kind: 'fx', home: currency, local: city.currency === currency ? 'BRL' : city.currency, pct: 2.4 },
      { kind: 'payment', currency: walletCurrency, paidCents: 5000, changeCents: 1250 },
      { kind: 'welcome' },
    ];
    notifications.push(samples[demoIndex.current++ % samples.length]);
  };

  /** Tocar numa notificação leva ao lugar dela */
  const openNotification = (n: AppNotification) => {
    if (n.kind === 'payment') changeTab('cash');
    else if (n.kind === 'fx') setPicker('currency');
    else if (n.kind === 'city') setPicker('city');
    else if (n.kind === 'welcome') changeTab('scanner');
    else {
      const consultation = history.find((h) => h.id === n.consultationId);
      if (consultation) openConsultation(consultation);
    }
  };

  return (
    // Até 1023px é o app em coluna; a partir de `lg` vira site: menu no topo, telas em colunas e rodapé
    // desk:pr-5: o lugar da barra de rolagem com o avião (computador com mouse)
    <div className="relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-ground sm:border-x sm:border-line lg:max-w-none lg:border-x-0 desk:pr-5 print:max-w-none print:border-0 print:bg-white print:pr-0">
      <PlaneScrollbar />
      <Header
        tab={tab}
        onTabChange={changeTab}
        city={city}
        onCityChange={(next) => setCity(withCurrency(next))}
        currency={currency}
        onCurrencyChange={setCurrency}
        rates={live.rates}
        ratesUpdatedAt={live.updatedAt}
        picker={picker}
        onPickerChange={setPicker}
        autoLocate={autoLocate}
        onMenuOpen={() => setMenuOpen(true)}
        unreadNotifications={notifications.unread}
        onNotificationsOpen={() => changeTab('notifications')}
      />

      <main key={tab === 'result' ? `result-${currentId}` : tab} className="flex-1 animate-fade-in px-4 pb-28 pt-5 lg:mx-auto lg:w-full lg:max-w-7xl lg:px-6 lg:pb-20 lg:pt-10 print:p-0">
        {tab === 'result' && current ? (
          <ResultScreen
            consultation={current}
            fx={fx}
            origin={homeFlag}
            communityRefresh={reportTick}
            onBack={() => setTab('scanner')}
            onPay={() => handlePay(current)}
            onReport={(paid, origin) => handleReport(current, paid, origin)}
          />
        ) : tab === 'trip' ? (
          <TripScreen state={trips} fx={fx} city={city} section={tripSection} onSectionChange={setTripSection} />
        ) : tab === 'cash' ? (
          <WalletScreen
            wallet={wallet}
            currency={walletCurrency}
            onCurrencyChange={setWalletCurrency}
            transactions={walletTx}
            fx={fx}
            request={cashRequest}
            onSaveWallet={saveWallet}
            onConfirmPayment={confirmPayment}
            liveRates={live.rates}
            myRates={myRates}
            onMyRateChange={(local, homePerLocal) =>
              setMyRates((prev) => {
                const next = { ...prev };
                if (homePerLocal === null) delete next[local];
                else next[local] = { home: currency, homePerLocal, savedAt: Date.now() };
                return next;
              })
            }
            countryCode={city.countryCode}
            cityCurrency={city.currency}
          />
        ) : tab === 'settings' ? (
          <SettingsScreen
            city={city}
            currency={currency}
            autoLocate={autoLocate}
            onAutoLocateChange={setAutoLocate}
            onOpenPicker={setPicker}
            onCurrencyChange={setCurrency}
            rates={live.rates}
            ratesUpdatedAt={live.updatedAt}
            historyCount={history.length}
            walletCents={walletTotal(wallet)}
            walletCurrency={walletCurrency}
            onClearHistory={() => setHistory([])}
            onResetWallet={() => {
              setWallets({});
              setWalletTx([]);
            }}
            onBack={() => changeTab('home')}
          />
        ) : tab === 'notifications' ? (
          <NotificationsScreen
            notifications={notifications}
            rates={live.rates}
            onOpen={openNotification}
            onDemo={import.meta.env.DEV ? sendDemoNotification : undefined}
            onBack={() => changeTab('home')}
          />
        ) : tab === 'home' ? (
          <HomeScreen
            name={user?.name ?? null}
            city={city}
            fx={fx}
            trips={trips}
            history={history}
            wallet={wallet}
            walletCurrency={walletCurrency}
            onNavigate={(next) => {
              // Sem openTrip: ele fecharia o roteiro que o cartão da próxima viagem acabou de abrir
              if (next === 'trip') setTripSection('plan');
              changeTab(next);
            }}
            onOpenSearch={openTrip}
            onOpenConsultation={openConsultation}
          />
        ) : tab === 'history' ? (
          <HistoryScreen
            history={history}
            fx={fx}
            onOpen={openConsultation}
            onClear={() => setHistory([])}
            onStart={() => setTab('scanner')}
          />
        ) : (
          <ScannerScreen
            city={city}
            fx={fx}
            productId={productId}
            onProductChange={setProductId}
            priceInput={priceInput}
            onPriceChange={setPriceInput}
            onVerify={handleVerify}
          />
        )}
      </main>

      <AppFooter />
      <BottomNav active={tab} onChange={changeTab} />

      <NotificationToast
        toast={toast ? { id: toast.id, ...describeNotification(toast, i18n, live.rates) } : null}
        onOpen={() => {
          if (!toast) return;
          notifications.markRead(toast.id);
          openNotification(toast);
          setToast(null);
        }}
        onClose={() => setToast(null)}
      />

      <AppMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        sections={menuSections}
        account={user ? { name: user.name, email: user.email } : null}
        onSignIn={() => navigate('login')}
        onLogout={() => setConfirmLogout(true)}
      />
      <ConfirmSheet
        open={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        title={t('logout.accountTitle')}
        description={t('logout.accountDescription')}
        confirmLabel={t('logout.accountConfirm')}
        onConfirm={logout}
        danger
      />
    </div>
  );
}
