import { useEffect, useRef, useState } from 'react';
import { EXTERNAL_EVENT, isSyncedKey, markChanged } from '../lib/sync';

/** O valor guardado tem o mesmo formato do inicial (lista, objeto, texto...)? Dado estragado não derruba a tela. */
const sameShape = (stored: unknown, initial: unknown) => {
  if (initial === null || initial === undefined) return true;
  if (Array.isArray(initial)) return Array.isArray(stored);
  if (typeof initial === 'object') return typeof stored === 'object' && stored !== null && !Array.isArray(stored);
  return typeof stored === typeof initial;
};

function read<T>(key: string, initial: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return initial;
    const stored = JSON.parse(raw) as unknown;
    return sameShape(stored, initial) ? (stored as T) : initial;
  } catch {
    return initial;
  }
}

/**
 * Estado persistido no navegador. Falhas de storage (modo privado etc.) caem para memória.
 * Chaves da conta (lib/sync.ts): cada mudança feita aqui sobe para a nuvem, e o que chega de outro aparelho
 * (ou de outra aba) atualiza a tela na hora.
 */
export function useLocalStorage<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => read(key, initial));
  /** A próxima gravação não é mudança da pessoa: é o valor inicial ou um que veio de fora */
  const quiet = useRef(true);
  const initialRef = useRef(initial);

  useEffect(() => {
    let changed = false;
    try {
      const raw = JSON.stringify(value);
      changed = localStorage.getItem(key) !== raw;
      if (changed) localStorage.setItem(key, raw);
    } catch {
      // storage indisponível: mantém apenas em memória
    }
    if (changed && !quiet.current && isSyncedKey(key)) markChanged(key);
    quiet.current = false;
  }, [key, value]);

  // Valor trocado por fora: sincronização com a conta ou outra aba do navegador
  useEffect(() => {
    const reload = () => {
      quiet.current = true;
      setValue(read(key, initialRef.current));
    };
    const onExternal = (e: Event) => (e as CustomEvent<string>).detail === key && reload();
    const onStorage = (e: StorageEvent) => e.key === key && reload();
    window.addEventListener(EXTERNAL_EVENT, onExternal);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(EXTERNAL_EVENT, onExternal);
      window.removeEventListener('storage', onStorage);
    };
  }, [key]);

  return [value, setValue] as const;
}
