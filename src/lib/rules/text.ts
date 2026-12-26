/** Texto para comparação: sem acentos e em minúsculas. */
export const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/** plural(2, "voo", "voos") → "2 voos" */
export const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
