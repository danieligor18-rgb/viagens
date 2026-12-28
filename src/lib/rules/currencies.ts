/** Moedas oferecidas nos formulários, com nome em português. */
export const CURRENCIES = {
  BRL: "Real",
  USD: "Dólar americano",
  EUR: "Euro",
  GBP: "Libra esterlina",
  ARS: "Peso argentino",
  CLP: "Peso chileno",
  UYU: "Peso uruguaio",
  PYG: "Guarani paraguaio",
  BOB: "Boliviano",
  PEN: "Sol peruano",
  COP: "Peso colombiano",
  MXN: "Peso mexicano",
  DOP: "Peso dominicano",
  CRC: "Colón costarriquenho",
  CAD: "Dólar canadense",
  JPY: "Iene",
  KRW: "Won sul-coreano",
  CNY: "Yuan",
  HKD: "Dólar de Hong Kong",
  TWD: "Dólar de Taiwan",
  THB: "Baht tailandês",
  VND: "Dong vietnamita",
  IDR: "Rupia indonésia",
  SGD: "Dólar de Singapura",
  MYR: "Ringgit",
  PHP: "Peso filipino",
  INR: "Rupia indiana",
  AED: "Dirham dos Emirados",
  QAR: "Rial do Catar",
  SAR: "Rial saudita",
  KWD: "Dinar do Kuwait",
  JOD: "Dinar jordaniano",
  ILS: "Shekel",
  TRY: "Lira turca",
  EGP: "Libra egípcia",
  MAD: "Dirham marroquino",
  TND: "Dinar tunisiano",
  ZAR: "Rand",
  CHF: "Franco suíço",
  SEK: "Coroa sueca",
  NOK: "Coroa norueguesa",
  DKK: "Coroa dinamarquesa",
  ISK: "Coroa islandesa",
  PLN: "Zloty",
  CZK: "Coroa tcheca",
  HUF: "Forint",
  RON: "Leu romeno",
  AUD: "Dólar australiano",
  NZD: "Dólar neozelandês",
} as const;

export type Currency = keyof typeof CURRENCIES;

export const isCurrency = (value: unknown): value is Currency =>
  typeof value === "string" && Object.hasOwn(CURRENCIES, value);

// Tabela fixa: o valor salvo depende dela, então não pode variar com o navegador.
const DECIMALS: Partial<Record<string, number>> = {
  CLP: 0, PYG: 0, JPY: 0, KRW: 0, VND: 0, ISK: 0,
  KWD: 3, JOD: 3, TND: 3,
};

/** Casas decimais da moeda: 2 para o real, 0 para o iene. */
export const currencyDecimals = (currency: string) => DECIMALS[currency] ?? 2;

/** { USD: "USD, Dólar americano" }, para listas de escolha. */
export const currencyOptions = Object.fromEntries(
  Object.entries(CURRENCIES).map(([code, name]) => [code, `${code}, ${name}`]),
);
