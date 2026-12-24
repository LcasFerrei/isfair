import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowUpRight, Banknotes, Check, Minus, Pencil, Plus, ShieldAlert } from '../components/icons';
import { Banknote, Coin, MoneyStack } from '../components/Money';
import { Button } from '../components/ui/Button';
import { MoneyField } from '../components/ui/MoneyField';
import { IconCircle, ListRow, PageTitle, SectionHeading } from '../components/ui/Section';
import { AdSlot } from '../components/AdSlot';
import { CurrencyTabs } from '../components/CurrencyTabs';
import { MobilePayPanel, RatePanel, TipPanel } from '../components/WalletExtras';
import { findProduct } from '../data/mockData';
import { MONEY, isWalletCurrency } from '../data/money';
import { useI18n } from '../i18n';
import { breakdown, hasCoinTwin, planPayment, toCents, walletCoins, walletCounts, walletPieces, walletTotal } from '../lib/cash';
import { cn } from '../lib/cn';
import { formatMoney, formatDate, formatForeign, isSameCurrency, parseMoney, toInputValue } from '../lib/format';
import type { MyRates } from '../lib/myRates';
import type { CashRequest, Denomination, FxContext, Wallet, WalletCurrency, WalletTx } from '../types';

/** Moeda da carteira aberta, disponível para todos os componentes da tela */
const WalletCurrencyContext = createContext<WalletCurrency>('BRL');

function useWalletMoney() {
  const currency = useContext(WalletCurrencyContext);
  return { currency, money: (value: number) => formatMoney(value, currency) };
}

type Mode = 'overview' | 'edit' | 'pay';

/** Guardamos o tipo do aviso, não o texto, para ele acompanhar a troca de idioma */
type Notice = { kind: 'updated' } | { kind: 'paid'; changeCents: number };

interface WalletScreenProps {
  wallet: Wallet;
  /** Moeda da carteira aberta (real, dólar ou euro) */
  currency: WalletCurrency;
  onCurrencyChange: (currency: WalletCurrency) => void;
  transactions: WalletTx[];
  fx: FxContext;
  request: CashRequest | null;
  onSaveWallet: (next: Wallet) => void;
  onConfirmPayment: (pay: Wallet, totalCents: number) => void;
  /** Cotação do dia, sem a do turista: base para comparar com a casa de câmbio */
  liveRates: Record<string, number>;
  myRates: MyRates;
  onMyRateChange: (local: string, homePerLocal: number | null) => void;
  /** País e moeda da cidade atual (costume de gorjeta e pagamento pelo celular) */
  countryCode: string;
  cityCurrency: string;
}

export function WalletScreen(props: WalletScreenProps) {
  return (
    <WalletCurrencyContext.Provider value={props.currency}>
      <WalletScreenContent {...props} />
    </WalletCurrencyContext.Provider>
  );
}

function WalletScreenContent({
  wallet,
  currency,
  onCurrencyChange,
  transactions,
  fx,
  request,
  onSaveWallet,
  onConfirmPayment,
  liveRates,
  myRates,
  onMyRateChange,
  countryCode,
  cityCurrency,
}: WalletScreenProps) {
  const { productName } = useI18n();
  // Pagamento vindo de uma consulta: só abre direto se a carteira dessa moeda existir
  const payable = request !== null && request.currency === currency;
  const [mode, setMode] = useState<Mode>(payable ? 'pay' : 'overview');
  const [editReturn, setEditReturn] = useState<Mode>('overview');
  const [totalInput, setTotalInput] = useState(payable && request ? toInputValue(request.amount) : '');
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [mode]);

  const openEdit = (from: Mode) => {
    setEditReturn(from);
    setMode('edit');
  };

  if (mode === 'edit') {
    return (
      <EditWallet
        wallet={wallet}
        onCancel={() => setMode(editReturn)}
        onSave={(next) => {
          onSaveWallet(next);
          setNotice(editReturn === 'overview' ? { kind: 'updated' } : null);
          setMode(editReturn);
        }}
      />
    );
  }

  if (mode === 'pay') {
    const product = findProduct(request?.productId);
    const itemName = request?.itemName ?? (product ? productName(product) : null);
    return (
      <PayView
        wallet={wallet}
        fx={fx}
        label={itemName ?? undefined}
        totalInput={totalInput}
        onTotalChange={setTotalInput}
        onBack={() => setMode('overview')}
        onEditWallet={() => openEdit('pay')}
        onConfirm={(pay, totalCents) => {
          onConfirmPayment(pay, totalCents);
          setTotalInput('');
          setNotice({ kind: 'paid', changeCents: walletTotal(pay) - totalCents });
          setMode('overview');
        }}
      />
    );
  }

  return (
    <Overview
      wallet={wallet}
      onCurrencyChange={(next) => {
        setNotice(null);
        setTotalInput('');
        onCurrencyChange(next);
      }}
      unsupportedCurrency={request && !isWalletCurrency(request.currency) ? request.currency : null}
      transactions={transactions.filter((tx) => (tx.currency ?? 'BRL') === currency)}
      fx={fx}
      notice={notice}
      onPay={() => {
        setNotice(null);
        setMode('pay');
      }}
      onEdit={() => {
        setNotice(null);
        openEdit('overview');
      }}
      extras={
        <>
          <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-8">
            <TipPanel
              key={currency}
              currency={currency}
              countryCode={countryCode}
              cityCurrency={cityCurrency}
              walletEmpty={walletTotal(wallet) === 0}
              onPay={(amount) => {
                setNotice(null);
                setTotalInput(toInputValue(amount));
                setMode('pay');
              }}
            />
            <RatePanel key={`${currency}:${fx.code}`} local={currency} home={fx.code} liveRates={liveRates} mine={myRates} onChange={onMyRateChange} />
          </div>
          <MobilePayPanel currency={currency} />
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------ */

interface OverviewProps {
  wallet: Wallet;
  onCurrencyChange: (currency: WalletCurrency) => void;
  /** Moeda de um pagamento pedido que ainda não tem carteira (ex.: JPY) */
  unsupportedCurrency: string | null;
  transactions: WalletTx[];
  fx: FxContext;
  notice: Notice | null;
  onPay: () => void;
  onEdit: () => void;
  /** Gorjeta, câmbio e pagamento pelo celular, entre as movimentações e o anúncio */
  extras: ReactNode;
}

function Overview({ wallet, onCurrencyChange, unsupportedCurrency, transactions, fx, notice, onPay, onEdit, extras }: OverviewProps) {
  const { t, tp } = useI18n();
  const { currency, money } = useWalletMoney();
  const totalCents = walletTotal(wallet);
  const { notes, coins } = walletCounts(wallet, currency);
  const empty = totalCents === 0;

  const noticeText = !notice
    ? null
    : notice.kind === 'updated'
      ? t('wallet.updated')
      : notice.changeCents > 0
        ? t('wallet.paidWithChange', { change: money(notice.changeCents / 100) })
        : t('wallet.paid');

  return (
    <div>
      <PageTitle title={t('wallet.title')} subtitle={t('wallet.subtitle')} />

      {/* Uma carteira por moeda */}
      <CurrencyTabs value={currency} onChange={onCurrencyChange} label={t('wallet.chooseCurrency')} className="mt-4" />

      {unsupportedCurrency && (
        <p className="mt-4 rounded-lg border border-tourist-line bg-tourist-soft px-4 py-3 text-sm text-tourist">
          {t('wallet.unsupported', { currency: unsupportedCurrency })}
        </p>
      )}

      {noticeText && (
        <p className="mt-4 flex animate-fade-in items-start gap-2 rounded-lg border border-fair-line bg-fair-soft px-4 py-3 text-sm font-medium text-fair-text">
          <Check className="mt-0.5 h-4 w-4 shrink-0" /> {noticeText}
        </p>
      )}

      <div className="lg:grid lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-x-8">
        <section className="mt-4 rounded-xl bg-navy text-white">
          <div className="p-4 lg:p-6">
            <div className="flex items-baseline justify-between gap-3">
              <p className="label !text-white/75">{t('wallet.cash')}</p>
              <p className="text-xs text-white/75">
                {tp('wallet.notes', notes)} · {tp('wallet.coins', coins)}
              </p>
            </div>
            <p className="mt-1 font-mono text-4xl font-semibold tabular-nums tracking-tight lg:text-5xl">
              <bdi dir="ltr">{money(totalCents / 100)}</bdi>
            </p>
            {!isSameCurrency(fx, currency) && (
              <p className="mt-1 font-mono text-sm tabular-nums text-white/75">
                <bdi dir="ltr">≈ {formatForeign(totalCents / 100, fx, currency)}</bdi>
              </p>
            )}
          </div>
          {/* Altos e na largura toda: dá para usar com o polegar, com a outra mão ocupada */}
          <div className="grid grid-cols-2 divide-x divide-white/20 border-t border-white/20 rtl:divide-x-reverse">
            <button
              type="button"
              onClick={onPay}
              disabled={empty}
              className="flex h-16 items-center justify-center gap-2 rounded-es-xl px-3 font-bold transition-colors hover:bg-navy-2 disabled:text-white/50 disabled:hover:bg-transparent"
            >
              <Banknotes className="h-6 w-6 shrink-0" /> {t('wallet.pay')}
            </button>
            <button
              type="button"
              onClick={onEdit}
              className="flex h-16 items-center justify-center gap-2 rounded-ee-xl px-3 font-bold transition-colors hover:bg-navy-2"
            >
              {empty ? <Plus className="h-6 w-6 shrink-0" /> : <Pencil className="h-5 w-5 shrink-0" />}
              {empty ? t('wallet.addMoney') : t('wallet.update')}
            </button>
          </div>
        </section>

        {empty ? (
          <div className="mt-4 rounded-xl border border-dashed border-ink-3 p-4 lg:col-start-2 lg:row-start-1 lg:self-start lg:p-6">
            <p className="font-semibold">{t('wallet.emptyTitle')}</p>
            <p className="mt-1 text-sm text-ink-2">{t('wallet.emptyText')}</p>
          </div>
        ) : (
          <section className="mt-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-4">
            <SectionHeading title={t('wallet.pieces')} />
            <div className="panel divide-y divide-line px-3 sm:px-4">
              {walletPieces(wallet, currency).map(({ denom, count }) => (
                <PieceRow
                  key={denom.value}
                  denom={denom}
                  trailing={
                    <span className="text-end">
                      <span className="block font-semibold font-mono tabular-nums">×{count}</span>
                      <span dir="ltr" className="block text-sm font-mono tabular-nums text-ink-2 ltr:text-right rtl:text-left">
                        {money((toCents(denom.value) * count) / 100)}
                      </span>
                    </span>
                  }
                />
              ))}
            </div>
          </section>
        )}

        <section className="mt-8 lg:col-start-1 lg:row-start-2">
          <SectionHeading title={t('wallet.activity')} />
          {transactions.length === 0 ? (
            <p className="border-t border-line pt-3 text-sm text-ink-2">{t('wallet.noActivity')}</p>
          ) : (
            <div className="panel divide-y divide-line px-3 sm:px-4">
              {transactions.slice(0, 20).map((tx) => (
                <TxRow key={tx.id} tx={tx} />
              ))}
            </div>
          )}
        </section>

      </div>

      {extras}

      <AdSlot placement="wallet" className="mt-8" />
    </div>
  );
}

function TxRow({ tx }: { tx: WalletTx }) {
  const { t, productName } = useI18n();
  const { money } = useWalletMoney();
  const positive = tx.deltaCents > 0;
  const amount = `${positive ? '+' : '−'} ${money(Math.abs(tx.deltaCents) / 100)}`;
  const amountEl = (
    <span dir="ltr" className={cn('self-center font-semibold font-mono tabular-nums', tx.type === 'adjust' && positive && 'text-fair-text')}>
      {amount}
    </span>
  );

  if (tx.type === 'payment') {
    const product = findProduct(tx.productId);
    const itemName = tx.itemName ?? (product ? productName(product) : null);
    return (
      <ListRow
        icon={<IconCircle><ArrowUpRight className="h-5 w-5 rtl:-scale-x-100" /></IconCircle>}
        title={itemName ?? tx.label ?? t('wallet.payment')}
        subtitle={t('wallet.paymentDetail', {
          date: formatDate(tx.createdAt),
          paid: money((tx.paidCents ?? 0) / 100),
          change: money((tx.changeCents ?? 0) / 100),
        })}
        trailing={amountEl}
      />
    );
  }

  return (
    <ListRow
      icon={<IconCircle><Pencil className="h-4 w-4" /></IconCircle>}
      title={t('wallet.adjusted')}
      subtitle={formatDate(tx.createdAt)}
      trailing={amountEl}
    />
  );
}

/* ------------------------------------------------------------------ */

function EditWallet({ wallet, onCancel, onSave }: { wallet: Wallet; onCancel: () => void; onSave: (next: Wallet) => void }) {
  const { t } = useI18n();
  const { currency, money } = useWalletMoney();
  const [draft, setDraft] = useState<Wallet>(wallet);
  const setCount = (value: number, count: number) =>
    setDraft((d) => {
      const next = { ...d };
      if (count > 0) next[value] = count;
      else delete next[value];
      return next;
    });

  // Peso argentino: as moedas quase não circulam e a lista vem vazia
  const renderGroup = (title: string, list: Denomination[]) =>
    list.length > 0 && (
    <section className="mt-6">
      <SectionHeading title={title} />
      <div className="panel divide-y divide-line px-3 sm:px-4">
        {list.map((denom) => (
          <PieceRow
            key={denom.value}
            denom={denom}
            subtitle={hasCoinTwin(denom, currency) ? t('wallet.noteOrCoin') : undefined}
            wrap={hasCoinTwin(denom, currency)}
            trailing={<Stepper value={draft[denom.value] ?? 0} onChange={(n) => setCount(denom.value, n)} />}
          />
        ))}
      </div>
    </section>
  );

  return (
    <div>
      <BackButton onClick={onCancel} />
      <PageTitle title={t('wallet.editTitle')} subtitle={t('wallet.editSubtitle')} />
      <div className="lg:grid lg:grid-cols-2 lg:gap-x-8">
        {renderGroup(t('wallet.banknotes'), MONEY[currency].notes)}
        {renderGroup(t('wallet.coinsTitle'), walletCoins(currency))}
      </div>

      <div className="sticky bottom-[calc(61px+env(safe-area-inset-bottom))] z-10 -mx-4 mt-6 border-t border-line bg-white px-4 py-3 lg:bottom-0 lg:mx-0 lg:flex lg:items-center lg:justify-end lg:gap-8 lg:border-x lg:px-6">
        <div className="mb-3 flex items-baseline justify-between lg:mb-0 lg:gap-3">
          <span className="text-ink-2">{t('wallet.total')}</span>
          <span dir="ltr" className="text-xl font-bold font-mono tabular-nums">
            {money(walletTotal(draft) / 100)}
          </span>
        </div>
        <Button size="lg" className="w-full lg:w-72" onClick={() => onSave(draft)}>
          {t('wallet.save')}
        </Button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

interface PayViewProps {
  wallet: Wallet;
  fx: FxContext;
  label?: string;
  totalInput: string;
  onTotalChange: (value: string) => void;
  onBack: () => void;
  onEditWallet: () => void;
  onConfirm: (pay: Wallet, totalCents: number) => void;
}

function PayView({ wallet, fx, label, totalInput, onTotalChange, onBack, onEditWallet, onConfirm }: PayViewProps) {
  const { t, describePieces } = useI18n();
  const { currency, money } = useWalletMoney();
  const [manual, setManual] = useState<Wallet | null>(null);

  const total = parseMoney(totalInput);
  const totalCents = Number.isFinite(total) && total > 0 ? toCents(total) : 0;
  const balanceCents = walletTotal(wallet);
  const suggested = useMemo(() => planPayment(wallet, totalCents, currency), [wallet, totalCents]);

  const pay = manual ?? suggested;
  const payCents = pay ? walletTotal(pay) : 0;
  const changeCents = payCents - totalCents;
  const change = useMemo(() => (changeCents > 0 ? breakdown(changeCents, currency) : []), [changeCents]);

  const setManualCount = (value: number, count: number) =>
    setManual((m) => {
      const next = { ...(m ?? {}) };
      if (count > 0) next[value] = count;
      else delete next[value];
      return next;
    });

  return (
    <div>
      <BackButton onClick={onBack} />
      <PageTitle title={t('wallet.payTitle')} subtitle={label} />

      <div className="lg:grid lg:grid-cols-2 lg:gap-x-8">
        <div>
          <div className="panel mt-4 p-4 lg:p-6">
            <MoneyField
              id="total"
              currency={currency}
              label={t('wallet.purchaseTotal')}
              value={totalInput}
              onChange={(v) => {
                onTotalChange(v);
                setManual(null);
              }}
              hint={`${totalCents > 0 && !isSameCurrency(fx, currency) ? `≈ ${formatForeign(total, fx, currency)} · ` : ''}${t('wallet.inWallet', { amount: money(balanceCents / 100) })}`}
            />
          </div>

          {totalCents > 0 && balanceCents < totalCents && (
            <div className="mt-4 rounded-lg border border-abusive-line bg-abusive-soft p-4">
              <p className="font-semibold text-abusive-text">{t('wallet.insufficient')}</p>
              <p className="mt-1 text-sm text-ink-2">
                {t('wallet.missingCash', { amount: money((totalCents - balanceCents) / 100) })}
              </p>
              <Button size="sm" variant="secondary" className="mt-3 bg-white" onClick={onEditWallet}>
                {t('wallet.updateWallet')}
              </Button>
            </div>
          )}

        </div>
        {totalCents > 0 && pay && (
          <div>
            <section className="panel mt-4 animate-fade-in">
              <div className="p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-semibold">{t('wallet.handOver')}</span>
                  <span dir="ltr" className="text-lg font-bold font-mono tabular-nums">
                    {money(payCents / 100)}
                  </span>
                </div>
                <p className="text-sm text-ink-2">{manual ? t('wallet.yourChoice') : t('wallet.bestCombo')}</p>
                <div className="mt-3 min-h-9">
                  <MoneyStack pieces={walletPieces(pay, currency)} />
                </div>
              </div>
              <div className="perforation" />
              <div className="p-4">
                {changeCents > 0 ? (
                  <>
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-semibold">{t('wallet.changeDue')}</span>
                      <span className="text-end">
                        <span dir="ltr" className="block text-2xl font-bold font-mono tabular-nums text-fair-text">
                          {money(changeCents / 100)}
                        </span>
                        {!isSameCurrency(fx, currency) && <span className="block text-sm text-ink-2">≈ {formatForeign(changeCents / 100, fx, currency)}</span>}
                      </span>
                    </div>
                    <div className="mt-3">
                      <MoneyStack pieces={change} />
                    </div>
                    <p className="mt-3 text-sm text-ink-2">{t('wallet.forExample', { pieces: describePieces(change) })}</p>
                  </>
                ) : changeCents === 0 ? (
                  <p className="font-semibold text-fair-text">{t('wallet.exact')}</p>
                ) : (
                  <p className="font-semibold text-abusive-text">
                    {t('wallet.missingPieces', { amount: money(-changeCents / 100) })}
                  </p>
                )}
              </div>
            </section>

            <button
              type="button"
              onClick={() => setManual(manual ? null : { ...(suggested ?? {}) })}
              className="mt-1 flex min-h-[44px] items-center text-sm font-semibold text-action underline-offset-4 hover:underline"
            >
              {manual ? t('wallet.backToSuggestion') : t('wallet.otherNotes')}
            </button>

            {manual && (
              <section className="mt-2 panel animate-fade-in divide-y divide-line px-3 sm:px-4">
                {walletPieces(wallet, currency).map(({ denom, count }) => (
                  <PieceRow
                    key={denom.value}
                    denom={denom}
                    subtitle={t('wallet.youHave', { count })}
                    trailing={
                      <Stepper value={manual[denom.value] ?? 0} max={count} onChange={(n) => setManualCount(denom.value, n)} />
                    }
                  />
                ))}
              </section>
            )}

            <div className="mt-5">
              <ListRow
                icon={
                  <IconCircle className="text-tourist">
                    <ShieldAlert className="h-5 w-5" />
                  </IconCircle>
                }
                title={t('wallet.checkTitle')}
                subtitle={t('wallet.checkText')}
              />
            </div>

            <Button size="lg" className="mt-5 w-full" disabled={changeCents < 0} onClick={() => onConfirm(pay, totalCents)}>
              {t('wallet.confirmPaid')}
            </Button>
            <p className="mt-2 text-center text-xs text-ink-2">{t('wallet.confirmHint')}</p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function PieceRow({ denom, subtitle, wrap, trailing }: { denom: Denomination; subtitle?: string; wrap?: boolean; trailing: ReactNode }) {
  const { t, noteLabel } = useI18n();
  const { money } = useWalletMoney();
  const fallbackSubtitle =
    denom.kind === 'note'
      ? noteLabel(denom) || t('wallet.banknote')
      : denom.label || t('wallet.coin');
  return (
    <div className="flex items-center gap-2 py-3 sm:gap-3">
      <div className="flex w-24 shrink-0 justify-center sm:w-[100px]">
        {denom.kind === 'note' ? <Banknote denom={denom} compact /> : <Coin denom={denom} scale={1.4} />}
      </div>
      <div className="min-w-0 flex-1">
        <p dir="ltr" className="whitespace-nowrap text-left rtl:text-right font-semibold font-mono text-[15px] tabular-nums sm:text-base">
          {money(denom.value)}
        </p>
        <p className={cn('text-sm text-ink-2', wrap ? 'line-clamp-2' : 'truncate')}>
          {subtitle ?? fallbackSubtitle}
        </p>
      </div>
      {trailing}
    </div>
  );
}

function Stepper({ value, onChange, max }: { value: number; onChange: (n: number) => void; max?: number }) {
  const { t } = useI18n();
  const btn = 'grid h-11 w-11 place-items-center rounded-lg border border-ink-3 bg-white transition-colors hover:bg-muted active:bg-muted-2 disabled:border-line disabled:text-ink-3/60';
  return (
    <div dir="ltr" className="flex shrink-0 items-center gap-1">
      <button type="button" aria-label={t('common.less')} className={btn} disabled={value === 0} onClick={() => onChange(value - 1)}>
        <Minus className="h-5 w-5" />
      </button>
      <span className="w-8 text-center text-lg font-semibold font-mono tabular-nums">{value}</span>
      <button
        type="button"
        aria-label={t('common.more')}
        className={btn}
        disabled={max !== undefined && value >= max}
        onClick={() => onChange(value + 1)}
      >
        <Plus className="h-5 w-5" />
      </button>
    </div>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t('common.back')}
      className="-ms-2 mb-2 grid h-11 w-11 place-items-center rounded-lg transition-colors hover:bg-muted"
    >
      <ArrowLeft className="h-6 w-6 rtl:-scale-x-100" />
    </button>
  );
}
