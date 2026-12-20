/**
 * Pagamento pelo celular (QR code) que domina o comércio de alguns países, e se o turista consegue usar.
 * - card: estrangeiro baixa o app e liga um cartão internacional
 * - wallet: feito para conta local, mas há apps/carteiras para estrangeiros que pagam o QR
 * - local: só com conta no país; turista paga em dinheiro ou cartão
 * As regras para estrangeiros mudam rápido: os textos sempre pedem para conferir antes de viajar.
 */
export type MobilePayAccess = 'card' | 'wallet' | 'local';

export interface MobilePay {
  countryCode: string;
  /** Nomes próprios, iguais em todos os idiomas */
  name: string;
  access: MobilePayAccess;
  /** Texto extra só deste sistema (chave pay.note.<id>) */
  note?: 'cn' | 'in' | 'ar';
}

/** O Pix tem explicação própria e completa (pay.pix.*); fica fora desta lista. */
export const MOBILE_PAY: MobilePay[] = [
  { countryCode: 'CN', name: 'Alipay · WeChat Pay', access: 'card', note: 'cn' },
  { countryCode: 'IN', name: 'UPI', access: 'wallet', note: 'in' },
  { countryCode: 'AR', name: 'QR (Mercado Pago, MODO)', access: 'wallet', note: 'ar' },
  { countryCode: 'TH', name: 'PromptPay', access: 'wallet' },
  { countryCode: 'VN', name: 'VietQR', access: 'wallet' },
  { countryCode: 'ID', name: 'QRIS', access: 'wallet' },
  { countryCode: 'SG', name: 'PayNow · SGQR', access: 'wallet' },
  { countryCode: 'MY', name: 'DuitNow QR', access: 'wallet' },
  { countryCode: 'PE', name: 'Yape · Plin', access: 'local' },
  { countryCode: 'CO', name: 'Nequi · Bre-B', access: 'local' },
];
