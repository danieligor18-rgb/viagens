"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fieldErrors, SAVE_ERROR, text, type FormState } from "@/lib/form";
import { isValidDate } from "@/lib/rules/dates";
import { CATEGORY_KEYS, expenseSchema } from "@/lib/rules/finance";
import { parseBRL } from "@/lib/rules/money";
import { getToday, requireUser } from "@/lib/supabase/server";

const isId = (id: string) => z.uuid().safeParse(id).success;

export async function saveExpense(id: string | null, _: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  if (id !== null && !isId(id)) return { error: SAVE_ERROR };
  const parsed = expenseSchema.safeParse(
    Object.fromEntries(Object.keys(expenseSchema.in.shape).map((field) => [field, text(form, field)])),
  );
  if (!parsed.success) return { fields: fieldErrors(parsed.error.issues) };

  const { expense, installments, firstPaid } = parsed.data;
  const today = await getToday();
  const { error } = await supabase.rpc("save_expense", {
    p_expense: expense,
    p_installments: installments,
    ...(id && { p_id: id }),
    ...(firstPaid && { p_first_paid_on: expense.date < today ? expense.date : today }),
  });
  if (error?.code === "P0002") return { error: "Esta despesa não existe mais." };
  if (error?.code === "23503") return { error: "A viagem ou a reserva escolhida não existe mais." };
  if (error) return { error: SAVE_ERROR };
  revalidatePath("/", "layout");
  redirect(`/viagens/${expense.trip_id}/financeiro`);
}

export async function deleteExpense(tripId: string, id: string): Promise<FormState> {
  const { supabase } = await requireUser();
  if (!isId(tripId) || !isId(id)) return { error: "Despesa inválida." };
  const { error } = await supabase.from("expenses").delete().eq("id", id);
  if (error) return { error: "Não foi possível excluir. Tente de novo." };
  revalidatePath("/", "layout");
  redirect(`/viagens/${tripId}/financeiro`);
}

/** Registra ou limpa (campo vazio) a data de pagamento de uma parcela. */
export async function savePaidOn(id: string, _: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const paidOn = text(form, "paid_on");
  if (!isId(id) || (paidOn && !isValidDate(paidOn))) return { error: "Data inválida." };
  const { data, error } = await supabase
    .from("installments")
    .update({ paid_on: paidOn || null })
    .eq("id", id)
    .select("id");
  if (error) return { error: SAVE_ERROR };
  if (!data.length) return { error: "Esta parcela não existe mais." };
  revalidatePath("/", "layout");
  return { ok: text(form, "feedback") };
}

export async function saveBudgets(tripId: string, _: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  if (!isId(tripId)) return { error: SAVE_ERROR };
  const fields: Record<string, string> = {};
  const budgets: { category: string; amount_cents: number }[] = [];
  for (const category of CATEGORY_KEYS) {
    const value = text(form, category).trim();
    if (!value) continue;
    const cents = parseBRL(value);
    if (cents === null) fields[category] = "Digite um valor como 1.500,00.";
    else budgets.push({ category, amount_cents: cents });
  }
  if (Object.keys(fields).length) return { fields };
  const { error } = await supabase.rpc("save_category_budgets", { p_trip_id: tripId, p_budgets: budgets });
  if (error?.code === "23503") return { error: "Esta viagem não existe mais." };
  if (error) return { error: SAVE_ERROR };
  revalidatePath("/", "layout");
  redirect(`/viagens/${tripId}/financeiro`);
}
