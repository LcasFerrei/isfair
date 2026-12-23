import { useRef, useState, type KeyboardEvent } from 'react';
import { CityBadge } from './CityBadge';
import { ChevronDown, Loader2, MapPin, X } from './icons';
import { CURATED_CITIES } from '../data/cities';
import { useCitySearch } from '../hooks/useCitySearch';
import { useI18n } from '../i18n';
import { cn } from '../lib/cn';
import type { City } from '../types';
import { cityName } from '../data/cityNames';

const MAX_OPTIONS = 7;

const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

interface CityAutocompleteProps {
  id: string;
  label: string;
  /** Mostra o rótulo dentro do campo, em cima do valor (como nas datas) */
  showLabel?: boolean;
  placeholder: string;
  /** Cidade escolhida; digitar de novo troca */
  value: City | null;
  /** Não aparecem nas sugestões (ex.: o destino vizinho na viagem) */
  exclude?: City[];
  onChange: (city: City | null) => void;
  /** 'bar' = dentro da barra do topo do app: sem caixa, com o selo de dados locais nas opções */
  variant?: 'field' | 'bar';
  /** Aparecem ao entrar no campo, antes de digitar */
  recents?: City[];
  /** Junta os arredores à cidade com dados locais mais próxima (ver resolvePlace) */
  snap?: boolean;
}

/** Campo de destino como nos sites de companhia aérea: as sugestões aparecem embaixo, conforme a pessoa digita. */
export function CityAutocomplete({
  id,
  label,
  showLabel = false,
  placeholder,
  value,
  exclude = [],
  onChange,
  variant = 'field',
  recents = [],
  snap = false,
}: CityAutocompleteProps) {
  const { t, info } = useI18n();
  /** null = não está digitando: o campo mostra a cidade escolhida */
  const [typed, setTyped] = useState<string | null>(null);
  const query = typed ?? '';
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const { trimmed, active, results, searching, error } = useCitySearch(query, info.api, snap);

  // As cidades conhecidas pelo app aparecem na hora, sem esperar a busca
  const known = active ? CURATED_CITIES.filter((c) => [c.name, cityName(c.name)].some((n) => plain(n).startsWith(plain(trimmed)))) : [];
  const bar = variant === 'bar';
  const found = [...known, ...results.filter((r) => !known.some((k) => k.id === r.id))]
    .filter((c) => !exclude.some((e) => e.id === c.id))
    .slice(0, MAX_OPTIONS);
  const showRecents = !active && query === '' && recents.length > 0;
  const options = showRecents ? recents : found;
  const expanded = open && (active || showRecents);
  const current = Math.min(highlighted, options.length - 1);

  const choose = (city: City) => {
    onChange(city);
    setTyped(null);
    setOpen(false);
    // Fecha o teclado do celular, que cobriria o resto do formulário
    input.current?.blur();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    // Enter confirma a composição em japonês e chinês: não é uma escolha
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Escape') setOpen(false);
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
      if (options.length) setHighlighted((current + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
    } else if (e.key === 'Enter' && expanded && options[current]) {
      e.preventDefault();
      choose(options[current]);
    }
  };

  return (
    <div className="relative">
      <div
        className={cn(
          'flex items-center transition-colors',
          bar
            ? 'h-12 gap-2 border-b-2 border-transparent pe-2 focus-within:border-action hover:bg-ground'
            : 'h-14 gap-3 rounded-lg border border-line bg-muted px-4 focus-within:border-action focus-within:bg-white focus-within:ring-1 focus-within:ring-action',
        )}
      >
        {!bar && <MapPin className="h-5 w-5 shrink-0 text-ink-2" />}
        <div className="min-w-0 flex-1">
          {showLabel && (
            <label htmlFor={id} className={bar ? 'label block !leading-3' : 'block text-xs text-ink-2'}>
              {label}
            </label>
          )}
          <input
            ref={input}
            id={id}
            role="combobox"
            aria-label={label}
            aria-expanded={expanded}
            aria-controls={`${id}-options`}
            aria-autocomplete="list"
            aria-activedescendant={expanded && options[current] ? `${id}-option-${current}` : undefined}
            value={typed ?? (value ? cityName(value.name) : '')}
            onChange={(e) => {
              setTyped(e.target.value);
              setHighlighted(0);
              setOpen(true);
            }}
            onFocus={(e) => {
              setOpen(true);
              e.target.select();
            }}
            // Saiu sem escolher: volta a cidade que estava
            onBlur={() => {
              setOpen(false);
              setTyped(null);
            }}
            onKeyDown={onKeyDown}
            placeholder={placeholder}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className={cn(
              'block w-full truncate bg-transparent text-base font-semibold outline-none placeholder:font-normal placeholder:text-ink-2',
              // 16px no celular: com menos que isso o iPhone dá zoom ao focar
              bar && 'cursor-pointer font-bold leading-5 focus:cursor-text lg:text-sm lg:leading-5',
            )}
          />
        </div>
        {searching && <Loader2 className="h-5 w-5 shrink-0 animate-spin text-ink-2" />}
        {bar && !searching && <ChevronDown className="pointer-events-none h-4 w-4 shrink-0 text-ink-2" />}
        {!bar && value && typed === null && (
          <button
            type="button"
            aria-label={t('city.clearSearch')}
            onClick={() => {
              onChange(null);
              input.current?.focus();
            }}
            className="-me-2 grid h-10 w-10 shrink-0 place-items-center rounded-lg text-ink-2 transition-colors hover:bg-muted-2"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {expanded && (
        <div
          // Sem isto o clique tiraria o foco do campo e a lista sumiria antes de escolher
          onMouseDown={(e) => e.preventDefault()}
          className={cn(
            'absolute top-full z-20 animate-fade-in overflow-y-auto overscroll-contain rounded-xl border border-ink-3 bg-white py-2',
            'max-h-[min(24rem,50dvh)]',
            // Na barra o campo é estreito: a lista fica mais larga que ele
            bar ? 'start-0 mt-1 w-[min(24rem,calc(100vw-2rem))]' : 'inset-x-0 mt-2',
          )}
        >
          {showRecents && <p className="label px-4 pb-1 pt-1.5">{t('city.recent')}</p>}
          <ul id={`${id}-options`} role="listbox" aria-label={label}>
            {options.map((city, index) => (
              <li
                key={city.id}
                id={`${id}-option-${index}`}
                role="option"
                aria-selected={index === current}
                onMouseEnter={() => setHighlighted(index)}
                onClick={() => choose(city)}
                className={cn('flex cursor-pointer items-center gap-3 px-4 py-2.5', index === current && 'bg-muted')}
              >
                <MapPin className="h-5 w-5 shrink-0 text-ink-3" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{cityName(city.name)}</span>
                  <span className="block truncate text-sm text-ink-2">{[city.state, city.country].filter(Boolean).join(', ')}</span>
                </span>
                {bar && <CityBadge city={city} />}
              </li>
            ))}
          </ul>
          {options.length === 0 && (
            <p role="status" className={cn('px-4 py-2.5 text-sm', error ? 'text-abusive-text' : 'text-ink-2')}>
              {searching ? t('city.searching') : error ? t('city.searchError') : t('city.noResults', { query: trimmed })}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
