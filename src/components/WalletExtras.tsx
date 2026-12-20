import { useMemo, useState, type ReactNode } from 'react';
import { Banknotes, Check, Minus, Plus, Smartphone } from './icons';
import { Button } from './ui/Button';
import { MoneyField } from './ui/MoneyField';
import { Datum, SectionHeading } from './ui/Section';
import { MOBILE_PAY, type MobilePay } from '../data/mobilePay';
import { suggestedTip, tipCustom } from '../data/tipping';
import { useI18n } from '../i18n';
import { cn } from '../lib/cn';
import { convert, formatDate, formatMoney, parseMoney } from '../lib/format';
import { parseRate, type MyRates } from '../lib/myRates';

/** Acima disso o número digitado deve estar errado (ex.: 1,45 em vez de 1450) */
const FAR_PCT = 40;
/** Diferença que ainda conta como "igual à cotação do dia" */
const SAME_PCT = 0.5;
const MAX_PEOPLE = 30;

function useNumberFormat() {
  const { info } = useI18n();
  return useMemo(() => {
    const rate = (value: number, grouping = true) =>
      new Intl.NumberFormat(info.intl, {
        maximumFractionDigits: value < 10 ? 4 : value < 1000 ? 2 : 0,
        useGrouping: grouping,
      }).format(value);
    const percent = (pct: number) =>
      new Intl.NumberFormat(info.intl, { style: 'percent', maximumFractionDigits: 1 }).format(pct / 100);
    const country = (code: string) => new Intl.DisplayNames([info.intl], { type: 'region' }).of(code) ?? code;
    return { rate, percent, country };
  }, [info.intl]);
}

/* ------------------------------------------------------------------ */

interface RatePanelProps {
  /** Moeda da carteira aberta */
  local: string;
  /** Moeda de casa do turista */
  home: string;
  liveRates: Record<string, number>;
  mine: MyRates;
  onChange: (local: string, homePerLocal: number | null) => void;
}

/** "Câmbio que você pagou": compara com a cotação do dia e, salva, passa a valer no app inteiro. */
export function RatePanel({ local, home, liveRates, mine, onChange }: RatePanelProps) {
  const { t } = useI18n();
  const format = useNumberFormat();
  const liveLocalPerHome = convert(1, home, local, liveRates);
  const saved = mine[local]?.home === home ? mine[local] : null;
  // Mostra sempre o lado que dá número maior que 1, como na placa da casa de câmbio: "1 USD = 5,42 BRL"
  const localFirst = liveLocalPerHome !== null && liveLocalPerHome < 1;
  const shown = (homePerLocal: number) => (localFirst ? homePerLocal : 1 / homePerLocal);
  const [input, setInput] = useState(() => (saved ? format.rate(shown(saved.homePerLocal), false) : ''));

  if (liveLocalPerHome === null || local === home) return null;
  const liveHomePerLocal = 1 / liveLocalPerHome;
  const [from, to] = localFirst ? [local, home] : [home, local];

  const entered = parseRate(input);
  const valid = Number.isFinite(entered) && entered > 0;
  const enteredHomePerLocal = valid ? (localFirst ? entered : 1 / entered) : NaN;
  const pct = valid ? (enteredHomePerLocal / liveHomePerLocal - 1) * 100 : 0;
  const far = valid && Math.abs(pct) > FAR_PCT;
  const unchanged = saved !== null && valid && Math.abs(enteredHomePerLocal / saved.homePerLocal - 1) < 1e-9;

  const verdict = !valid
    ? null
    : far
      ? { tone: 'warn', text: t('rate.far') }
      : Math.abs(pct) < SAME_PCT
        ? { tone: 'fair', text: t('rate.same') }
        : pct > 0
          ? { tone: 'warn', text: t('rate.above', { pct: format.percent(pct) }) }
          : { tone: 'fair', text: t('rate.below', { pct: format.percent(-pct) }) };

  return (
    <section className="mt-8">
      <SectionHeading title={t('rate.title')} subtitle={t('rate.subtitle')} />
      <div className="panel p-4 lg:p-6">
        <Datum label={t('rate.today')}>
          <bdi dir="ltr">
            1 {from} = {format.rate(shown(liveHomePerLocal))} {to}
          </bdi>
        </Datum>

        <label htmlFor="my-rate" className="mt-4 block text-sm font-semibold">
          {t('rate.yours')}
        </label>
        <div
          dir="ltr"
          className="mt-2 flex h-14 items-center gap-2 rounded-lg border border-line bg-muted px-4 font-mono transition-colors focus-within:border-action focus-within:bg-white focus-within:ring-1 focus-within:ring-action"
        >
          <span className="shrink-0 font-semibold text-ink-2">1 {from} =</span>
          <input
            id="my-rate"
            inputMode="decimal"
            autoComplete="off"
            value={input}
            placeholder={format.rate(shown(liveHomePerLocal), false)}
            onChange={(e) => setInput(e.target.value.replace(/[^\d.,]/g, ''))}
            className="w-full min-w-0 bg-transparent text-xl font-semibold tabular-nums outline-none placeholder:text-ink-3"
          />
          <span className="shrink-0 font-semibold text-ink-2">{to}</span>
        </div>
        {verdict && (
          <p
            aria-live="polite"
            className={cn('mt-2 text-sm font-medium', verdict.tone === 'fair' ? 'text-fair-text' : 'text-tourist')}
          >
            {verdict.text}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button
            size="sm"
            disabled={!valid || far || unchanged}
            onClick={() => onChange(local, enteredHomePerLocal)}
          >
            {t('rate.save')}
          </Button>
          {saved && (
            <button
              type="button"
              onClick={() => {
                setInput('');
                onChange(local, null);
              }}
              className="min-h-[2.75rem] text-sm font-semibold text-action underline-offset-4 hover:underline"
            >
              {t('rate.reset')}
            </button>
          )}
        </div>
        {saved && (
          <p className="mt-2 flex items-start gap-1.5 text-sm text-ink-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-fair-text" /> {t('rate.using', { date: formatDate(saved.savedAt) })}
          </p>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

interface TipPanelProps {
  currency: string;
  /** País da cidade atual; o costume só aparece se a carteira estiver na moeda dela */
  countryCode: string;
  cityCurrency: string;
  walletEmpty: boolean;
  onPay: (amount: number) => void;
}

/** Gorjeta pelo costume do país + divisão da conta, ligada ao pagamento em dinheiro. */
export function TipPanel({ currency, countryCode, cityCurrency, walletEmpty, onPay }: TipPanelProps) {
  const { t } = useI18n();
  const format = useNumberFormat();
  const custom = cityCurrency === currency ? tipCustom(countryCode) : null;
  const suggested = suggestedTip(custom);
  const [billInput, setBillInput] = useState('');
  const [pct, setPct] = useState(suggested);
  const [people, setPeople] = useState(1);
  const options = [...new Set([0, 5, 10, 15, 20, suggested])].sort((a, b) => a - b);

  const bill = parseMoney(billInput);
  const valid = Number.isFinite(bill) && bill > 0;
  const tip = valid ? Math.round(bill * pct) / 100 : 0;
  const total = valid ? bill + tip : 0;
  // Arredonda a parte de cada um para cima, para a conta nunca ficar faltando
  const each = valid ? Math.ceil((total / people) * 100) / 100 : 0;
  const money = (value: number) => formatMoney(value, currency);

  const country = format.country(countryCode);
  const customText = !custom
    ? null
    : custom.style === 'expected'
      ? custom.min === custom.max
        ? t('tip.expectedOne', { country, pct: format.percent(custom.min) })
        : t('tip.expected', { country, min: format.percent(custom.min), max: format.percent(custom.max) })
      : custom.style === 'onBill'
        ? t('tip.onBill', { country, pct: format.percent(custom.min) })
        : custom.style === 'inPrice'
          ? t('tip.inPrice', { country })
          : t('tip.none', { country });

  return (
    <section className="mt-8">
      <SectionHeading title={t('tip.title')} subtitle={t('tip.subtitle')} />
      <div className="panel p-4 lg:p-6">
        {customText && <p className="mb-4 border-s-2 border-navy ps-3 text-sm">{customText}</p>}
        <MoneyField id="tip-bill" label={t('tip.bill')} value={billInput} onChange={setBillInput} currency={currency} />

        <fieldset className="mt-4">
          <legend className="text-sm font-semibold">{t('tip.percent')}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {options.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={pct === option}
                onClick={() => setPct(option)}
                className={cn(
                  'h-11 min-w-[3.5rem] rounded-lg border px-3 font-mono text-sm font-semibold tabular-nums transition-colors',
                  pct === option ? 'border-navy bg-navy text-white' : 'border-line bg-white hover:border-ink-3',
                )}
              >
                <bdi dir="ltr">{format.percent(option)}</bdi>
              </button>
            ))}
          </div>
        </fieldset>

        <div className="mt-4 flex items-center justify-between gap-3">
          <span id="tip-people" className="text-sm font-semibold">
            {t('tip.people')}
          </span>
          <div role="group" aria-labelledby="tip-people" className="flex items-center gap-1">
            <StepButton label={t('tip.fewer')} disabled={people <= 1} onClick={() => setPeople((n) => Math.max(1, n - 1))}>
              <Minus className="h-5 w-5" />
            </StepButton>
            <output aria-live="polite" className="w-10 text-center font-mono text-lg font-semibold tabular-nums">
              {people}
            </output>
            <StepButton
              label={t('tip.more')}
              disabled={people >= MAX_PEOPLE}
              onClick={() => setPeople((n) => Math.min(MAX_PEOPLE, n + 1))}
            >
              <Plus className="h-5 w-5" />
            </StepButton>
          </div>
        </div>

        {valid && (
          <div className="mt-4 grid grid-cols-2 gap-4 border-t border-line pt-4 sm:grid-cols-3">
            <Datum label={t('tip.tipAmount')}>
              <bdi dir="ltr">{money(tip)}</bdi>
            </Datum>
            <Datum label={t('tip.total')}>
              <bdi dir="ltr">{money(total)}</bdi>
            </Datum>
            {people > 1 && (
              <Datum label={t('tip.each')} className="col-span-2 sm:col-span-1">
                <bdi dir="ltr" className="text-xl">
                  {money(each)}
                </bdi>
              </Datum>
            )}
          </div>
        )}

        <Button className="mt-4 w-full sm:w-auto" disabled={!valid || walletEmpty} onClick={() => onPay(people > 1 ? each : total)}>
          <Banknotes className="h-5 w-5" /> {people > 1 ? t('tip.payShare') : t('tip.payTotal')}
        </Button>
      </div>
    </section>
  );
}

function StepButton({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid h-11 w-11 place-items-center rounded-lg border border-line bg-white text-navy transition-colors hover:border-ink-3 disabled:text-ink-3 disabled:hover:border-line"
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */

/** Pix e os pagamentos por QR de outros países: o da cidade atual aberto, os outros num "ver mais". */
export function MobilePayPanel({ countryCode }: { countryCode: string }) {
  const { t } = useI18n();
  const format = useNumberFormat();
  const inBrazil = countryCode === 'BR';
  const here = inBrazil ? null : (MOBILE_PAY.find((p) => p.countryCode === countryCode) ?? null);
  const others = MOBILE_PAY.filter((p) => p !== here);

  return (
    <section className="mt-8">
      <SectionHeading title={t('pay.title')} subtitle={t('pay.subtitle')} />
      {inBrazil && <PixCard country={format.country('BR')} />}
      {here && (
        <div className="panel px-4 lg:px-6">
          <PayRow pay={here} country={format.country(here.countryCode)} />
        </div>
      )}
      <details className="group panel mt-3 px-4 lg:px-6">
        <summary className="flex min-h-[3rem] cursor-pointer list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden">
          {inBrazil || here ? t('pay.others') : t('pay.list')}
          <Plus className="h-5 w-5 shrink-0 text-ink-2 transition-transform group-open:rotate-45" />
        </summary>
        <div className="divide-y divide-line border-t border-line">
          {!inBrazil && <PixCard country={format.country('BR')} flat />}
          {others.map((pay) => (
            <PayRow key={pay.countryCode} pay={pay} country={format.country(pay.countryCode)} />
          ))}
        </div>
      </details>
    </section>
  );
}

function PayTitle({ name, country }: { name: string; country: string }) {
  return (
    <p className="flex items-center gap-2 font-semibold">
      <Smartphone className="h-5 w-5 shrink-0 text-navy" />
      <span>
        {name} <span className="font-normal text-ink-2">· {country}</span>
      </span>
    </p>
  );
}

function PayRow({ pay, country }: { pay: MobilePay; country: string }) {
  const { t } = useI18n();
  return (
    <div className="py-4">
      <PayTitle name={pay.name} country={country} />
      <p className="mt-1 ps-7 text-sm text-ink-2">{t(`pay.access.${pay.access}` as const)}</p>
      {pay.note && <p className="mt-1 ps-7 text-sm text-ink-2">{t(`pay.note.${pay.note}` as const)}</p>}
    </div>
  );
}

/** Explicação completa do Pix para estrangeiros. `flat`: dentro da lista, sem moldura própria. */
function PixCard({ country, flat = false }: { country: string; flat?: boolean }) {
  const { t } = useI18n();
  const items = [
    [t('pay.what'), t('pay.pix.what')],
    [t('pay.how'), t('pay.pix.how')],
    [t('pay.forTourists'), t('pay.pix.tourist')],
    [t('pay.careful'), t('pay.pix.careful')],
  ] as const;
  return (
    <div className={flat ? 'py-4' : 'panel p-4 lg:p-6'}>
      <PayTitle name="Pix" country={country} />
      <dl className="mt-3 space-y-3 ps-7 text-sm">
        {items.map(([term, text]) => (
          <div key={term}>
            <dt className="label">{term}</dt>
            <dd className="mt-0.5 text-ink">{text}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 ps-7 text-sm text-ink-2">{t('pay.pix.ask')}</p>
    </div>
  );
}
