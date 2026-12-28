import type { Category, PaymentMethod } from "./finance";
import { CATEGORIES, PAYMENT_METHODS, summarize, type Installment } from "./finance";
import { formatDate } from "./dates";
import { formatDecimal, formatMinor } from "./money";

type ExpenseRow = {
  trip_id: string;
  description: string;
  category: string;
  date: string;
  amount_minor: number;
  currency: string;
  exchange_rate: string;
  iof_percent: string;
  total_cents: number;
  payment_method: string;
  notes: string;
  installments: Installment[];
};

const HEADER = [
  "Viagem", "Data", "Descrição", "Categoria", "Valor original", "Moeda", "Cotação", "IOF (%)",
  "Total (R$)", "Pago (R$)", "A pagar (R$)", "Parcelas", "Forma de pagamento", "Notas",
];

/** Texto livre: uma planilha executaria o que começa com = + - @, então recebe um apóstrofo. */
const safe = (text: string) => (/^\s*[=+\-@]|^[\t\r]/.test(text) ? `'${text}` : text);
const quote = (cell: string) => (/[;"\r\n]/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell);
/** Sem ponto de milhar, para a planilha reconhecer como número. */
const amount = (minor: number, currency = "BRL") => formatMinor(minor, currency).replaceAll(".", "");

/** Despesas em CSV no formato do Excel e do Google Planilhas em português: ponto e vírgula e vírgula decimal. */
export function expensesCsv(expenses: ExpenseRow[], tripName: (id: string) => string): string {
  const rows = expenses.map((expense) => {
    const { paid, open } = summarize([expense], expense.date);
    return [
      safe(tripName(expense.trip_id)),
      formatDate(expense.date),
      safe(expense.description),
      CATEGORIES[expense.category as Category],
      amount(expense.amount_minor, expense.currency),
      expense.currency,
      formatDecimal(expense.exchange_rate),
      formatDecimal(expense.iof_percent),
      amount(expense.total_cents),
      amount(paid),
      amount(open),
      String(expense.installments.length),
      PAYMENT_METHODS[expense.payment_method as PaymentMethod],
      safe(expense.notes),
    ];
  });
  // O sinal no começo (BOM) faz o Excel reconhecer os acentos.
  return "\uFEFF" + [HEADER, ...rows].map((row) => row.map(quote).join(";") + "\r\n").join("");
}
