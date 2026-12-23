import { useState } from 'react';
import { AdSlot } from '../components/AdSlot';
import { Button } from '../components/ui/Button';
import { ItemThumb } from '../components/DetectedItem';
import { Datum, PageTitle } from '../components/ui/Section';
import { Stamp } from '../components/ui/Stamp';
import { cityOf } from '../data/cities';
import { findProduct } from '../data/mockData';
import { useI18n } from '../i18n';
import { convert, formatMoney, formatDate, formatForeign, isSameCurrency } from '../lib/format';
import type { Consultation, FxContext } from '../types';
import { cityName } from '../data/cityNames';

interface HistoryScreenProps {
  history: Consultation[];
  fx: FxContext;
  onOpen: (consultation: Consultation) => void;
  onClear: () => void;
  onStart: () => void;
}

export function HistoryScreen({ history, fx, onOpen, onClear, onStart }: HistoryScreenProps) {
  const { t, productName } = useI18n();
  const [confirming, setConfirming] = useState(false);

  if (history.length === 0) {
    return (
      <div>
        <PageTitle title={t('history.title')} />
        <div className="panel mt-5 p-5 lg:p-8">
          <p className="text-lg font-bold">{t('history.emptyTitle')}</p>
          <p className="mt-1 text-ink-2">{t('history.emptyText')}</p>
          <Button className="mt-5" onClick={onStart}>
            {t('history.start')}
          </Button>
        </div>
      </div>
    );
  }

  const fairShare = Math.round((history.filter((h) => h.verdict === 'fair').length / history.length) * 100);
  // Consultas em moedas diferentes: o total vai para a moeda do turista
  const currencies = new Set(history.map((h) => h.currency ?? 'BRL'));
  const taxCurrency = currencies.size === 1 ? [...currencies][0] : fx.code;
  const gringoTax = history.reduce((sum, h) => {
    const over = Math.max(0, h.price - h.range.fairMax);
    return sum + (convert(over, h.currency ?? 'BRL', taxCurrency, fx.rates) ?? 0);
  }, 0);

  return (
    <div>
      <div className="flex items-center justify-between">
        <PageTitle title={t('history.title')} />
        <Button
          variant="secondary"
          size="sm"
          className={confirming ? '!border-abusive !bg-abusive !text-white' : ''}
          onClick={() => {
            if (confirming) onClear();
            setConfirming(!confirming);
          }}
          onBlur={() => setConfirming(false)}
        >
          {confirming ? t('common.confirm') : t('common.clear')}
        </Button>
      </div>

      <div className="panel mt-4 grid grid-cols-3 divide-x divide-line rtl:divide-x-reverse">
        {[
          { label: t('history.checks'), value: String(history.length) },
          { label: t('history.fairShare'), value: `${fairShare}%` },
          { label: t('history.gringoTax'), value: formatMoney(gringoTax, taxCurrency) },
        ].map((stat) => (
          // Valores alinhados pela base mesmo quando um rótulo quebra em duas linhas
          <Datum key={stat.label} label={stat.label} className="flex flex-col justify-between p-3 sm:text-xl lg:px-6 lg:py-4 lg:text-2xl">
            <bdi dir="ltr">{stat.value}</bdi>
          </Datum>
        ))}
      </div>

      <ul className="panel mt-4 divide-y divide-line overflow-hidden">
        {history.map((h) => {
          const product = findProduct(h.productId);
          const currency = h.currency ?? 'BRL';
          return (
            <li key={h.id}>
              {/* No celular, duas linhas; no site, colunas de tabela */}
              <button
                type="button"
                onClick={() => onOpen(h)}
                className="flex w-full items-center gap-3 px-4 py-3 text-start transition-colors hover:bg-ground active:bg-muted lg:grid lg:grid-cols-[2.5rem_minmax(0,2fr)_minmax(0,1.5fr)_9rem_9rem_10rem] lg:gap-4 lg:px-6"
              >
                <ItemThumb image={h.item?.image} productId={product?.id} className="h-10 w-10" />
                <span className="min-w-0 flex-1 lg:contents">
                  <span className="block truncate font-semibold">{h.item?.name ?? (product ? productName(product) : '')}</span>
                  <span className="block truncate text-sm text-ink-2">
                    {cityName(cityOf(h).name)}
                    <span className="block font-mono text-xs tabular-nums">{formatDate(h.createdAt)}</span>
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end font-mono tabular-nums lg:contents">
                  <span dir="ltr" className="font-semibold lg:text-right">
                    {formatMoney(h.price, currency)}
                  </span>
                  <span dir="ltr" className="text-xs text-ink-2 empty:hidden lg:text-right lg:text-sm lg:empty:block">
                    {!isSameCurrency(fx, currency) && formatForeign(h.price, fx, currency)}
                  </span>
                  <Stamp verdict={h.verdict} size="sm" className="mt-1 font-sans lg:mt-0 lg:justify-self-end" />
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <AdSlot placement="history" className="mt-8" />
    </div>
  );
}
