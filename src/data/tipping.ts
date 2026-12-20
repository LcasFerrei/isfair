/**
 * Costume de gorjeta em restaurante, por país (ISO 3166-1). É uma orientação geral:
 * varia por cidade e tipo de lugar, e o texto mostrado ao turista diz isso.
 * - expected: gorjeta esperada, de min a max %
 * - onBill: a conta costuma trazer uma taxa de serviço opcional de min %
 * - inPrice: o serviço já está no preço; arredondar ou deixar o troco é gentileza
 * - none: gorjeta não é costume
 */
export type TipStyle = 'expected' | 'onBill' | 'inPrice' | 'none';

export interface TipCustom {
  style: TipStyle;
  min: number;
  max: number;
}

const expected = (min: number, max: number): TipCustom => ({ style: 'expected', min, max });
const onBill = (pct: number): TipCustom => ({ style: 'onBill', min: pct, max: pct });
const IN_PRICE: TipCustom = { style: 'inPrice', min: 5, max: 10 };
const NONE: TipCustom = { style: 'none', min: 0, max: 0 };

const TIPPING: Record<string, TipCustom> = {
  // Américas
  BR: onBill(10),
  US: expected(15, 20),
  CA: expected(15, 20),
  MX: expected(10, 15),
  AR: expected(10, 10),
  CL: onBill(10),
  CO: onBill(10),
  PE: expected(10, 10),
  UY: expected(10, 10),
  PY: expected(10, 10),
  BO: expected(5, 10),
  // Europa
  GB: onBill(12.5),
  IE: expected(10, 15),
  PT: IN_PRICE,
  ES: IN_PRICE,
  FR: IN_PRICE,
  IT: IN_PRICE,
  BE: IN_PRICE,
  NL: IN_PRICE,
  CH: IN_PRICE,
  GR: IN_PRICE,
  DE: expected(5, 10),
  AT: expected(5, 10),
  TR: expected(5, 10),
  // Oriente Médio e África
  AE: onBill(10),
  IL: expected(10, 15),
  EG: expected(10, 15),
  MA: expected(10, 10),
  ZA: expected(10, 15),
  // Ásia e Oceania
  JP: NONE,
  KR: NONE,
  CN: NONE,
  SG: onBill(10),
  HK: onBill(10),
  MY: onBill(10),
  IN: expected(5, 10),
  TH: IN_PRICE,
  VN: IN_PRICE,
  AU: IN_PRICE,
  NZ: IN_PRICE,
};

export const tipCustom = (countryCode: string): TipCustom | null => TIPPING[countryCode] ?? null;

/** Porcentagem que já vem marcada na calculadora */
export function suggestedTip(custom: TipCustom | null): number {
  if (!custom) return 10;
  if (custom.style === 'none') return 0;
  if (custom.style === 'inPrice') return 5;
  return custom.max;
}
