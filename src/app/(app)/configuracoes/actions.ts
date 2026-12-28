"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SAVE_ERROR, text, type FormState } from "@/lib/form";
import { currencySchema, iofSchema } from "@/lib/rules/finance";
import { SAMPLE_NAME, sampleTrip } from "@/lib/rules/sample";
import { getToday, requireUser } from "@/lib/supabase/server";
import { isTheme } from "@/lib/theme";

export async function saveSettings(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  const name = text(form, "name").trim();
  if (name.length > 100) return { fields: { name: "Use até 100 caracteres." } };
  const theme = text(form, "theme");
  if (!isTheme(theme)) return { fields: { theme: "Escolha uma opção." } };

  const currency = currencySchema.safeParse(text(form, "currency"));
  if (!currency.success) return { fields: { currency: currency.error.issues[0].message } };
  const iof = iofSchema.safeParse(text(form, "iof"));
  if (!iof.success) return { fields: { iof: iof.error.issues[0].message } };

  const { error } = await supabase.from("profiles").upsert({
    user_id: userId,
    name,
    default_currency: currency.data,
    // Decimal exato em texto; o banco aceita, embora o tipo gerado diga número.
    default_iof_percent: iof.data as unknown as number,
  });
  if (error) return { error: SAVE_ERROR };

  // O tema vale por aparelho, por isso fica em cookie.
  (await cookies()).set("tema", theme, { maxAge: 60 * 60 * 24 * 365, httpOnly: true, sameSite: "lax", path: "/" });
  revalidatePath("/", "layout");
  return { ok: "Ajustes salvos." };
}

/** Cria a viagem fictícia. Se algo falhar no meio, apaga o que foi criado. */
export async function createSample(): Promise<FormState> {
  const { supabase } = await requireUser();
  const existing = await supabase.from("trips").select("id").eq("name", SAMPLE_NAME).limit(1);
  if (existing.error) return { error: SAVE_ERROR };
  if (existing.data.length) return { error: "A viagem de exemplo já existe." };

  const sample = sampleTrip(await getToday());
  const saved = await supabase.rpc("save_trip", sample.trip);
  if (saved.error) return { error: SAVE_ERROR };
  const trip_id = saved.data;
  const inTrip = <T extends object>(rows: T[]) => rows.map((row) => ({ ...row, trip_id }));
  const results = await Promise.all([
    supabase.from("transports").insert(inTrip(sample.transports)),
    supabase.from("lodgings").insert(inTrip(sample.lodgings)),
    supabase.from("activities").insert(inTrip(sample.activities)),
    supabase.from("tasks").insert(inTrip(sample.tasks)),
    supabase.rpc("save_category_budgets", { p_trip_id: trip_id, p_budgets: sample.budgets }),
    ...sample.expenses.map(({ expense, installments, paidOn }) =>
      supabase.rpc("save_expense", {
        p_expense: { ...expense, trip_id },
        p_installments: installments,
        ...(paidOn && { p_first_paid_on: paidOn }),
      }),
    ),
  ]);
  if (results.some(({ error }) => error)) {
    await supabase.from("trips").delete().eq("id", trip_id);
    return { error: SAVE_ERROR };
  }
  revalidatePath("/", "layout");
  redirect(`/viagens/${trip_id}`);
}

export async function signOut() {
  const { supabase } = await requireUser();
  await supabase.auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  redirect("/entrar");
}
