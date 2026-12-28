"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SAVE_ERROR, text, type FormState } from "@/lib/form";
import { currencySchema, iofSchema } from "@/lib/rules/finance";
import { requireUser } from "@/lib/supabase/server";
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

export async function signOut() {
  const { supabase } = await requireUser();
  await supabase.auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  redirect("/entrar");
}
