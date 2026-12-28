import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmDelete } from "@/components/confirm-delete";
import { ActionForm, Input, Select, SubmitButton, Textarea } from "@/components/form";
import { formatDate } from "@/lib/rules/dates";
import { CATEGORIES, MAX_INSTALLMENTS, PAYMENT_METHODS } from "@/lib/rules/finance";
import { formatMinor } from "@/lib/rules/money";
import { plural } from "@/lib/rules/text";
import { getToday } from "@/lib/supabase/server";
import { deleteExpense, saveExpense, savePaidOn } from "../../../../financeiro/actions";
import { getExpenseDefaults, listExpenses } from "../../../../financeiro/data";
import { MoneyFields } from "../../../../financeiro/money-fields";
import { findItem, getBookings, getTrip } from "../../../data";

export const metadata: Metadata = { title: "Despesa" };

export default async function ExpensePage({ params }: PageProps<"/viagens/[id]/despesas/[item]">) {
  const { id, item } = await params;
  const [trip, expenses, bookings, defaults, today] = await Promise.all([
    getTrip(id),
    listExpenses(id),
    getBookings(id),
    getExpenseDefaults(),
    getToday(),
  ]);
  const expense = findItem(expenses, item);
  const booking = expense
    ? ((expense.transport_id && `transport:${expense.transport_id}`) ??
      (expense.lodging_id && `lodging:${expense.lodging_id}`) ??
      (expense.activity_id && `activity:${expense.activity_id}`) ??
      "")
    : "";
  const options = {
    "": "Nenhuma",
    ...Object.fromEntries([
      ...bookings.transports.map((t) => [`transport:${t.id}`, `${t.origin} a ${t.destination}`]),
      ...bookings.lodgings.map((l) => [`lodging:${l.id}`, l.name]),
      ...bookings.activities.map((a) => [`activity:${a.id}`, a.title]),
    ]),
  };
  const count = expense?.installments.length ?? 1;

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">{expense ? "Editar despesa" : "Nova despesa"}</h1>
        <p className="text-soft wrap-anywhere">{trip.name}</p>
      </div>
      <ActionForm action={saveExpense.bind(null, expense?.id ?? null)} className="space-y-5">
        <input type="hidden" name="trip_id" value={id} />
        <MoneyFields
          amount={expense && formatMinor(Math.abs(expense.amount_minor), expense.currency)}
          currency={expense?.currency ?? defaults.currency}
          rate={expense && expense.currency !== "BRL" ? expense.exchange_rate : undefined}
          iof={expense && expense.currency !== "BRL" ? expense.iof_percent : defaults.iof}
          rates={defaults.rates}
        />
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            name="refund"
            defaultChecked={expense && expense.amount_minor < 0}
            className="size-5 accent-accent"
          />
          É um reembolso (diminui o total gasto)
        </label>
        <Input label="Descrição" name="description" defaultValue={expense?.description} maxLength={200} autoComplete="off" />
        <div className="grid gap-5 sm:grid-cols-2">
          <Select label="Categoria" name="category" options={CATEGORIES} defaultValue={expense?.category ?? "passagem"} />
          <Input label="Data" name="date" type="date" defaultValue={expense?.date ?? today} />
          <Select
            label="Forma de pagamento"
            name="payment_method"
            options={PAYMENT_METHODS}
            defaultValue={expense?.payment_method ?? defaults.paymentMethod}
          />
          <Select label="Reserva relacionada" name="booking" options={options} defaultValue={booking} />
          <Input
            label="Número de parcelas"
            name="installments"
            type="number"
            min={1}
            max={MAX_INSTALLMENTS}
            inputMode="numeric"
            defaultValue={count}
          />
          <Input
            label="Primeiro vencimento"
            name="first_due"
            type="date"
            defaultValue={expense?.installments[0].due_date}
            hint="Vazio: vence na data da despesa"
          />
        </div>
        {!expense && (
          <label className="flex min-h-11 items-center gap-3">
            <input type="checkbox" name="first_paid" className="size-5 accent-accent" />
            Primeira parcela já paga
          </label>
        )}
        <Textarea label="Notas" name="notes" defaultValue={expense?.notes} maxLength={5000} />
        {expense?.installments.some((i) => i.paid_on) && (
          <p className="text-sm text-soft">Mudar o valor ou o número de parcelas recalcula todas, inclusive as já pagas.</p>
        )}
        <div className="flex gap-3">
          <SubmitButton>Salvar despesa</SubmitButton>
          <Link href={`/viagens/${id}/financeiro`} className="btn">
            Cancelar
          </Link>
        </div>
      </ActionForm>

      {expense && (
        <>
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Datas de pagamento</h2>
            <p className="text-sm text-soft">Deixe vazio se ainda não foi paga.</p>
            <ul className="space-y-3">
              {expense.installments.map((installment) => (
                <li key={installment.id}>
                  <ActionForm action={savePaidOn.bind(null, installment.id)}>
                    <input type="hidden" name="feedback" value="Pagamento salvo." />
                    <div className="flex flex-wrap items-center gap-3 tabular-nums">
                      <span className="w-full sm:w-64">
                        {installment.number} de {count}, vence em {formatDate(installment.due_date)}
                      </span>
                      <input
                        key={installment.paid_on}
                        type="date"
                        name="paid_on"
                        aria-label={`Pagamento da parcela ${installment.number}`}
                        defaultValue={installment.paid_on ?? ""}
                        className="control w-auto!"
                      />
                      <SubmitButton plain ariaLabel={`Salvar pagamento da parcela ${installment.number}`}>
                        Salvar
                      </SubmitButton>
                    </div>
                  </ActionForm>
                </li>
              ))}
            </ul>
          </section>
          <ConfirmDelete
            title={`Excluir “${expense.description}”?`}
            action={deleteExpense.bind(null, id, expense.id)}
            label="Excluir despesa"
          >
            <p>
              Serão apagados a despesa, {plural(count, "parcela", "parcelas")} e os pagamentos registrados. Não é possível
              desfazer.
            </p>
          </ConfirmDelete>
        </>
      )}
    </div>
  );
}
