import { currencyDecimals } from "./currencies";

/**
 * Dinheiro em inteiros na menor unidade da moeda. Nada aqui passa por ponto
 * flutuante: o texto digitado vira inteiro e as contas usam BigInt.
 */

export const MAX_CENTS = 99_999_999_999;
const MAX_MINOR = 99_999_999_999_999;

/** Converte "1.234,56" em 123456 (ou "1.500" em 1500, no iene). Retorna null se for inválido. */
export function parseMoney(text: string, currency: string): number | null {
  const decimals = currencyDecimals(currency);
  const clean = text.replace(/^\s*R\$/, "").replace(/\s/g, "");
  const match =
    /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?$/.exec(clean) ??
    // Teclados em outro idioma: "1234.5" ou "1234.56".
    /^(\d+)\.(\d{1,2})$/.exec(clean);
  const fraction = match?.[2] ?? "";
  if (!match || fraction.length > decimals) return null;
  const digits = match[1].replaceAll(".", "") + fraction.padEnd(decimals, "0");
  if (digits.length > 15) return null;
  const minor = Number(digits);
  return minor <= (currency === "BRL" ? MAX_CENTS : MAX_MINOR) ? minor : null;
}

export const parseBRL = (text: string) => parseMoney(text, "BRL");

/** 123456 → "1.234,56"; no iene, 1500 → "1.500". */
export function formatMinor(minor: number, currency: string): string {
  const decimals = currencyDecimals(currency);
  const digits = String(Math.abs(minor)).padStart(decimals + 1, "0");
  const whole = digits.slice(0, digits.length - decimals).replace(/\B(?=(\d{3})+$)/g, ".");
  const fraction = decimals ? `,${digits.slice(-decimals)}` : "";
  return `${minor < 0 ? "-" : ""}${whole}${fraction}`;
}

export const formatCents = (cents: number) => formatMinor(cents, "BRL");

/** 123456 → "R$ 1.234,56"; em outras moedas, "USD 1.234,56". */
export function formatMoney(minor: number, currency: string): string {
  const symbol = currency === "BRL" ? "R$" : currency;
  return `${minor < 0 ? "-" : ""}${symbol}\u00a0${formatMinor(Math.abs(minor), currency)}`;
}

export const formatBRL = (cents: number) => formatMoney(cents, "BRL");

/**
 * Lê cotação ou percentual como decimal exato em texto: "5,4321" → "5.4321".
 * Aqui o ponto sozinho é sempre decimal, pois cotações como "0.036" são comuns.
 */
export function parseDecimal(text: string, maxDecimals: number): string | null {
  const clean = text.replace(/[\s%]/g, "");
  const match = /^(\d{1,3}(?:\.\d{3})+|\d+),(\d+)$/.exec(clean) ?? /^(\d+)(?:\.(\d+))?$/.exec(clean);
  if (!match) return null;
  const whole = match[1].replaceAll(".", "").replace(/^0+(?=\d)/, "");
  const fraction = (match[2] ?? "").replace(/0+$/, "");
  if (whole.length > 10 || fraction.length > maxDecimals) return null;
  return fraction ? `${whole}.${fraction}` : whole;
}

/** "5.43210000" → "5,4321" */
export const formatDecimal = (decimal: string) =>
  (decimal.includes(".") ? decimal.replace(/\.?0+$/, "") : decimal).replace(".", ",");

function scaled(decimal: string, places: number): bigint {
  const [whole, fraction = ""] = decimal.split(".");
  return BigInt(whole + fraction.padEnd(places, "0"));
}

const RATE_PLACES = 8;
const IOF_PLACES = 4;

/**
 * Regra 2: valor original x cotação x (1 + IOF/100), arredondado para centavos.
 * Meio centavo arredonda para longe do zero. Retorna null se passar do limite.
 */
export function toBRLCents(minor: number, currency: string, rate: string, iofPercent: string): number | null {
  const hundredPercent = 100n * 10n ** BigInt(IOF_PLACES);
  const numerator =
    BigInt(Math.abs(minor)) * scaled(rate, RATE_PLACES) * (hundredPercent + scaled(iofPercent, IOF_PLACES)) * 100n;
  const denominator = 10n ** BigInt(currencyDecimals(currency) + RATE_PLACES) * hundredPercent;
  const cents = (numerator * 2n + denominator) / (denominator * 2n);
  if (cents > BigInt(MAX_CENTS)) return null;
  return minor < 0 && cents > 0n ? -Number(cents) : Number(cents);
}

/** Divide um valor em centavos, arredondando ao centavo mais próximo (custo por dia, por pessoa). */
export function divideCents(cents: number, parts: number): number {
  const n = BigInt(parts);
  const abs = BigInt(Math.abs(cents));
  const result = Number((abs * 2n + n) / (n * 2n));
  return cents < 0 && result ? -result : result;
}
