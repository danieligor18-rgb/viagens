export const THEMES = { sistema: "Igual ao aparelho", claro: "Claro", escuro: "Escuro" } as const;
export type Theme = keyof typeof THEMES;
export const isTheme = (value: unknown): value is Theme =>
  typeof value === "string" && Object.hasOwn(THEMES, value);
