export const APP_VERSION = '1.0.0';

/** Contato para privacidade e suporte (Termos, Política e o item Ajuda do menu). Redirecionado para o Gmail do Fairuno pelo Email Routing da Cloudflare. */
export const CONTACT_EMAIL = 'contato@fairuno.com';

/**
 * Relatos da comunidade compartilhados entre usuários (tabela `reports` no Supabase, ver supabase/reports.sql).
 * Desligado, os relatos ficam só no histórico do aparelho e o app não mostra "média da comunidade"
 * nem promete ajudar outros turistas. Liga com VITE_COMMUNITY=true.
 */
export const COMMUNITY_SHARED = import.meta.env.VITE_COMMUNITY === 'true';

/**
 * Redes sociais do rodapé da página inicial. Cole o link de cada uma; a que ficar vazia não aparece.
 * WhatsApp: link do canal (https://whatsapp.com/channel/...) ou do número (https://wa.me/55DDDNUMERO).
 */
export const SOCIAL_LINKS = {
  instagram: 'https://www.instagram.com/fairuno/',
  facebook: '',
  whatsapp: '',
  tiktok: '',
  x: '',
};

/** Data da versão atual dos Termos e da Política de privacidade (AAAA-MM-DD) */
export const LEGAL_UPDATED_AT = '2026-12-23';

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

/**
 * Lançamento: até 1º/01/2027 às 00:01 (Brasília) o site mostra a tela "Em breve" (components/ComingSoon).
 * Termos e Privacidade continuam abertos. Prévia antes da data: abra qualquer página com ?previa=fairuno
 * (vale neste aparelho; ?previa=sair volta para a tela "Em breve").
 */
export const LAUNCH_AT = Date.parse('2027-01-01T00:01:00-03:00');
