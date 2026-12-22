export const APP_VERSION = '1.0.0';

/** Contato para privacidade e suporte (Termos, Política e o item Ajuda do menu). Quando houver domínio próprio, pode virar contato@<domínio>. */
export const CONTACT_EMAIL = 'atendimento.fairuno@gmail.com';

/**
 * Relatos da comunidade compartilhados entre usuários (tabela `reports` no Supabase, ver supabase/reports.sql).
 * Desligado, os relatos ficam só no histórico do aparelho e o app não mostra "média da comunidade"
 * nem promete ajudar outros turistas. Liga com VITE_COMMUNITY=true.
 */
export const COMMUNITY_SHARED = import.meta.env.VITE_COMMUNITY === 'true';

/** Data da versão atual dos Termos e da Política de privacidade (AAAA-MM-DD) */
export const LEGAL_UPDATED_AT = '2026-12-22';

/** Todas as chaves que o app grava no navegador começam com este prefixo. */
export const STORAGE_PREFIX = 'isfair:';

/** Apaga todos os dados do Fairuno deste aparelho. */
export function clearAppStorage() {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(STORAGE_PREFIX))
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    // storage indisponível: não há o que apagar
  }
}
