import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { Check, ChevronDown, Search } from './icons';
import { FlagCircle, Flag } from './ui/Flag';
import { CURRENCIES } from '../data/mockData';
import { LANGUAGES, useI18n } from '../i18n';
import { cn } from '../lib/cn';
import { formatDate, formatFx } from '../lib/format';
import type { CurrencyCode } from '../types';

/*
 * Escolha de idioma e moeda sem janela por cima da tela: as listas abrem presas ao botão
 * (Dropdown) ou dentro da própria linha (menu lateral e Configurações).
 */

const CURRENCY_GROUPS = [...new Set(CURRENCIES.map((c) => c.group))];
const ENGLISH = new Intl.DisplayNames(['en'], { type: 'currency' });

/** Setas ↑ ↓ passam pelos botões da lista; Home/End vão às pontas. */
function moveFocus(e: KeyboardEvent<HTMLElement>) {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>('[data-choice]')];
  if (items.length === 0) return;
  e.preventDefault();
  const index = items.indexOf(document.activeElement as HTMLElement);
  const next =
    e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : e.key === 'ArrowDown' ? Math.min(items.length - 1, index + 1) : Math.max(0, index - 1);
  items[next].focus();
}

function ChoiceRow({
  selected,
  onClick,
  children,
  trailing,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  trailing?: ReactNode;
}) {
  return (
    <button
      type="button"
      data-choice
      onClick={onClick}
      aria-current={selected ? 'true' : undefined}
      className={cn(
        'flex min-h-[3rem] w-full items-center gap-3 px-4 py-2 text-start transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none',
        selected && 'bg-action-soft hover:bg-action-soft',
      )}
    >
      {children}
      {trailing}
      <Check className={cn('h-5 w-5 shrink-0 text-action', !selected && 'invisible')} />
    </button>
  );
}

/* ------------------------------------------------------------------ */

export function LanguageList({ onPicked }: { onPicked?: () => void }) {
  const { lang, setLang } = useI18n();
  return (
    <ul className="divide-y divide-line" onKeyDown={moveFocus}>
      {LANGUAGES.map((l) => (
        <li key={l.code}>
          <ChoiceRow
            selected={l.code === lang}
            onClick={() => {
              setLang(l.code);
              onPicked?.();
            }}
          >
            <FlagCircle code={l.flag} />
            <span className="min-w-0 flex-1 font-semibold">
              {/* bdi: o nome do idioma usa a própria direção sem empurrar a linha toda */}
              <bdi lang={l.code} dir={l.dir}>
                {l.name}
              </bdi>
            </span>
          </ChoiceRow>
        </li>
      ))}
    </ul>
  );
}

interface CurrencyListProps {
  value: CurrencyCode;
  onPick: (code: CurrencyCode) => void;
  /** Moeda da cidade, para mostrar a cotação de cada uma */
  localCurrency: string;
  rates: Record<string, number>;
  ratesUpdatedAt: number | null;
  /** Foca a busca ao abrir (na caixa presa ao botão) */
  autoFocus?: boolean;
}

/** Moedas com busca por código ou nome ("eur", "iene"), agrupadas como antes. */
export function CurrencyList({ value, onPick, localCurrency, rates, ratesUpdatedAt, autoFocus }: CurrencyListProps) {
  const { t, currencyName } = useI18n();
  const [query, setQuery] = useState('');
  const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const q = normalize(query.trim());
  // Nome no idioma do app, em português (do catálogo) e em inglês: "yen" acha o iene em qualquer idioma
  const matches = CURRENCIES.filter(
    (c) => !q || normalize(`${c.code} ${currencyName(c.code)} ${c.name} ${ENGLISH.of(c.code) ?? ''}`).includes(q),
  );

  return (
    <div onKeyDown={moveFocus}>
      <div className="border-b border-line p-3">
        <label className="flex h-11 items-center gap-2 rounded-lg border border-line bg-muted px-3 focus-within:border-action focus-within:bg-white focus-within:ring-1 focus-within:ring-action">
          <Search className="h-4 w-4 shrink-0 text-ink-2" />
          <input
            type="search"
            value={query}
            autoFocus={autoFocus}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && matches[0]) onPick(matches[0].code);
            }}
            placeholder={t('currency.search')}
            aria-label={t('currency.search')}
            className="w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-ink-3"
          />
        </label>
      </div>
      {matches.length === 0 && <p className="px-4 py-6 text-center text-sm text-ink-2">{t('currency.none')}</p>}
      {CURRENCY_GROUPS.map((group) => {
        const list = matches.filter((c) => c.group === group);
        if (list.length === 0) return null;
        return (
          <section key={group}>
            {/* Na busca os grupos atrapalham: a lista fica corrida */}
            {!q && <h3 className="label bg-ground px-4 py-1.5">{t(`currencyGroup.${group}`)}</h3>}
            <ul className="divide-y divide-line">
              {list.map((c) => (
                <li key={c.code}>
                  <ChoiceRow
                    selected={c.code === value}
                    onClick={() => onPick(c.code)}
                    trailing={
                      <span dir="ltr" className="shrink-0 text-end font-mono text-xs tabular-nums text-ink-2">
                        {formatFx(c.code, localCurrency, rates)}
                      </span>
                    }
                  >
                    <FlagCircle code={c.flag} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-mono text-sm font-semibold">{c.code}</span>
                      <span className="block truncate text-xs text-ink-2">{currencyName(c.code)}</span>
                    </span>
                  </ChoiceRow>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <p className="border-t border-line px-4 py-3 text-xs text-ink-2">
        {ratesUpdatedAt ? t('currency.updated', { date: formatDate(ratesUpdatedAt) }) : t('currency.offline')}
        {/* Crédito exigido pelo plano grátis da ExchangeRate-API (open.er-api.com) */}
        {' · '}
        <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener noreferrer" className="underline">
          Rates By Exchange Rate API
        </a>
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */

interface DropdownProps {
  open: boolean;
  onClose: () => void;
  /** Botão que abre a caixa: clicar nele não conta como "clicar fora", e o foco volta para ele */
  anchor: RefObject<HTMLElement>;
  label: string;
  align?: 'start' | 'end';
  className?: string;
  children: ReactNode;
}

/** Caixa presa ao botão, sem escurecer a tela. Fecha com Esc, clicando fora ou saindo com Tab. */
export function Dropdown({ open, onClose, anchor, label, align = 'end', className, children }: DropdownProps) {
  const panel = useRef<HTMLDivElement>(null);
  // Guardada numa ref: quem usa costuma passar uma função nova a cada render
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node;
      if (panel.current?.contains(target) || anchor.current?.contains(target)) return;
      close.current();
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      close.current();
      anchor.current?.focus();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    // Sem busca para focar, o foco vai para a opção escolhida
    if (!panel.current?.contains(document.activeElement)) {
      (panel.current?.querySelector<HTMLElement>('input, [aria-current="true"], [data-choice]'))?.focus();
    }
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, anchor]);

  if (!open) return null;
  return (
    <div
      ref={panel}
      role="group"
      aria-label={label}
      onBlur={(e) => {
        const next = e.relatedTarget as Node | null;
        if (next && !panel.current?.contains(next) && !anchor.current?.contains(next)) onClose();
      }}
      className={cn(
        'absolute top-full z-40 mt-1 max-h-[min(32rem,calc(100dvh-8rem))] w-[min(22rem,calc(100vw-2rem))] animate-fade-in overflow-y-auto overscroll-contain rounded-xl border border-line bg-white text-ink',
        align === 'end' ? 'end-0' : 'start-0',
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Botão de idioma ("🇧🇷 PT") com a lista presa a ele: página inicial e telas de entrar. */
export function LanguageMenu({ tone, className }: { tone: 'dark' | 'light'; className?: string }) {
  const { t, info } = useI18n();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  return (
    <div className={cn('relative', className)}>
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={t('language.title')}
        className={cn(
          'flex h-11 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold transition-colors',
          tone === 'dark' ? 'hover:bg-petrol-2' : 'border border-line px-3 hover:border-ink-3',
        )}
      >
        <Flag code={info.flag} className="h-3.5" />
        <span className="uppercase">{info.api}</span>
        <ChevronDown className={cn('h-4 w-4 opacity-70 transition-transform', open && 'rotate-180')} />
      </button>
      <Dropdown open={open} onClose={() => setOpen(false)} anchor={button} label={t('language.title')} className="w-64">
        <LanguageList
          onPicked={() => {
            setOpen(false);
            button.current?.focus();
          }}
        />
      </Dropdown>
    </div>
  );
}
