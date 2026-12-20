import type { Tab } from '../types';

/** Por onde o app abre quando a pessoa vem do painel da página inicial; vale uma vez só. */
export interface StartAt {
  tab: Tab;
  productId?: string;
}

const KEY = 'isfair:start-at';

export function setStartAt(start: StartAt) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(start));
  } catch {
    // sem armazenamento, o app abre no scanner
  }
}

export function readStartAt(): StartAt | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as StartAt | null;
  } catch {
    return null;
  }
}

export function clearStartAt() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // nada a limpar
  }
}
