/**
 * Dinheiro em centavos inteiros. Nada aqui passa por ponto flutuante:
 * o texto digitado vira inteiro diretamente.
 */

export const MAX_CENTS = 99_999_999_999;

/** Converte "1.234,56" em 123456. Retorna null se o texto não for um valor válido. */
export function parseBRL(text: string): number | null {
  const clean = text.replace(/^\s*R\$/, "").replace(/\s/g, "");
  const match =
    /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/.exec(clean) ??
    // Teclados em outro idioma: "1234.5" ou "1234.56".
    /^(\d+)\.(\d{1,2})$/.exec(clean);
  if (!match) return null;
  const digits = match[1].replaceAll(".", "") + (match[2] ?? "").padEnd(2, "0");
  if (digits.length > 15) return null;
  const cents = Number(digits);
  return cents <= MAX_CENTS ? cents : null;
}

/** 123456 → "1.234,56" */
export function formatCents(cents: number): string {
  const abs = Math.abs(cents);
  const rest = abs % 100;
  const whole = String((abs - rest) / 100).replace(/\B(?=(\d{3})+$)/g, ".");
  return `${cents < 0 ? "-" : ""}${whole},${String(rest).padStart(2, "0")}`;
}

/** 123456 → "R$ 1.234,56" */
export function formatBRL(cents: number): string {
  return `R$\u00a0${formatCents(cents)}`;
}
