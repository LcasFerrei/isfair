import type { WalletCurrency } from '../types';

/** Pagamento pelo celular (QR code) que domina o comércio de alguns países. */
export interface MobilePay {
  countryCode: string;
  /** Nomes próprios, iguais em todos os idiomas */
  name: string;
}

/** Sistema com explicação completa na carteira: só aparece com a moeda dele aberta. */
export interface MobilePayGuide extends MobilePay {
  /** Textos em pay.<id>.what, how, tourist e careful. As regras para estrangeiros mudam: revisar de tempos em tempos. */
  id: 'pix' | 'cn' | 'in' | 'ar' | 'pe' | 'co';
  currency: WalletCurrency;
  /** "Aceita cartão?" e "Aceita dinheiro?" na língua do vendedor. O Pix tem frase própria (pay.pix.ask). */
  ask?: { card: string; cash: string };
}

const ASK_ES = { card: '¿Aceptan tarjeta?', cash: '¿Aceptan efectivo?' };

export const MOBILE_PAY_GUIDES: MobilePayGuide[] = [
  { id: 'pix', countryCode: 'BR', currency: 'BRL', name: 'Pix' },
  {
    id: 'cn',
    countryCode: 'CN',
    currency: 'CNY',
    name: 'Alipay · WeChat Pay',
    ask: { card: '可以刷卡吗？ Kěyǐ shuākǎ ma?', cash: '可以付现金吗？ Kěyǐ fù xiànjīn ma?' },
  },
  { id: 'in', countryCode: 'IN', currency: 'INR', name: 'UPI', ask: { card: 'Card chalega?', cash: 'Cash chalega?' } },
  { id: 'ar', countryCode: 'AR', currency: 'ARS', name: 'QR (Mercado Pago, MODO)', ask: ASK_ES },
  { id: 'pe', countryCode: 'PE', currency: 'PEN', name: 'Yape · Plin', ask: ASK_ES },
  { id: 'co', countryCode: 'CO', currency: 'COP', name: 'Nequi · Bre-B', ask: ASK_ES },
];

/** Todos os países, para o resumo da cidade no Início. A moeda dos de baixo não existe na carteira, então ficam sem explicação. */
export const MOBILE_PAY: MobilePay[] = [
  ...MOBILE_PAY_GUIDES,
  { countryCode: 'TH', name: 'PromptPay' },
  { countryCode: 'VN', name: 'VietQR' },
  { countryCode: 'ID', name: 'QRIS' },
  { countryCode: 'SG', name: 'PayNow · SGQR' },
  { countryCode: 'MY', name: 'DuitNow QR' },
];
