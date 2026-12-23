import { useState, type ReactNode } from 'react';
import { ArrowLeft, Check, Lightbulb, MapPin, MessageCircle, Minus, Plus, Sparkles, Store, Volume2, type IconType } from '../components/icons';
import { AdSlot } from '../components/AdSlot';
import { Button } from '../components/ui/Button';
import { Datum, IconCircle, ListRow } from '../components/ui/Section';
import { Stamp } from '../components/ui/Stamp';
import { CityBadge } from '../components/CityBadge';
import { GoogleLink, ItemThumb, PhotoCredit } from '../components/DetectedItem';
import { PriceRangeBar } from '../components/PriceRangeBar';
import { cityOf } from '../data/cities';
import { findProduct } from '../data/mockData';
import { useI18n } from '../i18n';
import { cn } from '../lib/cn';
import { cityCode } from '../lib/cityCode';
import { formatDate, formatMoney, formatForeign, isSameCurrency } from '../lib/format';
import { negotiationPhrase } from '../lib/negotiate';
import { canSpeak, speak } from '../lib/speak';
import { COMMUNITY_SHARED } from '../config';
import { Flag, type FlagCode } from '../components/ui/Flag';
import { Switch } from '../components/ui/Switch';
import { useCommunityStats } from '../lib/community';
import { MIN_REPORTS } from '../lib/communityConfig';
import type { Consultation, FxContext } from '../types';
import { cityName } from '../data/cityNames';

interface ResultScreenProps {
  consultation: Consultation;
  fx: FxContext;
  /** De onde o turista é (pela moeda de casa), oferecido no relato */
  origin: FlagCode | null;
  /** Muda depois que um relato é gravado, para buscar a média de novo */
  communityRefresh: number;
  onBack: () => void;
  onPay: () => void;
  onReport: (paid: number, origin: string | null) => void;
}

export function ResultScreen({ consultation: c, fx, origin, communityRefresh, onBack, onPay, onReport }: ResultScreenProps) {
  const { t, productName, productTip, cityArea, cityTip } = useI18n();
  // null para itens fora do catálogo, cujo preço veio só da IA
  const product = findProduct(c.productId);
  const name = c.item?.name ?? (product ? productName(product) : '');
  const city = cityOf(c);
  const { range } = c;
  const overFair = c.price - range.fairMax;
  const overPct = Math.round((overFair / range.fairMax) * 100);
  // Dica da IA; senão a do catálogo (consultas antigas guardavam o texto, as novas só o índice)
  const tip =
    c.ai?.tip ||
    (product && c.tipIndex !== undefined ? productTip(product, c.tipIndex) : (c.tip ?? (product ? productTip(product, 0) : '')));
  const askFor = Math.round(range.fairMax);
  // Consultas antigas não guardavam a moeda: eram todas em reais
  const currency = c.currency ?? 'BRL';
  const money = (value: number) => formatMoney(value, currency);
  const home = isSameCurrency(fx, currency) ? '' : formatForeign(c.price, fx, currency);
  const code = cityCode(city);
  const phrase = negotiationPhrase(city.countryCode, askFor, currency);

  const summary =
    c.verdict === 'fair'
      ? t(c.price < range.fairMin ? 'result.summaryBelow' : 'result.summaryFair')
      : t(c.verdict === 'tourist' ? 'result.summaryTourist' : 'result.summaryAbusive', {
          amount: money(overFair),
          pct: overPct,
        });

  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        aria-label={t('common.back')}
        className="-ms-2 grid h-11 w-11 place-items-center rounded-lg transition-colors hover:bg-muted"
      >
        <ArrowLeft className="h-6 w-6 rtl:-scale-x-100" />
      </button>

      <div className="mt-1 grid items-start gap-4 lg:grid-cols-2 lg:gap-8">
        <div className="min-w-0 space-y-4">
          {/* Bilhete: item e selo em cima do picote, valores embaixo */}
          <article className="panel">
            <div className="flex items-baseline justify-between gap-3 border-b border-line px-4 py-3 lg:px-6">
              <p className="flex min-w-0 gap-2 text-sm font-semibold">
                {code && <span className="font-mono">{code}</span>}
                <span className="truncate">{cityName(city.name)}</span>
              </p>
              <p className="shrink-0 font-mono text-xs tabular-nums text-ink-2">{formatDate(c.createdAt)}</p>
            </div>
            <div className="px-4 pt-4 lg:px-6">
              <div className="flex items-center gap-3">
                <ItemThumb image={c.item?.image} productId={product?.id} />
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-bold leading-tight">{name}</h2>
                  {c.ai?.unit && <p className="text-sm text-ink-2">{c.ai.unit}</p>}
                </div>
                <Stamp verdict={c.verdict} />
              </div>
              <div className="flex flex-wrap items-center gap-x-5 pb-1">
                <GoogleLink query={c.item?.name ?? (product && currency !== 'BRL' ? product.nameEn : product?.name) ?? name} />
                {c.item?.image && <PhotoCredit image={c.item.image} />}
              </div>
            </div>

            <div className="perforation" />

            <div className="p-4 lg:p-6">
              <div className={cn('grid gap-4', home && 'grid-cols-2 divide-x divide-line rtl:divide-x-reverse')}>
                <Datum label={`${t('result.presetCharged')} · ${currency}`} className="flex flex-col justify-between">
                  <bdi dir="ltr" className="text-2xl tracking-tight sm:text-3xl">
                    {money(c.price)}
                  </bdi>
                </Datum>
                {home && (
                  <Datum label={`${t('settings.currency')} · ${fx.code}`} className="flex flex-col justify-between ps-4">
                    <bdi dir="ltr" className="text-2xl tracking-tight sm:text-3xl">
                      {home}
                    </bdi>
                  </Datum>
                )}
              </div>
              <p className="mt-4 text-sm sm:text-base">{summary}</p>
              <div className="mt-5">
                <PriceRangeBar range={range} verdict={c.verdict} currency={currency} />
              </div>
            </div>
          </article>

          <Button size="lg" className="w-full" onClick={onPay}>
            {t('result.payWithWallet')}
          </Button>

          <Community consultation={c} refresh={communityRefresh}>
            <ReportPanel consultation={c} fx={fx} origin={origin} onReport={onReport} />
          </Community>
        </div>

        <div className="panel min-w-0 divide-y divide-line overflow-hidden px-4 py-1 lg:px-6 lg:py-2">
          {c.verdict !== 'fair' && (
            <ListRow
              icon={<IconCircle><MessageCircle className="h-5 w-5" /></IconCircle>}
              // A frase fica no idioma da cidade: é o que o turista vai dizer ao vendedor
              title={<span lang={phrase.lang}>{phrase.text}</span>}
              subtitle={city.countryCode === 'BR' ? t('result.negotiateHint', { n: askFor }) : t('result.negotiateHintLocal')}
              trailing={
                canSpeak() && (
                  // Fala no idioma da cidade: o turista pode tocar perto do vendedor ou repetir depois
                  <button
                    type="button"
                    onClick={() => speak(phrase.text.replace(/[“”]/g, ''), phrase.lang)}
                    className="-me-2 inline-flex min-h-[2.75rem] shrink-0 items-center gap-1.5 self-center rounded-lg px-2 text-sm font-semibold text-action hover:bg-ground"
                  >
                    <Volume2 className="h-4 w-4 rtl:-scale-x-100" /> {t('scanner.listen')}
                  </button>
                )
              }
            />
          )}
          <ListRow
            icon={<IconCircle><MapPin className="h-5 w-5" /></IconCircle>}
            title={
              c.ai
                ? t('scanner.fairPriceIn', { city: cityName(city.name) })
                : city.curated
                  ? t('result.fairRangeIn', { area: cityArea(city) })
                  : t('result.fairRangeEstimated', { city: cityName(city.name) })
            }
            subtitle={
              <>
                <bdi dir="ltr" className="block font-mono tabular-nums rtl:text-right">
                  {money(range.fairMin)} – {money(range.fairMax)}
                </bdi>
                {!isSameCurrency(fx, currency) && (
                  <bdi dir="ltr" className="block font-mono tabular-nums rtl:text-right">
                    ≈ {formatForeign(range.fairMin, fx, currency)} – {formatForeign(range.fairMax, fx, currency)}
                  </bdi>
                )}
                <span className="mt-1 block text-xs">{c.ai ? t('scanner.aiEstimate') : <CityBadge city={city} />}</span>
              </>
            }
          />
          {c.ai?.explanation && (
            <ListRow
              icon={<IconCircle><Sparkles className="h-5 w-5" /></IconCircle>}
              title={t('result.whyThisPrice')}
              subtitle={c.ai.explanation}
            />
          )}
          {tip && <ListRow icon={<IconCircle><Lightbulb className="h-5 w-5" /></IconCircle>} title={t('result.localTip')} subtitle={tip} />}
          <ListRow
            icon={<IconCircle><Store className="h-5 w-5" /></IconCircle>}
            title={t('result.inCity', { city: cityName(city.name) })}
            subtitle={cityTip(city)}
          />
        </div>
      </div>

      {/* Longe dos botões: o Google pune anúncio que leva a clique acidental */}
      <AdSlot placement="result" className="mt-10" />
    </div>
  );
}

interface CommunityProps {
  consultation: Consultation;
  refresh: number;
  /** O convite e o formulário do relato */
  children: ReactNode;
}

/** Relatos de quem já pagou. A média só aparece com MIN_REPORTS relatos: até lá, as casas mostram quantos faltam. */
function Community({ consultation: c, refresh, children }: CommunityProps) {
  const { t, tp } = useI18n();
  const stats = useCommunityStats(c, refresh);
  const currency = c.currency ?? 'BRL';

  return (
    <section className="panel p-4 lg:p-6">
      {/* null = comunidade desligada ou fora do ar: fica só o relato */}
      {stats !== null && (
        <div className="mb-4">
          <h3 className="label">{t('result.community')}</h3>
          {stats === undefined ? (
            <p className="mt-1 text-ink-2">…</p>
          ) : stats.median !== null ? (
            <>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                <bdi dir="ltr">{formatMoney(stats.median, currency)}</bdi>
              </p>
              <p className="mt-1 text-sm text-ink-2">
                {tp('result.communityStats', stats.reports, { avg: formatMoney(stats.median, currency) })} · {t('result.communityWindow')}
              </p>
            </>
          ) : (
            <>
              <div className="mt-2 flex items-center gap-1.5">
                {Array.from({ length: MIN_REPORTS }, (_, i) => (
                  <span
                    key={i}
                    aria-hidden
                    className={cn(
                      'grid h-9 flex-1 place-items-center rounded-md border',
                      i < stats.reports ? 'border-navy bg-navy text-white' : 'border-dashed border-ink-3',
                    )}
                  >
                    {i < stats.reports && <Check className="h-4 w-4" />}
                  </span>
                ))}
                <span dir="ltr" className="ps-2 font-mono text-sm font-semibold tabular-nums">
                  {stats.reports}/{MIN_REPORTS}
                </span>
              </div>
              <p className="mt-3 font-semibold">
                {stats.reports > 0 ? tp('result.fewReports', stats.reports, { min: MIN_REPORTS }) : t('result.noReports')}
              </p>
            </>
          )}
        </div>
      )}
      {children}
    </section>
  );
}

interface ReportPanelProps {
  consultation: Consultation;
  fx: FxContext;
  origin: FlagCode | null;
  onReport: (paid: number, origin: string | null) => void;
}

function ReportPanel({ consultation: c, fx, origin, onReport }: ReportPanelProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [shareOrigin, setShareOrigin] = useState(true);
  const [paid, setPaid] = useState(c.price);
  const currency = c.currency ?? 'BRL';
  const money = (value: number) => formatMoney(value, currency);

  if (c.paidReported !== undefined) {
    return (
      <ListRow
        icon={
          <IconCircle className="text-fair">
            <Check className="h-5 w-5" />
          </IconCircle>
        }
        title={t('result.thanks')}
        subtitle={
          COMMUNITY_SHARED
            ? t('result.thanksShared', { paid: money(c.paidReported), city: cityName(cityOf(c).name) })
            : t('result.thanksSaved', { paid: money(c.paidReported) })
        }
      />
    );
  }

  if (!open) {
    return (
      <Button variant="secondary" size="lg" className="w-full" onClick={() => setOpen(true)}>
        {t('result.reportCta')}
      </Button>
    );
  }

  const presets = [
    { label: t('result.presetCharged'), value: c.price },
    { label: t('result.presetFair'), value: c.range.fairMax },
  ];

  return (
    <div className="animate-fade-in border-t border-line pt-4 first:border-0 first:pt-0">
      <p className="font-semibold">{t('result.howMuch')}</p>
      <p className="text-sm text-ink-2">{t(COMMUNITY_SHARED ? 'result.anonymous' : 'result.savedOnDevice')}</p>
      <div dir="ltr" className="mt-5 flex items-center justify-between">
        <StepperButton label={t('result.decrease')} icon={Minus} onClick={() => setPaid((p) => Math.max(0.5, p - 1))} />
        <div className="text-center">
          <p className="text-3xl font-semibold font-mono tabular-nums">{money(paid)}</p>
          {!isSameCurrency(fx, currency) && <p className="text-sm text-ink-2">≈ {formatForeign(paid, fx, currency)}</p>}
        </div>
        <StepperButton label={t('result.increase')} icon={Plus} onClick={() => setPaid((p) => p + 1)} />
      </div>
      <div className="mt-4 flex justify-center gap-2">
        {presets.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => setPaid(p.value)}
            className={cn(
              'h-11 rounded-lg border px-4 text-sm font-semibold transition-colors',
              paid === p.value ? 'border-navy bg-navy text-white' : 'border-line bg-white hover:border-ink-3',
            )}
          >
            {p.label}
          </button>
        ))}
      </div>
      {COMMUNITY_SHARED && origin && (
        <div className="mt-4 flex items-center gap-3">
          <Flag code={origin} className="h-4" />
          <span className="flex-1 text-sm">{t('result.includeOrigin')}</span>
          <Switch checked={shareOrigin} onChange={setShareOrigin} label={t('result.includeOrigin')} />
        </div>
      )}
      <Button className="mt-4 w-full" onClick={() => onReport(paid, shareOrigin ? origin : null)}>
        {t('result.send')}
      </Button>
    </div>
  );
}

function StepperButton({ label, icon: Icon, onClick }: { label: string; icon: IconType; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid h-14 w-14 place-items-center rounded-lg border border-ink-3 bg-white transition-colors hover:bg-muted"
    >
      <Icon className="h-5 w-5" />
    </button>
  );
}
