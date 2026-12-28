import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, Input, Select, SubmitButton } from "@/components/form";
import { formatDate } from "@/lib/rules/dates";
import { CATEGORIES, PAYMENT_METHODS, suggestTrip, type PaymentMethod } from "@/lib/rules/finance";
import { getToday } from "@/lib/supabase/server";
import { saveExpense } from "../financeiro/actions";
import { getExpenseDefaults } from "../financeiro/data";
import { MoneyFields } from "../financeiro/money-fields";
import { listTrips } from "../viagens/data";

export const metadata: Metadata = { title: "Lançar despesa" };

export default async function QuickExpensePage() {
  const [trips, defaults, today] = await Promise.all([listTrips(), getExpenseDefaults(), getToday()]);
  const trip = suggestTrip(trips, today);

  if (!trip) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Lançar despesa</h1>
        <p className="text-soft">Cadastre uma viagem antes de lançar despesas.</p>
        <Link href="/viagens/nova" className="btn btn-primary">
          Nova viagem
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-md space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Lançar despesa</h1>
        <p className="text-soft wrap-anywhere">{trip.name}</p>
      </div>
      <ActionForm action={saveExpense.bind(null, null)} className="space-y-5">
        <MoneyFields currency={defaults.currency} iof={defaults.iof} rates={defaults.rates} autoFocus />
        <Select label="Categoria" name="category" options={CATEGORIES} defaultValue="alimentacao" />
        <Input label="Descrição" name="description" placeholder="Opcional" maxLength={200} autoComplete="off" />
        <input type="hidden" name="installments" value="1" />
        <SubmitButton className="w-full">Salvar despesa</SubmitButton>
        <details className="panel px-4 py-3">
          <summary className="min-h-11 content-center">
            {formatDate(today)}, {PAYMENT_METHODS[defaults.paymentMethod as PaymentMethod]}, já paga.{" "}
            <span className="text-accent underline">Alterar</span>
          </summary>
          <div className="space-y-5 pt-4 pb-2">
            <Select
              label="Viagem"
              name="trip_id"
              options={Object.fromEntries(trips.map(({ id, name }) => [id, name]))}
              defaultValue={trip.id}
            />
            <Input label="Data" name="date" type="date" defaultValue={today} />
            <Select
              label="Forma de pagamento"
              name="payment_method"
              options={PAYMENT_METHODS}
              defaultValue={defaults.paymentMethod}
            />
            <label className="flex min-h-11 items-center gap-3">
              <input type="checkbox" name="first_paid" defaultChecked className="size-5 accent-accent" />
              Já paga
            </label>
          </div>
        </details>
      </ActionForm>
    </div>
  );
}
