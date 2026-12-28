import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, Input, SubmitButton } from "@/components/form";
import { CATEGORIES, CATEGORY_KEYS } from "@/lib/rules/finance";
import { formatBRL, formatCents } from "@/lib/rules/money";
import { saveBudgets } from "../../../financeiro/actions";
import { getCategoryBudgets } from "../../../financeiro/data";
import { getTrip } from "../../data";

export const metadata: Metadata = { title: "Orçamento por categoria" };

export default async function BudgetPage({ params }: PageProps<"/viagens/[id]/orcamento">) {
  const { id } = await params;
  const [trip, budgets] = await Promise.all([getTrip(id), getCategoryBudgets(id)]);
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Orçamento por categoria</h1>
        <p className="text-soft wrap-anywhere">
          {trip.name}. {trip.budget_cents === null ? "Sem orçamento total." : `Total: ${formatBRL(trip.budget_cents)}.`}
        </p>
      </div>
      <p>Valores em reais. Deixe vazio o que não quiser controlar.</p>
      <ActionForm action={saveBudgets.bind(null, id)} className="space-y-5">
        <div className="grid grid-cols-2 gap-5">
          {CATEGORY_KEYS.map((key) => (
            <Input
              key={key}
              label={CATEGORIES[key]}
              name={key}
              inputMode="decimal"
              autoComplete="off"
              defaultValue={budgets.has(key) ? formatCents(budgets.get(key)!) : ""}
            />
          ))}
        </div>
        <div className="flex gap-3">
          <SubmitButton>Salvar orçamento</SubmitButton>
          <Link href={`/viagens/${id}/financeiro`} className="btn">
            Cancelar
          </Link>
        </div>
      </ActionForm>
    </div>
  );
}
