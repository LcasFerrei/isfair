import { useEffect, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Coins,
  History as HistoryIcon,
  Info,
  Languages,
  LocateFixed,
  Mail,
  MapPin,
  Trash2,
  Wallet as WalletIcon,
} from '../components/icons';
import { CityBadge } from '../components/CityBadge';
import { CurrencyList, LanguageList } from '../components/Choices';
import { ConfirmSheet } from '../components/ui/ConfirmSheet';
import { Button } from '../components/ui/Button';
import { Sheet } from '../components/ui/Sheet';
import { IconCircle, ListRow, PageTitle } from '../components/ui/Section';
import { Flag } from '../components/ui/Flag';
import { Switch } from '../components/ui/Switch';
import { APP_VERSION } from '../config';
import { useAuth } from '../auth/AuthContext';
import { useSyncStatus } from '../lib/sync';
import { getMarketing, setMarketing } from '../lib/accountEmail';
import { formatRelative } from '../lib/format';
import { useRouter } from '../router';
import { CloudCheck, CloudOff, Loader2 } from '../components/icons';
import { CURRENCIES } from '../data/mockData';
import { useI18n } from '../i18n';
import { formatMoney } from '../lib/format';
import type { City, CurrencyCode, WalletCurrency } from '../types';
import { cityName } from '../data/cityNames';

export type PickerKind = 'city' | 'currency' | 'language';

interface SettingsScreenProps {
  city: City;
  currency: CurrencyCode;
  autoLocate: boolean;
  onAutoLocateChange: (value: boolean) => void;
  onOpenPicker: (kind: PickerKind) => void;
  onCurrencyChange: (code: CurrencyCode) => void;
  rates: Record<string, number>;
  ratesUpdatedAt: number | null;
  historyCount: number;
  walletCents: number;
  walletCurrency: WalletCurrency;
  onClearHistory: () => void;
  onResetWallet: () => void;
  onBack: () => void;
}

export function SettingsScreen({
  city,
  currency,
  autoLocate,
  onAutoLocateChange,
  onOpenPicker,
  onCurrencyChange,
  rates,
  ratesUpdatedAt,
  historyCount,
  walletCents,
  walletCurrency,
  onClearHistory,
  onResetWallet,
  onBack,
}: SettingsScreenProps) {
  const { t, tp, info, currencyName } = useI18n();
  const [confirm, setConfirm] = useState<'history' | 'wallet' | null>(null);
  // Idioma e moeda abrem a lista dentro da própria linha, sem janela por cima
  const [expanded, setExpanded] = useState<'language' | 'currency' | null>(null);
  const toggle = (kind: 'language' | 'currency') => setExpanded((current) => (current === kind ? null : kind));
  const arrow = (kind: 'language' | 'currency') => (
    <ChevronDown className={`h-5 w-5 shrink-0 self-center text-ink-3 transition-transform ${expanded === kind ? 'rotate-180' : ''}`} />
  );
  const currencyInfo = CURRENCIES.find((c) => c.code === currency);
  const chevron = <ChevronRight className="h-5 w-5 shrink-0 self-center text-ink-3 rtl:-scale-x-100" />;

  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        aria-label={t('common.back')}
        className="-ms-2 mb-2 grid h-11 w-11 place-items-center rounded-lg transition-colors hover:bg-muted"
      >
        <ArrowLeft className="h-6 w-6 rtl:-scale-x-100" />
      </button>
      <PageTitle title={t('settings.title')} />

      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-8">
        <Group title={t('settings.preferences')}>
          <ListRow
            icon={<IconCircle><Languages className="h-5 w-5" /></IconCircle>}
            title={t('settings.language')}
            subtitle={
              <span className="flex items-center gap-2">
                <Flag code={info.flag} />
                <bdi dir={info.dir}>{info.name}</bdi>
              </span>
            }
            trailing={arrow('language')}
            onClick={() => toggle('language')}
          />
          {expanded === 'language' && (
            <div className="-mx-4 animate-fade-in bg-ground">
              <LanguageList onPicked={() => setExpanded(null)} />
            </div>
          )}
          <ListRow
            icon={<IconCircle><MapPin className="h-5 w-5" /></IconCircle>}
            title={t('settings.city')}
            subtitle={
              <span className="flex items-center gap-2">
                <span className="truncate">{cityName(city.name)}</span>
                <CityBadge city={city} />
              </span>
            }
            trailing={chevron}
            onClick={() => onOpenPicker('city')}
          />
          <ListRow
            icon={<IconCircle><Coins className="h-5 w-5" /></IconCircle>}
            title={t('settings.currency')}
            subtitle={
              <span className="flex items-center gap-2">
                {currencyInfo && <Flag code={currencyInfo.flag} />}
                {currencyName(currency)} ({currency})
              </span>
            }
            trailing={arrow('currency')}
            onClick={() => toggle('currency')}
          />
          {expanded === 'currency' && (
            <div className="-mx-4 animate-fade-in bg-ground">
              <CurrencyList
                value={currency}
                onPick={(code) => {
                  onCurrencyChange(code);
                  setExpanded(null);
                }}
                localCurrency={city.currency}
                rates={rates}
                ratesUpdatedAt={ratesUpdatedAt}
              />
            </div>
          )}
          <ListRow
            icon={<IconCircle><LocateFixed className="h-5 w-5" /></IconCircle>}
            title={t('settings.autoLocate')}
            subtitle={t('settings.autoLocateHint')}
            trailing={<Switch checked={autoLocate} onChange={onAutoLocateChange} label={t('settings.autoLocate')} />}
          />
          <MarketingRow />
        </Group>

        <div>
          <Group title={t('settings.data')}>
            <ListRow
              icon={<IconCircle><HistoryIcon className="h-5 w-5" /></IconCircle>}
              title={t('settings.clearHistory')}
              subtitle={tp('settings.savedChecks', historyCount)}
              trailing={chevron}
              onClick={historyCount > 0 ? () => setConfirm('history') : undefined}
            />
            <ListRow
              icon={<IconCircle><WalletIcon className="h-5 w-5" /></IconCircle>}
              title={t('settings.resetWallet')}
              subtitle={t('settings.balance', { amount: formatMoney(walletCents / 100, walletCurrency) })}
              trailing={chevron}
              onClick={walletCents > 0 ? () => setConfirm('wallet') : undefined}
            />
            <DeleteAccountRow />
            <SyncNote />
          </Group>

          <Group title={t('settings.about')}>
            <ListRow
              icon={<IconCircle><Info className="h-5 w-5" /></IconCircle>}
              title={t('settings.version')}
              subtitle={t('settings.disclaimer')}
              trailing={<span className="self-center font-mono text-sm text-ink-2">{APP_VERSION}</span>}
            />
          </Group>
        </div>
      </div>

      <ConfirmSheet
        open={confirm === 'history'}
        onClose={() => setConfirm(null)}
        title={t('settings.clearHistoryTitle')}
        description={tp('settings.clearHistoryText', historyCount)}
        confirmLabel={t('settings.clearHistoryConfirm')}
        onConfirm={onClearHistory}
        danger
      />
      <ConfirmSheet
        open={confirm === 'wallet'}
        onClose={() => setConfirm(null)}
        title={t('settings.resetWalletTitle')}
        description={t('settings.resetWalletText')}
        confirmLabel={t('settings.resetWalletConfirm')}
        onConfirm={onResetWallet}
        danger
      />
    </div>
  );
}

/** Ofertas de viagem por e-mail. Só aparece com conta e com o envio de e-mails configurado. */
function MarketingRow() {
  const { t, lang } = useI18n();
  const { user, isLocalOnly } = useAuth();
  const [value, setValue] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const userId = user?.id;

  useEffect(() => {
    if (!userId || isLocalOnly) return;
    let alive = true;
    void getMarketing().then((current) => alive && setValue(current));
    return () => {
      alive = false;
    };
  }, [userId, isLocalOnly]);

  if (!userId || isLocalOnly || value === null) return null;

  const change = async (next: boolean) => {
    if (saving) return;
    setValue(next);
    setSaving(true);
    setFailed(false);
    const ok = await setMarketing(next, lang);
    if (!ok) {
      setValue(!next);
      setFailed(true);
    }
    setSaving(false);
  };

  return (
    <ListRow
      icon={<IconCircle><Mail className="h-5 w-5" /></IconCircle>}
      title={t('settings.marketing')}
      subtitle={failed ? t('settings.marketingError') : t('settings.marketingHint')}
      trailing={<Switch checked={value} onChange={change} label={t('settings.marketing')} />}
    />
  );
}

/** Excluir a conta e tudo dela, aqui e na nuvem (LGPD, art. 18). Só aparece para quem está logado. */
function DeleteAccountRow() {
  const { t } = useI18n();
  const { user, deleteAccount } = useAuth();
  const { navigate } = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  if (!user) return null;

  const close = () => {
    if (busy) return;
    setOpen(false);
    setFailed(false);
  };
  const confirm = async () => {
    setBusy(true);
    setFailed(false);
    try {
      await deleteAccount();
      setBusy(false);
      setOpen(false);
      navigate('landing');
    } catch {
      setBusy(false);
      setFailed(true);
    }
  };

  return (
    <>
      <ListRow
        icon={<IconCircle><Trash2 className="h-5 w-5" /></IconCircle>}
        title={t('settings.deleteAccount')}
        subtitle={t('settings.deleteAccountHint')}
        trailing={<ChevronRight className="h-5 w-5 shrink-0 self-center text-ink-3 rtl:-scale-x-100" />}
        onClick={() => setOpen(true)}
      />
      <Sheet open={open} onClose={close} title={t('settings.deleteAccountTitle')}>
        <p className="text-ink-2">{t('settings.deleteAccountText')}</p>
        {failed && (
          <p role="alert" className="mt-3 text-sm font-semibold text-abusive">
            {t('settings.deleteAccountError')}
          </p>
        )}
        <div className="mt-6 grid gap-2">
          <Button size="lg" className="bg-abusive text-white hover:bg-abusive/90" disabled={busy} onClick={confirm}>
            {busy ? t('settings.deleteAccountBusy') : t('settings.deleteAccountConfirm')}
          </Button>
          <Button size="lg" variant="secondary" disabled={busy} onClick={close}>
            {t('common.cancel')}
          </Button>
        </div>
      </Sheet>
    </>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-6">
      <h3 className="label mb-2">{title}</h3>
      <div className="panel divide-y divide-line overflow-hidden px-4">{children}</div>
    </section>
  );
}

/** Onde os dados estão salvos: só aqui (sem conta) ou na conta, com a situação da última sincronização */
function SyncNote() {
  const { t } = useI18n();
  const { user, isLocalOnly } = useAuth();
  const { navigate } = useRouter();
  const sync = useSyncStatus();

  if (!user || isLocalOnly) {
    return (
      <p className="py-3 text-xs text-ink-2">
        {t('settings.localOnly')}{' '}
        {!isLocalOnly && (
          <button type="button" onClick={() => navigate('login')} className="font-semibold text-action underline underline-offset-2">
            {t('sync.signIn')}
          </button>
        )}
      </p>
    );
  }

  const icon =
    sync.state === 'syncing' ? (
      <Loader2 className="h-4 w-4 shrink-0 motion-safe:animate-spin" />
    ) : sync.state === 'offline' || sync.state === 'error' ? (
      <CloudOff className="h-4 w-4 shrink-0 text-tourist" />
    ) : (
      <CloudCheck className="h-4 w-4 shrink-0 text-fair" />
    );
  const line =
    sync.state === 'syncing'
      ? t('sync.syncing')
      : sync.state === 'offline'
        ? t('sync.offline')
        : sync.state === 'error'
          ? t('sync.error')
          : sync.at
            ? t('sync.synced', { time: formatRelative(sync.at) })
            : t('sync.syncing');

  return (
    <div className="py-3 text-xs text-ink-2">
      <p role="status" className="flex items-center gap-1.5 font-semibold text-ink">
        {icon}
        {line}
      </p>
      <p className="mt-1">{t('sync.note')}</p>
    </div>
  );
}
