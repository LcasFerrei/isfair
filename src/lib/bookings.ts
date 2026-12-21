import { useSyncExternalStore } from 'react';
import { uid } from './format';
import { EXTERNAL_EVENT, markChanged } from './sync';

/**
 * Reservas que o turista fez nos sites parceiros (voo, hotel, carro) e salvou aqui para ter à mão.
 * O site parceiro não avisa quando a compra termina: quem salva é a pessoa, com o que ela quiser anotar.
 * Ficam no aparelho e, com a conta aberta, sobem para ela (lib/sync.ts).
 */
export type BookingKind = 'flight' | 'hotel' | 'car';

export interface SavedBooking {
  id: string;
  kind: BookingKind;
  /** Rota ("RIO → LIS") ou cidade */
  title: string;
  /** "AAAA-MM-DD" */
  start: string;
  end?: string;
  /** Companhia aérea, hotel ou locadora */
  provider?: string;
  /** Código da reserva / localizador */
  code?: string;
  price?: number;
  currency?: string;
  createdAt: number;
}

const KEY = 'isfair:bookings';
const MAX_BOOKINGS = 100;
const listeners = new Set<() => void>();
let cache: { raw: string | null; list: SavedBooking[] } = { raw: null, list: [] };

function read(): SavedBooking[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    // storage indisponível: lista vazia
  }
  if (raw === cache.raw) return cache.list;
  let list: SavedBooking[] = [];
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) list = parsed as SavedBooking[];
  } catch {
    // ilegível: começa de novo
  }
  cache = { raw, list };
  return list;
}

function write(list: SavedBooking[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX_BOOKINGS)));
  } catch {
    // storage cheio ou bloqueado: não há onde guardar
  }
  markChanged(KEY);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Outra aba (ex.: a página inicial aberta ao lado) também salva reservas
  const onStorage = (e: StorageEvent) => e.key === KEY && listener();
  // Reservas que chegaram de outro aparelho pela conta
  const onExternal = (e: Event) => (e as CustomEvent<string>).detail === KEY && listener();
  window.addEventListener('storage', onStorage);
  window.addEventListener(EXTERNAL_EVENT, onExternal);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(EXTERNAL_EVENT, onExternal);
  };
}

/** Próximas primeiro (pela data de início); as que já acabaram vão para o fim, mais recentes antes */
export function sortBookings(list: SavedBooking[], today: string) {
  const done = (b: SavedBooking) => (b.end ?? b.start) < today;
  return [...list].sort((a, b) =>
    done(a) !== done(b) ? (done(a) ? 1 : -1) : done(a) ? b.start.localeCompare(a.start) : a.start.localeCompare(b.start),
  );
}

export function useBookings() {
  const bookings = useSyncExternalStore(subscribe, read, () => []);
  return {
    bookings,
    add: (booking: Omit<SavedBooking, 'id' | 'createdAt'>) => write([{ ...booking, id: uid(), createdAt: Date.now() }, ...read()]),
    remove: (id: string) => write(read().filter((b) => b.id !== id)),
  };
}
