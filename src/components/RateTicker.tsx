import { CURRENCIES, detectCurrency } from '../data/mockData';
import { useLiveRates } from '../hooks/useLiveRates';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useI18n } from '../i18n';
import { formatFx } from '../lib/format';
import type { CurrencyCode } from '../types';

/** Faixa de câmbio correndo, como o painel das casas de câmbio de aeroporto. Para com o mouse em cima. */
export function RateTicker() {
  const { t } = useI18n();
  const [currency] = useLocalStorage<CurrencyCode>('isfair:currency', detectCurrency());
  const { rates } = useLiveRates();
  const items = CURRENCIES.flatMap(({ code }) => {
    const rate = code === currency ? null : formatFx(code, currency, rates);
    return rate ? [{ code, rate }] : [];
  });
  if (items.length === 0) return null;

  const list = (copy: boolean) => (
    <ul aria-hidden={copy} className="flex shrink-0">
      {items.map(({ code, rate }) => (
        <li key={code} className="flex items-baseline gap-2 whitespace-nowrap border-e border-line px-5 py-3 font-mono text-sm tabular-nums">
          <span className="font-semibold">{code}</span>
          <span className="text-ink-2">{rate}</span>
        </li>
      ))}
    </ul>
  );

  return (
    <section dir="ltr" aria-label={t('landing.featureFxTitle')} className="group mt-10 overflow-hidden border-y border-line bg-white">
      {/* Duas cópias seguidas: ao andar metade, a volta ao começo não aparece */}
      <div className="flex w-max motion-safe:animate-marquee group-hover:[animation-play-state:paused]">
        {list(false)}
        {list(true)}
      </div>
    </section>
  );
}
