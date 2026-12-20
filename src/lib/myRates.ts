/**
 * Cotação que o turista conseguiu de verdade (casa de câmbio, saque), por moeda local.
 * Guardada como "quanto da moeda de casa vale 1 da local"; só vale enquanto a moeda de casa for a mesma.
 */
export interface MyRate {
  home: string;
  homePerLocal: number;
  savedAt: number;
}

export type MyRates = Record<string, MyRate>;

/** Cotações do app (reais por unidade) com as do turista por cima. */
export function applyMyRates(rates: Record<string, number>, mine: MyRates, home: string): Record<string, number> {
  const homeRate = rates[home];
  const own = Object.entries(mine).filter(([local, rate]) => rate.home === home && local !== home);
  if (!homeRate || own.length === 0) return rates;
  const next = { ...rates };
  for (const [local, rate] of own) next[local] = homeRate * rate.homePerLocal;
  return next;
}

/**
 * Número de cotação digitado: "5,42", "5.4213", "1450", "1.450,50".
 * Diferente de dinheiro, aceita 3 ou 4 casas decimais com um só separador.
 */
export function parseRate(input: string): number {
  const value = input.trim();
  if (!value) return NaN;
  const lastComma = value.lastIndexOf(',');
  const lastDot = value.lastIndexOf('.');
  if (lastComma >= 0 && lastDot >= 0) {
    const decimal = lastComma > lastDot ? ',' : '.';
    const thousands = decimal === ',' ? '.' : ',';
    return Number(value.split(thousands).join('').replace(decimal, '.'));
  }
  const sep = lastComma >= 0 ? ',' : lastDot >= 0 ? '.' : null;
  if (!sep) return Number(value);
  const parts = value.split(sep);
  // Repetido ("1.000.000") só pode ser milhar
  if (parts.length > 2) return Number(parts.join(''));
  return Number(parts.join('.'));
}
