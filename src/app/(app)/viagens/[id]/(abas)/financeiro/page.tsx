import type { Metadata } from "next";
import Link from "next/link";
import { formatDate, tripDays } from "@/lib/rules/dates";
import {
  CATEGORIES,
  CATEGORY_KEYS,
  PAYMENT_METHODS,
  summarize,
  sumBy,
  type Category,
  type PaymentMethod,
} from "@/lib/rules/finance";
import { divideCents, formatBRL, formatDecimal, formatMoney } from "@/lib/rules/money";
import { getToday } from "@/lib/supabase/server";
import { getCategoryBudgets, listExpenses, type Expense } from "../../../../financeiro/data";
import { BudgetRow, InstallmentRow, Totals } from "../../../../financeiro/parts";
import { getBookings, getTrip } from "../../../data";

export const metadata: Metadata = { title: "Financeiro da viagem" };

export default async function TripFinancePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [trip, expenses, budgets, bookings, today] = await Promise.all([
    getTrip(id),
    listExpenses(id),
    getCategoryBudgets(id),
    getBookings(id),
    getToday(),
  ]);
  const totals = summarize(expenses, today);
  const spent = new Map(sumBy(expenses, (expense) => expense.category));
  const categories = CATEGORY_KEYS.filter((key) => spent.has(key) || budgets.has(key));
  const budgetSum = [...budgets.values()].reduce((sum, cents) => sum + cents, 0);
  const people = trip.travelers.length;

  const bookingName = (expense: Expense) => {
    const transport = bookings.transports.find((item) => item.id === expense.transport_id);
    if (transport) return `${transport.origin} a ${transport.destination}`;
    return (
      bookings.lodgings.find((item) => item.id === expense.lodging_id)?.name ??
      bookings.activities.find((item) => item.id === expense.activity_id)?.title
    );
  };

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <Totals
          items={[
            ["Comprometido", formatBRL(totals.committed)],
            ["Pago", formatBRL(totals.paid)],
            ["A pagar", formatBRL(totals.open)],
            ["Vencido", formatBRL(totals.overdue), totals.overdue > 0 ? "text-danger" : undefined],
          ]}
        />
        {expenses.length > 0 && (
          <p className="text-soft tabular-nums">
            {formatBRL(divideCents(totals.committed, tripDays(trip.start_date, trip.end_date)))} por dia
            {people > 0 && `, ${formatBRL(divideCents(totals.committed, people))} por viajante`}
          </p>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Orçamento</h2>
          <Link href={`/viagens/${id}/orcamento`} className="btn">
            Definir por categoria
          </Link>
        </div>
        {trip.budget_cents !== null && budgetSum > trip.budget_cents && (
          <p className="rounded-lg bg-warm-wash px-4 py-3 text-warm">
            As categorias somam {formatBRL(budgetSum)}, acima do orçamento total de {formatBRL(trip.budget_cents)}.
          </p>
        )}
        <div className="panel divide-y divide-line px-5">
          <BudgetRow label="Total" spent={totals.committed} budget={trip.budget_cents} />
          {categories.map((key) => (
            <BudgetRow key={key} label={CATEGORIES[key]} spent={spent.get(key) ?? 0} budget={budgets.get(key)} />
          ))}
        </div>
        {trip.budget_cents === null && (
          <p className="text-sm text-soft">
            Sem orçamento total.{" "}
            <Link href={`/viagens/${id}/editar`} className="text-accent underline">
              Definir na viagem
            </Link>
          </p>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Despesas</h2>
          <Link href={`/viagens/${id}/despesas/novo`} className="btn">
            Nova despesa
          </Link>
        </div>
        {!expenses.length && <p className="text-soft">Nenhuma despesa registrada.</p>}
        <ul className="space-y-4">
          {expenses.map((expense) => (
            <ExpenseCard key={expense.id} expense={expense} today={today} booking={bookingName(expense)} />
          ))}
        </ul>
      </section>
    </div>
  );
}

function ExpenseCard({ expense, today, booking }: { expense: Expense; today: string; booking?: string }) {
  const { installments } = expense;
  const iof = formatDecimal(expense.iof_percent);
  const rows = (
    <ul className="divide-y divide-line">
      {installments.map((installment) => (
        <InstallmentRow
          key={installment.id}
          installment={installment}
          today={today}
          name={`${expense.description}, parcela ${installment.number}`}
        />
      ))}
    </ul>
  );
  const paid = installments.filter((installment) => installment.paid_on).length;
  return (
    <li className="panel space-y-2 px-5 pt-5 pb-3">
      <div className="flex justify-between gap-4">
        <h3 className="min-w-0 font-medium wrap-anywhere">{expense.description}</h3>
        <p className="shrink-0 font-semibold tabular-nums">{formatBRL(expense.total_cents)}</p>
      </div>
      <p className="text-sm text-soft tabular-nums">
        {formatDate(expense.date)}, {CATEGORIES[expense.category as Category]},{" "}
        {PAYMENT_METHODS[expense.payment_method as PaymentMethod]}
        {expense.total_cents < 0 && ", reembolso"}
      </p>
      {expense.currency !== "BRL" && (
        <p className="text-sm text-soft tabular-nums">
          {formatMoney(expense.amount_minor, expense.currency)}, cotação {formatDecimal(expense.exchange_rate)}
          {iof !== "0" && `, IOF ${iof}%`}
        </p>
      )}
      {booking && <p className="text-sm text-soft wrap-anywhere">Reserva: {booking}</p>}
      {expense.notes && <p className="text-sm wrap-anywhere whitespace-pre-wrap">{expense.notes}</p>}
      {installments.length === 1 ? (
        rows
      ) : (
        <details>
          <summary className="min-h-11 content-center text-accent">
            {installments.length} parcelas, {paid === 1 ? "1 paga" : `${paid} pagas`}
          </summary>
          {rows}
        </details>
      )}
      <Link href={`/viagens/${expense.trip_id}/despesas/${expense.id}`} className="inline-block py-1 text-accent underline">
        Editar despesa
      </Link>
    </li>
  );
}
