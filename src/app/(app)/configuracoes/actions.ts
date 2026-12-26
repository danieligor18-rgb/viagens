"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SAVE_ERROR, text, type FormState } from "@/lib/form";
import { requireUser } from "@/lib/supabase/server";
import { isTheme } from "@/lib/theme";

export async function saveSettings(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  const name = text(form, "name").trim();
  if (name.length > 100) return { fields: { name: "Use até 100 caracteres." } };
  const theme = text(form, "theme");
  if (!isTheme(theme)) return { fields: { theme: "Escolha uma opção." } };

  const { error } = await supabase.from("profiles").upsert({ user_id: userId, name });
  if (error) return { error: SAVE_ERROR };

  // O tema vale por aparelho, por isso fica em cookie.
  (await cookies()).set("tema", theme, { maxAge: 60 * 60 * 24 * 365, httpOnly: true, sameSite: "lax", path: "/" });
  revalidatePath("/", "layout");
  return { ok: "Configurações salvas." };
}

export async function signOut() {
  const { supabase } = await requireUser();
  await supabase.auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  redirect("/entrar");
}
