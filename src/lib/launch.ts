import { LAUNCH_AT } from '../config';
import type { Lang } from '../i18n';

/** Prévia antes do lançamento, só neste aparelho (?previa=fairuno liga, ?previa=sair desliga) */
const PREVIEW_KEY = 'isfair:preview';

export const isLaunched = (now = Date.now()) => now >= LAUNCH_AT;

/*
 * A tela "Em breve" abre em inglês. O idioma de antes fica guardado e volta quando o site abrir,
 * a não ser que a pessoa escolha um idioma na própria tela (aí vale a escolha dela).
 */
const SAVED_LANG_KEY = 'isfair:soon-saved-lang';
const CHOSEN_KEY = 'isfair:soon-lang-chosen';

/** Idioma que a tela "Em breve" deve usar agora, ou null para manter o atual */
export function soonLanguage(current: Lang): Lang | null {
  try {
    if (localStorage.getItem(CHOSEN_KEY) || current === 'en') return null;
    localStorage.setItem(SAVED_LANG_KEY, current);
    return 'en';
  } catch {
    return null;
  }
}

/** A pessoa escolheu um idioma na tela "Em breve": ele continua depois do lançamento */
export function rememberSoonChoice() {
  try {
    localStorage.setItem(CHOSEN_KEY, 'true');
    localStorage.removeItem(SAVED_LANG_KEY);
  } catch {
    // sem storage: nada a lembrar
  }
}

/** Depois do lançamento: devolve o idioma de antes da tela "Em breve" (null se não houver) e limpa as marcas */
export function restoreLanguage(): Lang | null {
  try {
    const saved = localStorage.getItem(SAVED_LANG_KEY) as Lang | null;
    localStorage.removeItem(SAVED_LANG_KEY);
    localStorage.removeItem(CHOSEN_KEY);
    return saved;
  } catch {
    return null;
  }
}

/** Lê o ?previa= do endereço (e tira do endereço) e diz se este aparelho pode ver o site antes da data. */
export function readPreview(): boolean {
  try {
    const url = new URL(window.location.href);
    const param = url.searchParams.get('previa');
    if (param === 'fairuno') localStorage.setItem(PREVIEW_KEY, 'true');
    if (param === 'sair') localStorage.removeItem(PREVIEW_KEY);
    if (param !== null) {
      url.searchParams.delete('previa');
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    }
    return localStorage.getItem(PREVIEW_KEY) === 'true';
  } catch {
    return false;
  }
}
