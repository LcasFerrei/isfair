import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type RefObject } from 'react';
import { Camera, Check, ImageUp, Loader2, RotateCcw, ScanText, Volume2 } from '../components/icons';
import { AdSlot } from '../components/AdSlot';
import { CityBadge } from '../components/CityBadge';
import { GoogleLink, ItemThumb, PhotoCredit } from '../components/DetectedItem';
import { PriceRangeBar } from '../components/PriceRangeBar';
import { Button } from '../components/ui/Button';
import { MoneyField } from '../components/ui/MoneyField';
import { Datum, PageTitle, SectionHeading } from '../components/ui/Section';
import { VERDICT_ICONS, VERDICT_TONE } from '../components/ui/Stamp';
import { PRODUCTS, getProduct } from '../data/mockData';
import { ProductIcon } from '../components/ProductIcon';
import { useI18n, type UiKey } from '../i18n';
import { cn } from '../lib/cn';
import { cacheEstimate, cityContext, getCachedEstimate, requestEstimate } from '../lib/estimate';
import { formatMoney, formatForeign, isSameCurrency, parseMoney, toInputValue } from '../lib/format';
import { identifyPhoto, KNOWN_FAILURES, type IdentifyFailure } from '../lib/identify';
import { examplePrice, getPriceRange, getVerdict } from '../lib/pricing';
import type { City, DetectedItem, FxContext, PriceEstimate, PriceRange, Product, ProductCategory, VerdictLevel } from '../types';
import { speak } from '../lib/speak';
import { cityName } from '../data/cityNames';

/** O que a tela de resultado precisa para registrar a consulta */
export interface Verification {
  /** null quando o item não está no catálogo (preço só da IA) */
  product: Product | null;
  price: number;
  range: PriceRange;
  detected: DetectedItem | null;
  /** Estimativa da IA usada; null quando caiu no valor de referência do catálogo */
  ai: PriceEstimate | null;
}

/** reference: item do catálogo no Brasil, com a faixa conferida do app (a IA às vezes dá outra) */
type EstimateState = { key: string; status: 'loading' | 'error' | 'reference' } | { key: string; status: 'ready'; data: PriceEstimate };

type ScanPhase = 'idle' | 'scanning' | 'done';

/** Guardamos o motivo, não o texto, para a mensagem acompanhar a troca de idioma */
type ScanMessage = { kind: 'notRecognized'; description: string } | { kind: 'error'; code: IdentifyFailure };

/** Abas do "Teste rápido": populares + uma por categoria de produto */
type CatalogTab = 'popular' | ProductCategory;
const CATALOG_TABS: CatalogTab[] = ['popular', 'food', 'drinks', 'beach', 'souvenirs'];

interface ScannerScreenProps {
  city: City;
  fx: FxContext;
  productId: string | null;
  onProductChange: (id: string | null) => void;
  priceInput: string;
  onPriceChange: (value: string) => void;
  onVerify: (verification: Verification) => void;
}

/**
 * Fluxo: foto → a IA identifica o produto (e lê o preço, se houver etiqueta) → logo abaixo da foto
 * aparece o preço justo da cidade; digitar o valor pedido mostra o veredito na hora.
 */
export function ScannerScreen({
  city,
  fx,
  productId,
  onProductChange,
  priceInput,
  onPriceChange,
  onVerify,
}: ScannerScreenProps) {
  const { t, info, productName, productShort, productUnit } = useI18n();
  const [phase, setPhase] = useState<ScanPhase>(productId ? 'done' : 'idle');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<number | null>(null);
  const [scanMessage, setScanMessage] = useState<ScanMessage | null>(null);
  const [priceFromPhoto, setPriceFromPhoto] = useState(false);
  const [catalogTab, setCatalogTab] = useState<CatalogTab>('popular');
  const [detected, setDetected] = useState<DetectedItem | null>(null);
  /** Incrementado a cada nova foto/seleção para descartar respostas atrasadas da IA */
  const scanId = useRef(0);
  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const cardRef = useRef<HTMLElement>(null);

  const product = productId ? getProduct(productId) : null;
  // Os preços de exemplo e as faixas de referência do catálogo são em reais: só valem no Brasil
  const inBrazil = city.currency === 'BRL';
  const catalog = inBrazil ? PRODUCTS : PRODUCTS.filter((p) => p.global);

  // Preço justo vem da IA para o item exato da foto. Itens do catálogo no Brasil usam a faixa conferida do app,
  // a mesma de quando não há internet, para o app não dar dois preços diferentes para a mesma coisa.
  const useReference = Boolean(product) && inBrazil;
  // Fora do Brasil o nome em inglês evita a IA pensar no item brasileiro ("água de coco" de praia carioca).
  const estimateItem = detected?.name ?? (product ? (inBrazil ? product.name : product.nameEn) : null);
  const estimateKey = estimateItem ? `${estimateItem}|${city.id}|${info.api}` : null;
  const [estimateState, setEstimateState] = useState<EstimateState | null>(null);

  useEffect(() => {
    if (!estimateItem || !estimateKey || phase !== 'done' || useReference) return;
    const cached = getCachedEstimate(estimateItem, city, info.api);
    if (cached) {
      setEstimateState({ key: estimateKey, status: 'ready', data: cached });
      return;
    }
    const controller = new AbortController();
    setEstimateState({ key: estimateKey, status: 'loading' });
    requestEstimate(estimateItem, city, info.api, controller.signal)
      .then((data) => setEstimateState({ key: estimateKey, status: 'ready', data }))
      .catch((error: Error) => {
        if (error.name !== 'AbortError') setEstimateState({ key: estimateKey, status: 'error' });
      });
    return () => controller.abort();
    // city e estimateItem já estão em estimateKey
  }, [estimateKey, phase, useReference]);

  const estimate: EstimateState | null = !estimateKey
    ? null
    : useReference
      ? { key: estimateKey, status: 'reference' }
      : estimateState?.key === estimateKey
        ? estimateState
        : { key: estimateKey, status: 'loading' };

  useEffect(
    () => () => {
      if (photoUrl) URL.revokeObjectURL(photoUrl);
    },
    [photoUrl],
  );

  /** Leva o card do preço justo para a vista (no celular a foto ocupa a tela). */
  const revealCard = () =>
    window.setTimeout(() => cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);

  const startScan = async (file: File) => {
    const id = ++scanId.current;
    setPhotoUrl(URL.createObjectURL(file));
    setConfidence(null);
    setScanMessage(null);
    setPriceFromPhoto(false);
    setDetected(null);
    setPhase('scanning');
    onProductChange(null);
    onPriceChange('');
    try {
      const result = await identifyPhoto(file, info.api, cityContext(city));
      if (id !== scanId.current) return;
      // A estimativa veio junto com a identificação: guarda para o card usar sem nova chamada
      if (result.itemName && result.estimate) cacheEstimate(result.itemName, city, info.api, result.estimate);
      setDetected(result.itemName ? { name: result.itemName, image: result.itemImage } : null);
      if (result.productId || result.itemName) {
        onProductChange(result.productId);
        setConfidence(Math.round(result.confidence * 100));
        if (result.priceSeen) {
          onPriceChange(toInputValue(result.priceSeen));
          setPriceFromPhoto(true);
        }
        revealCard();
      } else {
        setScanMessage({ kind: 'notRecognized', description: result.description });
      }
    } catch (error) {
      if (id !== scanId.current) return;
      const message = (error as Error).message;
      const code = (KNOWN_FAILURES as readonly string[]).includes(message) ? (message as IdentifyFailure) : 'failed';
      // Foto que não abre: tira a prévia quebrada
      if (code === 'badImage') setPhotoUrl(null);
      setScanMessage({ kind: 'error', code });
    }
    setPhase('done');
  };

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void startScan(file);
    e.target.value = '';
  };

  // Soltar uma foto em cima do painel (computador)
  const [dragging, setDragging] = useState(false);
  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = [...e.dataTransfer.files].find((f) => f.type.startsWith('image/'));
    if (file) void startScan(file);
  };

  const clearScan = () => {
    scanId.current++;
    setPhotoUrl(null);
    setConfidence(null);
    setScanMessage(null);
    setPriceFromPhoto(false);
    setDetected(null);
  };

  const selectProduct = (p: Product, withExamplePrice: boolean) => {
    clearScan();
    setPhase('done');
    onProductChange(p.id);
    onPriceChange(withExamplePrice && inBrazil ? toInputValue(examplePrice(p, city)) : '');
    revealCard();
  };

  const reset = () => {
    clearScan();
    setPhase('idle');
    onProductChange(null);
    onPriceChange('');
  };

  const scanMessageText = !scanMessage
    ? null
    : scanMessage.kind === 'error'
      ? t(`identify.${scanMessage.code}` as UiKey)
      : scanMessage.description
        ? t('scanner.notRecognizedDesc', { description: scanMessage.description })
        : t('scanner.notRecognized');

  return (
    <div>
      <PageTitle title={t('scanner.title')} subtitle={t('scanner.subtitle')} />
      <Steps current={!product && !detected ? 0 : parseMoney(priceInput) > 0 ? 2 : 1} />

      <div className="lg:grid lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-x-8">
        <div className="min-w-0">
          <div
            className={cn('mt-4 rounded-xl', dragging && 'ring-2 ring-action')}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
            }}
            onDrop={handleDrop}
          >
            {photoUrl ? (
              <PhotoPanel
                photoUrl={photoUrl}
                scanning={phase === 'scanning'}
                label={
                  phase === 'scanning'
                    ? null
                    : detected || product
                      ? `${detected?.name ?? productName(product!)}${confidence !== null ? ` · ${confidence}%` : ''}`
                      : t('scanner.notIdentified')
                }
                onRetake={() => cameraInput.current?.click()}
                onClear={reset}
              />
            ) : (
              <CapturePanel
                compact={Boolean(product || detected)}
                onCamera={() => cameraInput.current?.click()}
                onGallery={() => galleryInput.current?.click()}
              />
            )}
          </div>
          <input ref={cameraInput} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFile} />
          <input ref={galleryInput} type="file" accept="image/*" className="hidden" onChange={handleFile} />

          {scanMessage && (
            <p
              className={cn(
                'mt-3 animate-fade-in rounded-lg border px-4 py-3 text-sm font-medium',
                scanMessage.kind === 'error' ? 'border-abusive-line bg-abusive-soft text-abusive' : 'border-line bg-white text-ink-2',
              )}
            >
              {scanMessageText}
            </p>
          )}

          {(product || detected) && estimate && phase === 'done' && (
            <FairPriceCard
              sectionRef={cardRef}
              product={product}
              estimate={estimate}
              city={city}
              fx={fx}
              priceInput={priceInput}
              onPriceChange={(value) => {
                setPriceFromPhoto(false);
                onPriceChange(value);
              }}
              priceFromPhoto={priceFromPhoto}
              detected={detected}
              onVerify={onVerify}
            />
          )}

        </div>
        {/* Exemplos / outro produto */}
        <div className="min-w-0">
          <section className="mt-8 lg:mt-4">
            <SectionHeading
              title={product || detected ? t('scanner.otherProduct') : t('scanner.quickTitle')}
              subtitle={product || detected ? undefined : t('scanner.quickSubtitle')}
            />
            <div className="panel overflow-hidden">
              <div role="tablist" className="no-scrollbar flex overflow-x-auto border-b border-line px-1">
                {CATALOG_TABS.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={catalogTab === tab}
                    onClick={() => setCatalogTab(tab)}
                    className={cn(
                      'h-12 shrink-0 whitespace-nowrap border-b-[3px] px-3 text-sm font-semibold transition-colors',
                      catalogTab === tab ? 'border-action text-action' : 'border-transparent text-ink-2 hover:text-ink',
                    )}
                  >
                    {t(`category.${tab}`)}
                  </button>
                ))}
              </div>
              {/* As linhas entre os itens são o fundo aparecendo no vão de 1px */}
              <div key={catalogTab} className="grid animate-fade-in grid-cols-2 gap-px bg-line">
                {catalog.filter((p) => (catalogTab === 'popular' ? p.quick : p.category === catalogTab)).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => selectProduct(p, true)}
                    aria-pressed={productId === p.id}
                    className={cn(
                      'flex min-h-[64px] items-center gap-3 px-3 py-2.5 text-start transition-colors last:odd:col-span-2',
                      productId === p.id ? 'bg-action-soft' : 'bg-white hover:bg-ground',
                    )}
                  >
                    <ProductIcon productId={p.id} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{productShort(p)}</span>
                      <span className="block truncate text-xs text-ink-2">
                        {inBrazil ? t('scanner.asked', { price: formatMoney(examplePrice(p, city)) }) : productUnit(p)}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          <AdSlot placement="scanner" className="mt-8" />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

/** Foto ou item → valor cobrado → veredito: mostra em que ponto a pessoa está */
function Steps({ current }: { current: number }) {
  const { t } = useI18n();
  const labels = [t('landing.step1Title'), t('result.presetCharged'), t('landing.step2Title')];
  return (
    <ol className="mt-4 grid grid-cols-3 gap-2">
      {labels.map((label, i) => (
        <li
          key={i}
          aria-current={i === current ? 'step' : undefined}
          className={cn('flex gap-1.5 border-t-[3px] pt-2 text-xs leading-4 sm:text-sm', i <= current ? 'border-action' : 'border-muted-2')}
        >
          {i < current ? (
            <Check className="h-4 w-4 shrink-0 stroke-[2.5] text-action" />
          ) : (
            <span className={cn('font-mono font-semibold tabular-nums', i === current ? 'text-action' : 'text-ink-2')}>{i + 1}</span>
          )}
          <span className={i === current ? 'font-bold' : 'font-medium text-ink-2'}>{label}</span>
        </li>
      ))}
    </ol>
  );
}

/** Antes da foto: o que fazer e os botões, sem enfeite. Depois de escolher um item, encolhe. */
function CapturePanel({ compact, onCamera, onGallery }: { compact: boolean; onCamera: () => void; onGallery: () => void }) {
  const { t } = useI18n();
  return (
    <section className={cn('panel p-4', !compact && 'lg:p-8 desk:border-dashed desk:border-ink-3')}>
      {compact ? (
        <p className="text-sm font-semibold">{t('scanner.newPhoto')}</p>
      ) : (
        <>
          <p className="text-lg font-bold">
            <span className="desk:hidden">{t('scanner.idleTitle')}</span>
            <span className="hidden desk:inline">{t('scanner.dropTitle')}</span>
          </p>
          <p className="mt-1 text-sm text-ink-2 lg:text-base">{t('scanner.idleHint')}</p>
        </>
      )}
      <div className={cn('flex gap-2', compact ? 'mt-3' : 'mt-4 lg:mt-6')}>
        <Button size={compact ? 'md' : 'lg'} variant={compact ? 'secondary' : 'primary'} className="flex-1 desk:hidden" onClick={onCamera}>
          <Camera className="h-5 w-5" /> {t('scanner.takePhoto')}
        </Button>
        <Button size={compact ? 'md' : 'lg'} variant="secondary" className="desk:hidden" onClick={onGallery} aria-label={t('scanner.gallery')}>
          <ImageUp className="h-5 w-5" />
          <span className="max-[360px]:hidden">{t('scanner.fromGallery')}</span>
        </Button>
        {/* No computador não há câmera traseira: um botão só, que abre os arquivos */}
        <Button size={compact ? 'md' : 'lg'} variant={compact ? 'secondary' : 'primary'} className="hidden desk:inline-flex" onClick={onGallery}>
          <ImageUp className="h-5 w-5" /> {t('scanner.choosePhoto')}
        </Button>
      </div>
    </section>
  );
}

interface PhotoPanelProps {
  photoUrl: string;
  scanning: boolean;
  /** Produto identificado (ou "não identificado"); null enquanto analisa */
  label: string | null;
  onRetake: () => void;
  onClear: () => void;
}

/** A foto em tamanho moderado: durante a análise, véu claro e uma linha de leitura passando. */
function PhotoPanel({ photoUrl, scanning, label, onRetake, onClear }: PhotoPanelProps) {
  const { t } = useI18n();
  return (
    <section className="relative h-52 animate-fade-in overflow-hidden rounded-xl border border-line bg-muted lg:h-72">
      <img src={photoUrl} alt={t('scanner.photoAlt')} className="h-full w-full object-cover" />

      {scanning && (
        <>
          <div className="absolute inset-0 bg-white/40" />
          <div className="absolute inset-x-0 h-0.5 bg-action motion-safe:animate-scan" />
        </>
      )}

      <div className="absolute start-3 top-3">
        <span className="flex items-center gap-2 rounded-md border border-line bg-white px-3 py-1.5 text-sm font-semibold">
          {scanning ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> {t('scanner.analyzing')}
            </>
          ) : (
            label
          )}
        </span>
      </div>

      {!scanning && (
        <div className="absolute bottom-3 end-3 flex gap-2">
          <button
            type="button"
            onClick={onRetake}
            aria-label={t('scanner.retake')}
            title={t('scanner.retake')}
            className="grid h-11 w-11 place-items-center rounded-lg border border-line bg-white transition-colors hover:bg-muted"
          >
            <Camera className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={onClear}
            aria-label={t('common.clear')}
            title={t('common.clear')}
            className="grid h-11 w-11 place-items-center rounded-lg border border-line bg-white transition-colors hover:bg-muted"
          >
            <RotateCcw className="h-5 w-5" />
          </button>
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */

interface FairPriceCardProps {
  /** Não pode se chamar `ref`: no React 18 essa prop não chega ao componente */
  sectionRef: RefObject<HTMLElement>;
  /** null para itens fora do catálogo (preço só da IA) */
  product: Product | null;
  estimate: EstimateState;
  city: City;
  fx: FxContext;
  priceInput: string;
  onPriceChange: (value: string) => void;
  priceFromPhoto: boolean;
  /** O item exato que a IA viu (ex.: "Club Social Integral"), com foto da internet se houver */
  detected: DetectedItem | null;
  onVerify: (verification: Verification) => void;
}

/**
 * Preço justo estimado pela IA para o item na cidade + veredito ao vivo do valor pedido.
 * Se a IA falhar e o item for do catálogo, usa a faixa de referência do app (com aviso).
 */
function FairPriceCard({
  sectionRef,
  product,
  estimate,
  city,
  fx,
  priceInput,
  onPriceChange,
  priceFromPhoto,
  detected,
  onVerify,
}: FairPriceCardProps) {
  const { t, lang, info, productName, productUnit } = useI18n();
  const ai = estimate.status === 'ready' ? estimate.data : null;
  const fallback =
    (estimate.status === 'error' || estimate.status === 'reference') && product && city.currency === 'BRL' ? getPriceRange(product, city) : null;
  const range = ai?.range ?? fallback;
  const price = parseMoney(priceInput);
  const validPrice = Number.isFinite(price) && price > 0;
  const verdict = validPrice && range ? getVerdict(price, range) : null;

  const name = detected?.name ?? (product ? productName(product) : '');
  const unit = ai?.unit || (product ? productUnit(product) : '');
  const subtitle = [
    unit,
    lang !== 'pt-BR' && product && !detected && city.currency === 'BRL' ? t('scanner.ptName', { name: product.name }) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const speakSummary = () => {
    if (!range) return;
    const parts = [t('scanner.speakRange', { item: name, city: cityName(city.name), min: formatMoney(range.fairMin), max: formatMoney(range.fairMax) })];
    if (verdict) {
      const over = price - range.fairMax;
      parts.push(
        `${t(`verdict.${verdict}`)}. ${
          verdict === 'fair'
            ? t('scanner.liveFair')
            : t('scanner.liveAbove', { amount: formatMoney(over), pct: Math.round((over / range.fairMax) * 100) })
        }`,
      );
    }
    if (ai?.explanation) parts.push(ai.explanation);
    // "ar-u-nu-latn" é só para números; para a voz basta o idioma
    speak(parts.join(' '), info.code === 'ar' ? 'ar-SA' : info.intl);
  };

  return (
    <section ref={sectionRef} className="panel mt-3 scroll-mt-32 animate-fade-in">
      <div className="p-4 lg:p-6">
        <div className="flex items-center gap-3">
          <ItemThumb
            image={detected?.image}
            productId={product?.id}
            className={detected?.image ? 'h-16 w-16' : undefined}
          />
          <div className="min-w-0 flex-1">
            <p className="text-lg font-bold leading-tight">{name}</p>
            {subtitle && <p className="text-sm text-ink-2">{subtitle}</p>}
          </div>
        </div>
        <div className="-mb-2 mt-1 flex flex-wrap items-center gap-x-5">
          <GoogleLink query={detected?.name ?? (product && city.currency !== 'BRL' ? product.nameEn : product?.name) ?? name} />
          {range && 'speechSynthesis' in window && (
            <button
              type="button"
              onClick={speakSummary}
              className="inline-flex min-h-[2.75rem] items-center gap-1.5 text-sm font-semibold text-action underline-offset-4 hover:underline"
            >
              <Volume2 className="h-4 w-4 rtl:-scale-x-100" /> {t('scanner.listen')}
            </button>
          )}
          {detected?.image && <PhotoCredit image={detected.image} />}
        </div>
      </div>

      <div className="perforation" />

      <div className="p-4 lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <p className="label">{t('scanner.fairPriceIn', { city: cityName(city.name) })}</p>
          {ai ? <p className="text-xs text-ink-2">{t('scanner.aiEstimate')}</p> : fallback && <CityBadge city={city} />}
        </div>

      {estimate.status === 'loading' && (
        <div className="mt-2 animate-fade-in" aria-busy="true">
          <div className="h-9 w-56 animate-pulse rounded-lg bg-muted" />
          <p className="mt-2 flex items-center gap-2 text-sm text-ink-2">
            <Loader2 className="h-4 w-4 animate-spin" /> {t('scanner.aiEstimating')}
          </p>
          <div className="mt-4 grid grid-cols-3 gap-1">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-2 animate-pulse bg-muted-2" />
            ))}
          </div>
        </div>
      )}

      {estimate.status === 'error' && !range && (
        <p className="mt-2 rounded-lg bg-muted px-4 py-3 text-sm text-ink-2">{t('scanner.aiCouldNotEstimate')}</p>
      )}

      {range && (
        <>
          <p dir="ltr" className="mt-1 animate-fade-in text-left rtl:text-right font-mono text-2xl font-semibold tabular-nums tracking-tight sm:text-3xl">
            {formatMoney(range.fairMin)} – {formatMoney(range.fairMax)}
          </p>
          {!isSameCurrency(fx) && (
            <p dir="ltr" className="text-left rtl:text-right font-mono text-sm tabular-nums text-ink-2">
              ≈ {formatForeign(range.fairMin, fx)} – {formatForeign(range.fairMax, fx)}
            </p>
          )}
          {ai?.explanation && <p className="mt-2 text-sm text-ink-2">{ai.explanation}</p>}
          {fallback && estimate.status === 'error' && <p className="mt-2 text-xs text-ink-2">{t('scanner.aiFallback')}</p>}

          <div className="mt-4">
            <PriceRangeBar range={range} verdict={verdict} currency={city.currency} />
          </div>
        </>
      )}

      {range && <div className="mt-5 border-t border-line pt-5">
        <MoneyField
          id="price"
          currency={city.currency}
          label={t('scanner.askedQuestion')}
          value={priceInput}
          onChange={onPriceChange}
          hint={
            priceFromPhoto ? (
              <span className="flex items-start gap-1.5 font-medium text-ink">
                <ScanText className="mt-0.5 h-4 w-4 shrink-0" /> {t('scanner.priceFromPhoto')}
              </span>
            ) : validPrice ? (
              isSameCurrency(fx) ? undefined : `≈ ${formatForeign(price, fx)}`
            ) : (
              t('scanner.enterAskedHint')
            )
          }
        />

        {verdict && <LiveVerdict verdict={verdict} price={price} fairMax={range.fairMax} fx={fx} />}

        <Button
          size="lg"
          className="mt-4 w-full"
          disabled={!validPrice}
          onClick={() => validPrice && onVerify({ product, price, range, detected, ai })}
        >
          {t('scanner.fullAnalysis')}
        </Button>
        {ai && <p className="mt-3 text-center text-xs text-ink-2">{t('scanner.aiDisclaimer')}</p>}
        </div>}
      </div>
    </section>
  );
}

/** Veredito na hora: a cor, o texto e os dois valores lado a lado */
function LiveVerdict({ verdict, price, fairMax, fx }: { verdict: VerdictLevel; price: number; fairMax: number; fx: FxContext }) {
  const { t } = useI18n();
  const Icon = VERDICT_ICONS[verdict];
  const over = price - fairMax;
  const home = isSameCurrency(fx) ? '' : formatForeign(price, fx);

  return (
    <div key={verdict} className={cn('mt-4 animate-fade-in rounded-lg border p-4', VERDICT_TONE[verdict])} role="status">
      <p className="flex items-center gap-2 text-lg font-bold leading-tight">
        <Icon className="h-6 w-6 shrink-0 stroke-2" /> {t(`verdict.${verdict}`)}
      </p>
      <p className="mt-1 text-sm text-ink">
        {verdict === 'fair'
          ? t('scanner.liveFair')
          : t('scanner.liveAbove', { amount: formatMoney(over), pct: Math.round((over / fairMax) * 100) })}
      </p>
      {home && (
        <div className="mt-3 grid grid-cols-2 gap-4 border-t border-ink/15 pt-3 text-ink">
          <Datum label={fx.local}>
            <bdi dir="ltr">{formatMoney(price)}</bdi>
          </Datum>
          <Datum label={fx.code}>
            <bdi dir="ltr">{home}</bdi>
          </Datum>
        </div>
      )}
    </div>
  );
}
