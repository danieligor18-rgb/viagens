import "server-only";
import { cache } from "react";
import { requireUser } from "@/lib/supabase/server";

const PAGE = 1000;

/** Despesas com parcelas, da mais recente para a mais antiga. Sem viagem, traz todas. */
export const listExpenses = cache(async (tripId?: string) => {
  const { supabase } = await requireUser();
  const load = async (from: number) => {
    let query = supabase
      .from("expenses")
      .select(
        "id, trip_id, description, category, date, amount_minor, currency, exchange_rate::text, iof_percent::text, total_cents, payment_method, transport_id, lodging_id, activity_id, notes, installments(id, number, due_date, amount_cents, paid_on)",
      )
      .order("date", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id")
      .order("number", { referencedTable: "installments" })
      .range(from, from + PAGE - 1);
    if (tripId) query = query.eq("trip_id", tripId);
    const { data, error } = await query;
    if (error) throw error;
    return data;
  };
  // A API devolve no máximo 1.000 linhas por vez.
  const all = await load(0);
  for (let page = all; page.length === PAGE; ) {
    page = await load(all.length);
    all.push(...page);
  }
  return all;
});

export type Expense = Awaited<ReturnType<typeof listExpenses>>[number];

/** Sugestões para uma despesa nova: ajustes, última cotação por moeda e última forma de pagamento. */
export async function getExpenseDefaults() {
  const { supabase } = await requireUser();
  const [profile, recent] = await Promise.all([
    supabase.from("profiles").select("default_currency, default_iof_percent::text").maybeSingle(),
    supabase
      .from("expenses")
      .select("currency, exchange_rate::text, payment_method")
      .order("created_at", { ascending: false })
      .limit(500),
  ]);
  const error = profile.error ?? recent.error;
  if (error) throw error;
  const rates: Record<string, string> = {};
  for (const { currency, exchange_rate } of recent.data!) rates[currency] ??= exchange_rate;
  return {
    currency: profile.data?.default_currency ?? "BRL",
    iof: profile.data?.default_iof_percent ?? "0",
    paymentMethod: recent.data![0]?.payment_method ?? "credito",
    rates,
  };
}

export async function getCategoryBudgets(tripId: string) {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("category_budgets").select("category, amount_cents").eq("trip_id", tripId);
  if (error) throw error;
  return new Map(data.map((budget) => [budget.category, budget.amount_cents]));
}
