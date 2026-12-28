import { z } from "zod";
import { CURRENCIES, type Currency } from "./currencies";
import { addMonths, isValidDate } from "./dates";
import { parseDecimal, parseMoney, toBRLCents } from "./money";

export const CATEGORIES = {
  passagem: "Passagem",
  hospedagem: "Hospedagem",
  alimentacao: "Alimentação",
  transporte_local: "Transporte local",
  passeios: "Passeios",
  compras: "Compras",
  seguro: "Seguro",
  documentos: "Documentos",
  outros: "Outros",
} as const;

export const PAYMENT_METHODS = {
  credito: "Cartão de crédito",
  debito: "Cartão de débito",
  pix: "Pix",
  dinheiro: "Dinheiro",
  boleto: "Boleto",
  outro: "Outro",
} as const;

export type Category = keyof typeof CATEGORIES;
export type PaymentMethod = keyof typeof PAYMENT_METHODS;
export const CATEGORY_KEYS = Object.keys(CATEGORIES) as [Category, ...Category[]];

export const MAX_INSTALLMENTS = 48;

/** Regra 3: divide em parcelas iguais e põe a diferença de arredondamento na última. */
export function splitInstallments(totalCents: number, count: number, firstDue: string) {
  const each = Math.trunc(totalCents / count) || 0;
  return Array.from({ length: count }, (_, index) => ({
    number: index + 1,
    due_date: addMonths(firstDue, index),
    amount_cents: index === count - 1 ? totalCents - each * (count - 1) : each,
  }));
}

export type Installment = { due_date: string; amount_cents: number; paid_on: string | null };

/** Regra 4: vencida é a parcela não paga com vencimento anterior a hoje. */
export function installmentState(installment: Installment, today: string): "paga" | "vencida" | "a_pagar" {
  if (installment.paid_on) return "paga";
  return installment.due_date < today ? "vencida" : "a_pagar";
}

/** Totais: o comprometido soma todas as despesas, pagas ou não; o resto vem das parcelas. */
export function summarize(expenses: { total_cents: number; installments: Installment[] }[], today: string) {
  const total = { committed: 0, paid: 0, open: 0, overdue: 0 };
  for (const expense of expenses) {
    total.committed += expense.total_cents;
    for (const installment of expense.installments) {
      const state = installmentState(installment, today);
      if (state === "paga") total.paid += installment.amount_cents;
      else total.open += installment.amount_cents;
      if (state === "vencida") total.overdue += installment.amount_cents;
    }
  }
  return total;
}

/** Soma por chave, do maior para o menor. */
export function sumBy<T extends { total_cents: number }>(items: T[], key: (item: T) => string): [string, number][] {
  const sums = new Map<string, number>();
  for (const item of items) sums.set(key(item), (sums.get(key(item)) ?? 0) + item.total_cents);
  return [...sums].sort((a, b) => b[1] - a[1]);
}

/** Regra 5: "alerta" a partir de 80% do orçamento e "estourou" acima de 100%. */
export function budgetLevel(spent: number, budget: number | null | undefined): "ok" | "alerta" | "estourou" | null {
  if (budget == null) return null;
  if (spent > budget) return "estourou";
  return spent > 0 && spent * 100 >= budget * 80 ? "alerta" : "ok";
}

/** Percentual inteiro, para baixo: só mostra 100% quando chegou de fato. */
export const percentOf = (part: number, whole: number) => (whole > 0 ? Math.floor((part * 100) / whole) : 0);

/** Viagem sugerida no lançamento rápido: a em andamento, senão a próxima, senão a última. */
export function suggestTrip<T extends { start_date: string; end_date: string; status: string }>(
  trips: T[],
  today: string,
): T | undefined {
  const byStart = trips
    .filter((trip) => trip.status !== "cancelada")
    .sort((a, b) => (a.start_date < b.start_date ? -1 : 1));
  return (
    byStart.findLast((trip) => trip.start_date <= today && trip.end_date >= today) ??
    byStart.find((trip) => trip.start_date > today) ??
    byStart.at(-1)
  );
}

const date = (message: string) => z.string().refine(isValidDate, message);

export const iofSchema = z.string().transform((text, ctx) => {
  const iof = text.trim() ? parseDecimal(text, 4) : "0";
  if (iof === null || Number(iof) > 100) {
    ctx.addIssue({ code: "custom", message: "Digite um percentual como 3,5." });
    return z.NEVER;
  }
  return iof;
});

export const currencySchema = z.enum(Object.keys(CURRENCIES) as [Currency, ...Currency[]], "Escolha a moeda.");

export const expenseSchema = z
  .object({
    trip_id: z.uuid("Escolha a viagem."),
    description: z.string().trim().max(200, "Use até 200 caracteres."),
    category: z.enum(CATEGORY_KEYS, "Escolha a categoria."),
    date: date("Informe a data."),
    amount: z.string(),
    refund: z.string(),
    currency: currencySchema,
    rate: z.string(),
    iof: z.string(),
    payment_method: z.enum(
      Object.keys(PAYMENT_METHODS) as [PaymentMethod, ...PaymentMethod[]],
      "Escolha a forma de pagamento.",
    ),
    booking: z.string().regex(/^((transport|lodging|activity):[0-9a-f-]{36})?$/, "Escolha uma reserva da lista."),
    installments: z.string().regex(/^\d{1,2}$/, `Use de 1 a ${MAX_INSTALLMENTS}.`),
    // Vazio: vence na data da despesa.
    first_due: z.string().refine((value) => !value || isValidDate(value), "Data inválida."),
    first_paid: z.string(),
    notes: z.string().trim().max(5000, "Use até 5.000 caracteres."),
  })
  .transform((value, ctx) => {
    const fail = (path: string, message: string) => {
      ctx.addIssue({ code: "custom", path: [path], message });
      return null;
    };
    const { currency } = value;
    const isBRL = currency === "BRL";
    const amount = parseMoney(value.amount, currency) || fail("amount", "Digite um valor maior que zero, como 45,90.");
    const rate = isBRL ? "1" : parseDecimal(value.rate, 8);
    if (!rate || !Number(rate)) fail("rate", "Digite a cotação, como 5,43.");
    const iof = isBRL ? { success: true as const, data: "0" } : iofSchema.safeParse(value.iof);
    if (!iof.success) fail("iof", iof.error.issues[0].message);
    const count = Number(value.installments);
    if (count < 1 || count > MAX_INSTALLMENTS) fail("installments", `Use de 1 a ${MAX_INSTALLMENTS}.`);
    if (ctx.issues.length || !amount || !rate || !iof.success) return z.NEVER;

    const amount_minor = value.refund ? -amount : amount;
    const total_cents = toBRLCents(amount_minor, currency, rate, iof.data);
    if (total_cents === null) {
      fail("amount", "O valor em reais ficou grande demais. Confira a cotação.");
      return z.NEVER;
    }
    const [kind, bookingId] = value.booking.split(":");
    return {
      expense: {
        trip_id: value.trip_id,
        // No lançamento rápido, a descrição pode ficar vazia.
        description: value.description || CATEGORIES[value.category],
        category: value.category,
        date: value.date,
        amount_minor,
        currency,
        exchange_rate: rate,
        iof_percent: iof.data,
        total_cents,
        payment_method: value.payment_method,
        transport_id: kind === "transport" ? bookingId : null,
        lodging_id: kind === "lodging" ? bookingId : null,
        activity_id: kind === "activity" ? bookingId : null,
        notes: value.notes,
      },
      installments: splitInstallments(total_cents, count, value.first_due || value.date),
      firstPaid: Boolean(value.first_paid),
    };
  });

