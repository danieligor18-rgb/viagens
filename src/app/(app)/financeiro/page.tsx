import type { Metadata } from "next";
import Link from "next/link";
import { formatDate, formatMonth, tripDays } from "@/lib/rules/dates";
import { CATEGORIES, installmentState, summarize, sumBy, type Category } from "@/lib/rules/finance";
import { divideCents, formatBRL } from "@/lib/rules/money";
import { getToday } from "@/lib/supabase/server";
import { listTravelers, listTrips } from "../viagens/data";
import { listExpenses } from "./data";
import { InstallmentRow, Ranking, Totals } from "./parts";

export const metadata: Metadata = { title: "Financeiro" };

export default async function FinancePage({ searchParams }: PageProps<"/financeiro">) {
  const [{ ano }, expenses, trips, travelers, today] = await Promise.all([
    searchParams,
    listExpenses(),
    listTrips(),
    listTravelers(),
    getToday(),
  ]);
  const byYear = sumBy(expenses, (expense) => expense.date.slice(0, 4)).sort((a, b) => b[0].localeCompare(a[0]));
  const year = byYear.some(([value]) => value === ano) ? String(ano) : "";
  const shown = year ? expenses.filter((expense) => expense.date.startsWith(year)) : expenses;
  const totals = summarize(shown, today);
  const tripById = new Map(trips.map((trip) => [trip.id, trip]));

  const open = expenses
    .flatMap((expense) => expense.installments.filter((i) => !i.paid_on).map((installment) => ({ expense, installment })))
    .sort((a, b) => a.installment.due_date.localeCompare(b.installment.due_date));
  const calendar = Map.groupBy(open, ({ installment }) =>
    installmentState(installment, today) === "vencida" ? "Vencidas" : formatMonth(installment.due_date.slice(0, 7)),
  );

  const travelerCount = (tripId: string) => travelers.filter((t) => t.trips.some((trip) => trip.id === tripId)).length;
  const costs = sumBy(expenses, (expense) => expense.trip_id);
  const tripLink = (id: string) => {
    const trip = tripById.get(id);
    return (
      <>
        <Link href={`/viagens/${id}/financeiro`} className="text-accent underline">
          {trip?.name}
        </Link>
        {trip?.status === "cancelada" && <span className="text-sm text-danger"> (cancelada)</span>}
      </>
    );
  };

  if (!expenses.length) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Financeiro</h1>
        <p className="text-soft">Nenhuma despesa registrada.</p>
        <Link href="/lancar" className="btn btn-primary">
          Lançar despesa
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Financeiro</h1>
        <nav aria-label="Ano" className="flex flex-wrap gap-2">
          {["", ...byYear.map(([value]) => value)].map((value) => (
            <Link
              key={value}
              href={value ? `/financeiro?ano=${value}` : "/financeiro"}
              aria-current={value === year ? "page" : undefined}
              className={`btn ${value === year ? "btn-primary" : ""}`}
            >
              {value || "Todos os anos"}
            </Link>
          ))}
        </nav>
        <Totals
          items={[
            ["Total", formatBRL(totals.committed)],
            ["Pago", formatBRL(totals.paid)],
            ["A pagar", formatBRL(totals.open)],
            ["Vencido", formatBRL(totals.overdue), totals.overdue > 0 ? "text-danger" : undefined],
          ]}
        />
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Parcelas a pagar</h2>
        {year && open.length > 0 && <p className="text-sm text-soft">De todos os anos.</p>}
        {!open.length && <p className="text-soft">Tudo pago.</p>}
        {[...calendar].map(([month, items]) => (
          <div key={month}>
            <h3 className="flex justify-between gap-4 py-2 font-medium tabular-nums">
              <span className={month === "Vencidas" ? "text-danger" : "first-letter:uppercase"}>{month}</span>
              <span>{formatBRL(items.reduce((sum, item) => sum + item.installment.amount_cents, 0))}</span>
            </h3>
            <ul className="panel divide-y divide-line px-5">
              {items.map(({ expense, installment }) => (
                <InstallmentRow
                  key={installment.id}
                  installment={installment}
                  today={today}
                  name={`${expense.description}, parcela ${installment.number}`}
                >
                  <p className="font-medium wrap-anywhere">
                    {expense.description}
                    {expense.installments.length > 1 && ` (${installment.number} de ${expense.installments.length})`}
                  </p>
                  <p className="text-sm text-soft wrap-anywhere">{tripById.get(expense.trip_id)?.name}</p>
                </InstallmentRow>
              ))}
            </ul>
          </div>
        ))}
      </section>

      {!year && byYear.length > 1 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Por ano</h2>
          <Ranking rows={byYear.map(([value, cents]) => ({ key: value, label: value, cents }))} />
        </section>
      )}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Por viagem</h2>
        <Ranking rows={sumBy(shown, (e) => e.trip_id).map(([id, cents]) => ({ key: id, label: tripLink(id), cents }))} />
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Por categoria</h2>
        <Ranking
          rows={sumBy(shown, (e) => e.category).map(([key, cents]) => ({ key, label: CATEGORIES[key as Category], cents }))}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Custo por dia e por viajante</h2>
        <p className="text-sm text-soft">Total de cada viagem, em todos os anos.</p>
        <ul className="panel divide-y divide-line px-5">
          {costs.map(([id, cents]) => {
            const trip = tripById.get(id)!;
            const people = travelerCount(id);
            return (
              <li key={id} className="space-y-1 py-3 tabular-nums">
                <p className="wrap-anywhere">{tripLink(id)}</p>
                <p className="text-sm text-soft">
                  {formatDate(trip.start_date)} a {formatDate(trip.end_date)}
                </p>
                <p>
                  {formatBRL(divideCents(cents, tripDays(trip.start_date, trip.end_date)))} por dia
                  {people > 0 && `, ${formatBRL(divideCents(cents, people))} por viajante`}
                </p>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
