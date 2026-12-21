import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, ChevronDown, Loader2, LocateFixed, MapPin, Menu } from './icons';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useI18n, type UiKey } from '../i18n';
import { cn } from '../lib/cn';
import { formatFx } from '../lib/format';
import { locateCity, type GeoErrorKey } from '../lib/geo';
import type { PickerKind } from '../screens/SettingsScreen';
import type { City, CurrencyCode, Tab } from '../types';
import { Link } from '../router';
import { isNavActive, NAV_ITEMS } from './BottomNav';
import { CityAutocomplete } from './CityAutocomplete';
import { CurrencyList, Dropdown } from './Choices';
import { Logo } from './Logo';

interface HeaderProps {
  tab: Tab;
  onTabChange: (tab: Tab) => void;
  city: City;
  onCityChange: (city: City) => void;
  currency: CurrencyCode;
  onCurrencyChange: (code: CurrencyCode) => void;
  /** Reais por unidade de cada moeda (todas as da API) */
  rates: Record<string, number>;
  /** Data da cotação; null quando está usando a reserva offline */
  ratesUpdatedAt: number | null;
  /** Seletor aberto (controlado pelo App para a tela de Configurações também poder abrir) */
  picker: PickerKind | null;
  onPickerChange: (picker: PickerKind | null) => void;
  /** Detectar a cidade ao abrir o app, se a localização já foi autorizada */
  autoLocate: boolean;
  onMenuOpen: () => void;
  unreadNotifications: number;
  onNotificationsOpen: () => void;
}

const CITY_FIELD = 'header-city';
const MAX_RECENTS = 5;

export function Header({
  tab,
  onTabChange,
  city,
  onCityChange,
  currency,
  onCurrencyChange,
  rates,
  ratesUpdatedAt,
  picker,
  onPickerChange,
  autoLocate,
  onMenuOpen,
  unreadNotifications,
  onNotificationsOpen,
}: HeaderProps) {
  const { t, info } = useI18n();
  const currencyButton = useRef<HTMLButtonElement>(null);
  const closePicker = () => onPickerChange(null);
  const [recents, setRecents] = useLocalStorage<City[]>('isfair:recent-cities', []);
  const [locating, setLocating] = useState(false);
  // Guardamos a chave/cidade, não o texto: assim o aviso muda junto com o idioma
  const [locationError, setLocationError] = useState<GeoErrorKey | null>(null);
  const [locatedCity, setLocatedCity] = useState<City | null>(null);

  const detectCity = useCallback(
    async (silent = false) => {
      setLocating(true);
      setLocationError(null);
      try {
        const found = await locateCity(info.api);
        onCityChange(found);
        setLocatedCity(found);
        if (!silent) onPickerChange(null);
      } catch (error) {
        if (!silent) setLocationError((error as Error).message as GeoErrorKey);
      } finally {
        setLocating(false);
      }
    },
    [onCityChange, onPickerChange, info.api],
  );

  // Se o turista já autorizou a localização antes, atualiza a cidade sozinho ao abrir o app.
  useEffect(() => {
    if (!autoLocate || !window.isSecureContext || !navigator.permissions) return;
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((permission) => {
        if (permission.state === 'granted') void detectCity(true);
      })
      .catch(() => {});
    // Só ao abrir o app (ou ao religar a opção), não a cada nova referência de detectCity
  }, [autoLocate]);

  const chooseCity = (next: City) => {
    if (!next.curated) setRecents((prev) => [next, ...prev.filter((c) => c.id !== next.id)].slice(0, MAX_RECENTS));
    setLocatedCity(null);
    setLocationError(null);
    onCityChange(next);
  };

  // Pedido de trocar a cidade vindo de outra tela (Configurações, notificação): leva ao campo da barra
  useEffect(() => {
    if (picker !== 'city') return;
    onPickerChange(null);
    document.getElementById(CITY_FIELD)?.focus();
  }, [picker, onPickerChange]);

  const errorText = locationError ? t(locationError as UiKey) : null;
  const locatedText = locatedCity
    ? t(locatedCity.curated ? 'header.located' : 'header.locatedEstimated', { city: locatedCity.name })
    : null;

  return (
    <header className="sticky top-0 z-30 print:hidden">
      {/* Faixa institucional: marca, telas (no site) e conta */}
      <div className="bg-petrol pt-[env(safe-area-inset-top)] text-white">
        <div className="flex h-14 items-center gap-1 px-4 lg:mx-auto lg:h-16 lg:max-w-7xl lg:px-6">
          <Link to="landing" aria-label="Fairuno" className="shrink-0">
            <Logo inverted />
          </Link>
          <nav className="ms-8 hidden h-full shrink-0 lg:flex">
            {NAV_ITEMS.map((item) => {
              const active = isNavActive(item.tab, tab);
              return (
                <button
                  key={item.tab}
                  type="button"
                  data-tab={item.tab}
                  onClick={() => onTabChange(item.tab)}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'h-full whitespace-nowrap border-b-[3px] border-t-[3px] border-t-transparent px-4 text-[15px] font-semibold transition-colors',
                    active ? 'border-b-gold text-white' : 'border-b-transparent text-white/75 hover:text-white',
                  )}
                >
                  {t(item.label)}
                </button>
              );
            })}
          </nav>
          <button
            type="button"
            onClick={onNotificationsOpen}
            aria-label={
              unreadNotifications > 0 ? t('header.notificationsUnread', { n: unreadNotifications }) : t('menu.notifications')
            }
            className="relative ms-auto grid h-11 w-11 shrink-0 place-items-center rounded-lg transition-colors hover:bg-petrol-2"
          >
            <Bell className="h-6 w-6" />
            {unreadNotifications > 0 && (
              <span className="absolute end-1 top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-white px-1 font-mono text-[10px] font-bold leading-none text-petrol tabular-nums">
                {unreadNotifications > 9 ? '9+' : unreadNotifications}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={onMenuOpen}
            aria-label={t('header.openMenu')}
            className="-me-2 grid h-11 w-11 shrink-0 place-items-center rounded-lg transition-colors hover:bg-petrol-2"
          >
            <Menu className="h-6 w-6" />
          </button>
        </div>
      </div>

      {/* Faixa de situação: onde a pessoa está e o câmbio, sempre à vista */}
      <div className="border-b border-line bg-white">
        <div className="flex h-12 items-stretch px-4 lg:mx-auto lg:max-w-7xl lg:px-6">
          <div className="min-w-0 flex-1 lg:w-64 lg:flex-none">
            <CityAutocomplete
              id={CITY_FIELD}
              variant="bar"
              label={t('settings.city')}
              showLabel
              placeholder={t('trip.cityPlaceholder')}
              value={city}
              recents={recents.filter((c) => c.id !== city.id)}
              snap
              onChange={(next) => next && chooseCity(next)}
            />
          </div>
          <button
            type="button"
            onClick={() => void detectCity()}
            disabled={locating}
            aria-label={t('header.locateAria')}
            title={t('header.locate')}
            className="grid w-12 shrink-0 place-items-center border-x border-line text-action transition-colors hover:bg-ground disabled:opacity-60"
          >
            {locating ? <Loader2 className="h-5 w-5 animate-spin" /> : <LocateFixed className="h-5 w-5" />}
          </button>
          <div className="relative -me-2 flex shrink-0 lg:me-0">
          <button
            ref={currencyButton}
            type="button"
            onClick={() => onPickerChange(picker === 'currency' ? null : 'currency')}
            aria-expanded={picker === 'currency'}
            aria-label={`${t('settings.currency')}: ${currency}`}
            className={cn(
              'flex items-center gap-2 px-2 ps-3 text-start transition-colors hover:bg-ground lg:px-4',
              picker === 'currency' && 'bg-ground',
            )}
          >
            <span className="font-mono tabular-nums">
              <bdi dir="ltr" className="block text-sm font-semibold leading-5">
                {currency === city.currency ? currency : `${currency} → ${city.currency}`}
              </bdi>
              {formatFx(currency, city.currency, rates) && (
                <bdi dir="ltr" className="block whitespace-nowrap text-[11px] leading-4 text-ink-2">
                  {formatFx(currency, city.currency, rates)}
                </bdi>
              )}
            </span>
            <ChevronDown className={cn('h-4 w-4 shrink-0 text-ink-2 transition-transform', picker === 'currency' && 'rotate-180')} />
          </button>
          <Dropdown open={picker === 'currency'} onClose={closePicker} anchor={currencyButton} label={t('currency.title')}>
            <CurrencyList
              value={currency}
              onPick={(code) => {
                onCurrencyChange(code);
                closePicker();
                currencyButton.current?.focus();
              }}
              localCurrency={city.currency}
              rates={rates}
              ratesUpdatedAt={ratesUpdatedAt}
              autoFocus
            />
          </Dropdown>
          </div>
        </div>

        {(locatedText || errorText) && (
          <p
            className={cn(
              'flex animate-fade-in items-start gap-1.5 border-t border-line px-4 py-2 text-xs lg:mx-auto lg:max-w-7xl lg:px-6',
              errorText ? 'text-abusive-text' : 'text-ink-2',
            )}
          >
            <MapPin className="mt-px h-3.5 w-3.5 shrink-0" />
            {errorText ?? locatedText}
          </p>
        )}
      </div>

    </header>
  );
}
