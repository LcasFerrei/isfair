import { useSyncExternalStore } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Sincroniza os dados do app com a conta (tabela user_data, ver supabase/user_data.sql).
 *
 * O aparelho continua sendo a fonte do dia a dia: tudo é gravado no navegador na hora e funciona sem internet.
 * Com a conta aberta, cada mudança sobe para o Supabase pouco depois, e ao entrar na conta, voltar para a aba
 * ou a cada poucos minutos o app busca o que mudou em outros aparelhos.
 *
 * Regras:
 * - Primeira vez que este aparelho entra numa conta (dados de quem usava sem conta): junta os dois lados,
 *   sem perder nada (listas por id; carteira por moeda).
 * - Aparelho que era de outra conta: troca pelos dados da conta que entrou (os da outra já estão na nuvem dela).
 * - Mesma conta: vale a versão mais nova; mudança que ainda não subiu é mantida e sobe.
 * - Duas mudanças na mesma lista ao mesmo tempo em aparelhos diferentes: junta as duas antes de subir.
 */

/** Dados da conta: chave no navegador → nome da linha no Supabase */
const SYNCED: Record<string, string> = {
  'isfair:history': 'history',
  'isfair:trips': 'trips',
  'isfair:wallets': 'wallets',
  'isfair:wallet-tx': 'wallet-tx',
  'isfair:bookings': 'bookings',
  'isfair:my-rates': 'my-rates',
  'isfair:currency': 'currency',
};

/** Listas de itens com id: juntam sem duplicar, com o mesmo limite de cada tela */
const LISTS: Record<string, number> = {
  'isfair:history': 50,
  'isfair:trips': 30,
  'isfair:wallet-tx': 100,
  'isfair:bookings': 100,
};

const META_KEY = 'isfair:sync';
/** Avisa os hooks (useLocalStorage, reservas) que um valor mudou por fora */
export const EXTERNAL_EVENT = 'isfair:external-change';
const PUSH_DELAY_MS = 1500;
const PULL_EVERY_MS = 3 * 60 * 1000;

interface Meta {
  /** Conta dona dos dados deste aparelho */
  owner?: string;
  /** Hora do servidor da última versão conhecida de cada chave */
  stamps: Record<string, string>;
  /** Chaves mudadas aqui que ainda não subiram */
  dirty: string[];
}

interface Row {
  key: string;
  value: unknown;
  updated_at: string;
}

type Item = { id: string; createdAt?: number };

export const isSyncedKey = (key: string) => key in SYNCED;

/** Dados pessoais que não sobem para a conta, mas também saem do aparelho junto com ela */
const DEVICE_PERSONAL = [
  'isfair:trip-form',
  'isfair:recent-cities',
  'isfair:notifications',
  'isfair:fx-baseline',
  'isfair:city-v2',
  'isfair:wallet',
];
const SESSION_PERSONAL = ['isfair:start-at', 'isfair:landing-trip'];

/**
 * Ao sair da conta: apaga deste aparelho os dados dela (já estão na nuvem e voltam quando entrar de novo),
 * para quem usar o aparelho depois não ver carteira, histórico, viagens nem reservas.
 * O que não conseguiu subir (sem internet) fica guardado para subir na próxima vez que esta conta entrar;
 * se outra conta entrar, a sincronização troca pelos dados dela.
 * `all`: conta excluída; apaga tudo, inclusive o que não subiu.
 */
export function clearAccountData({ all = false } = {}) {
  const meta = readMeta();
  const pending = new Set(all ? [] : meta.dirty);
  for (const key of [...Object.keys(SYNCED), ...DEVICE_PERSONAL]) {
    if (!pending.has(key)) writeLocal(key, undefined);
  }
  try {
    if (pending.size === 0) localStorage.removeItem(META_KEY);
    for (const key of SESSION_PERSONAL) sessionStorage.removeItem(key);
    if (all) for (const key of Object.keys(localStorage)) if (key.startsWith('isfair:welcome-done:')) localStorage.removeItem(key);
  } catch {
    // sem storage não há o que apagar
  }
}

/* ------------------------------------------------------------------ */
/* Estado guardado no navegador                                        */
/* ------------------------------------------------------------------ */

function readMeta(): Meta {
  try {
    const meta = JSON.parse(localStorage.getItem(META_KEY) ?? 'null') as Partial<Meta> | null;
    return { owner: meta?.owner, stamps: meta?.stamps ?? {}, dirty: meta?.dirty ?? [] };
  } catch {
    return { stamps: {}, dirty: [] };
  }
}

function writeMeta(meta: Meta) {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch {
    // sem storage não há o que sincronizar
  }
}

function readLocal(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? undefined : (JSON.parse(raw) as unknown);
  } catch {
    return undefined;
  }
}

/** Grava um valor vindo da nuvem e avisa as telas abertas */
function writeLocal(key: string, value: unknown) {
  try {
    const raw = value === undefined ? null : JSON.stringify(value);
    if (localStorage.getItem(key) === raw) return;
    if (raw === null) localStorage.removeItem(key);
    else localStorage.setItem(key, raw);
  } catch {
    return;
  }
  window.dispatchEvent(new CustomEvent(EXTERNAL_EVENT, { detail: key }));
}

/* ------------------------------------------------------------------ */
/* Juntar                                                              */
/* ------------------------------------------------------------------ */

const isItemList = (value: unknown): value is Item[] =>
  Array.isArray(value) && value.every((v) => v && typeof v === 'object' && typeof (v as Item).id === 'string');

/** Junta duas listas pelo id. No mesmo id fica `preferred`; mais novos primeiro. */
function mergeLists(preferred: Item[], other: Item[], limit: number): Item[] {
  const byId = new Map<string, Item>();
  for (const item of [...other, ...preferred]) byId.set(item.id, item);
  return [...byId.values()].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)).slice(0, limit);
}

/** Junta dados deste aparelho (sem conta) com os da conta */
function mergeFirst(key: string, local: unknown, remote: unknown): unknown {
  if (local === undefined) return remote;
  if (remote === undefined) return local;
  if (key in LISTS && isItemList(local) && isItemList(remote)) return mergeLists(remote, local, LISTS[key]);
  // Carteira e cotações próprias: por moeda; a da conta vale onde as duas têm
  if (local && remote && typeof local === 'object' && typeof remote === 'object' && !Array.isArray(local) && !Array.isArray(remote)) {
    return { ...(local as object), ...(remote as object) };
  }
  return remote;
}

/* ------------------------------------------------------------------ */
/* Situação, para mostrar nas Configurações                            */
/* ------------------------------------------------------------------ */

export type SyncState = 'off' | 'syncing' | 'synced' | 'offline' | 'error';

let status: { state: SyncState; at: number | null } = { state: 'off', at: null };
const statusListeners = new Set<() => void>();

function setStatus(state: SyncState) {
  status = { state, at: state === 'synced' ? Date.now() : status.at };
  statusListeners.forEach((listener) => listener());
}

export function useSyncStatus() {
  return useSyncExternalStore(
    (listener) => {
      statusListeners.add(listener);
      return () => statusListeners.delete(listener);
    },
    () => status,
  );
}

/* ------------------------------------------------------------------ */
/* Sincronização                                                       */
/* ------------------------------------------------------------------ */

let session: { client: SupabaseClient; userId: string } | null = null;
let pushTimer: number | undefined;
let busy: Promise<void> = Promise.resolve();

/** Uma operação por vez: puxar e subir nunca se cruzam */
const queue = (task: () => Promise<void>) => {
  busy = busy.then(task, task);
  return busy;
};

/** Chamado a cada mudança feita neste aparelho numa chave sincronizada */
export function markChanged(key: string) {
  if (!isSyncedKey(key)) return;
  const meta = readMeta();
  if (!meta.dirty.includes(key)) writeMeta({ ...meta, dirty: [...meta.dirty, key] });
  schedulePush();
}

function schedulePush() {
  if (!session) return;
  window.clearTimeout(pushTimer);
  pushTimer = window.setTimeout(() => void queue(push), PUSH_DELAY_MS);
}

async function fetchRows(client: SupabaseClient, keys?: string[]): Promise<Map<string, Row>> {
  let query = client.from('user_data').select('key, value, updated_at');
  if (keys) query = query.in('key', keys);
  const { data, error } = await query;
  if (error) throw error;
  return new Map((data as Row[]).map((row) => [row.key, row]));
}

/** Busca o que mudou na conta e aplica no aparelho */
async function pull() {
  if (!session) return;
  const { client, userId } = session;
  setStatus('syncing');
  const rows = await fetchRows(client);
  if (session?.userId !== userId) return;
  const meta = readMeta();
  const dirty = new Set(meta.dirty);
  const stamps = { ...meta.stamps };

  for (const [localKey, name] of Object.entries(SYNCED)) {
    const row = rows.get(name);
    const local = readLocal(localKey);

    if (meta.owner === undefined) {
      // Primeira vez nesta conta: junta o que havia aqui (sem conta) com a conta
      const merged = mergeFirst(localKey, local, row?.value);
      writeLocal(localKey, merged);
      if (row) stamps[localKey] = row.updated_at;
      if (merged !== undefined && JSON.stringify(merged) !== JSON.stringify(row?.value)) dirty.add(localKey);
    } else if (meta.owner !== userId) {
      // Aparelho de outra conta: passa a mostrar só os dados desta
      writeLocal(localKey, row?.value);
      if (row) stamps[localKey] = row.updated_at;
      else delete stamps[localKey];
      dirty.delete(localKey);
    } else if (row && row.updated_at !== stamps[localKey]) {
      if (dirty.has(localKey)) continue; // mudança daqui ainda não subiu: o push resolve (e junta listas)
      writeLocal(localKey, row.value);
      stamps[localKey] = row.updated_at;
    } else if (!row && local !== undefined) {
      dirty.add(localKey);
    }
  }

  writeMeta({ owner: userId, stamps, dirty: [...dirty] });
  if (dirty.size === 0) setStatus('synced');
}

/** Sobe as mudanças feitas neste aparelho */
async function push() {
  if (!session) return;
  const { client, userId } = session;
  const meta = readMeta();
  if (meta.owner !== userId) return; // ainda não juntou com esta conta (o pull faz isso primeiro)
  if (meta.dirty.length === 0) {
    setStatus('synced');
    return;
  }
  setStatus('syncing');
  const keys = meta.dirty;
  const names = keys.map((key) => SYNCED[key]);

  // Lista mudada em outro aparelho desde a última vez: junta as duas antes de subir
  const remote = await fetchRows(client, names);
  const rows = keys.map((key) => {
    let value = readLocal(key);
    const row = remote.get(SYNCED[key]);
    if (row && row.updated_at !== meta.stamps[key] && key in LISTS && isItemList(value) && isItemList(row.value)) {
      value = mergeLists(value, row.value, LISTS[key]);
      writeLocal(key, value);
    }
    return { user_id: userId, key: SYNCED[key], value: value ?? null };
  });

  const { data, error } = await client.from('user_data').upsert(rows, { onConflict: 'user_id,key' }).select('key, updated_at');
  if (error) throw error;
  if (session?.userId !== userId) return;

  const after = readMeta();
  const stamps = { ...after.stamps };
  for (const row of data as Pick<Row, 'key' | 'updated_at'>[]) {
    const key = Object.keys(SYNCED).find((k) => SYNCED[k] === row.key);
    if (key) stamps[key] = row.updated_at;
  }
  // O que mudou de novo durante o envio continua na fila
  const sent = new Set(keys);
  const stillDirty = after.dirty.filter((key) => !sent.has(key) || JSON.stringify(readLocal(key) ?? null) !== JSON.stringify(rows.find((r) => r.key === SYNCED[key])?.value));
  writeMeta({ ...after, stamps, dirty: stillDirty });
  if (stillDirty.length) schedulePush();
  else setStatus('synced');
}

const run = (task: () => Promise<void>) =>
  queue(async () => {
    try {
      await task();
    } catch {
      setStatus(navigator.onLine ? 'error' : 'offline');
    }
  });

/** Sobe na hora o que falta (antes de sair da conta). Sem internet, desiste depois de alguns segundos. */
export function flushSync(timeoutMs = 3000): Promise<void> {
  if (!session) return Promise.resolve();
  window.clearTimeout(pushTimer);
  return Promise.race([run(push), new Promise<void>((resolve) => window.setTimeout(resolve, timeoutMs))]);
}

/** Liga a sincronização para a conta que entrou. Devolve a função que desliga (ao sair da conta). */
export function startSync(client: SupabaseClient, userId: string) {
  session = { client, userId };
  const sync = () => run(async () => {
    await pull();
    await push();
  });
  void sync();

  const onVisible = () => document.visibilityState === 'visible' && void sync();
  const onOnline = () => void sync();
  const timer = window.setInterval(() => document.visibilityState === 'visible' && void sync(), PULL_EVERY_MS);
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('online', onOnline);
  window.addEventListener('focus', onVisible);

  return () => {
    // Sobe o que faltava antes de desligar
    window.clearTimeout(pushTimer);
    void run(push).finally(() => {
      if (session?.userId === userId) session = null;
    });
    window.clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisible);
    window.removeEventListener('online', onOnline);
    window.removeEventListener('focus', onVisible);
    setStatus('off');
  };
}
