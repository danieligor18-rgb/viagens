"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { SAVE_ERROR, text, type FormState } from "@/lib/form";
import { nameSchema } from "@/lib/rules/trips";
import { requireUser } from "@/lib/supabase/server";

export async function saveTraveler(id: string | null, _: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const field = id ? `name-${id}` : "name";
  const name = nameSchema.safeParse(text(form, field));
  if (!name.success) return { fields: { [field]: name.error.issues[0].message } };

  const { data, error } = id
    ? await supabase.from("travelers").update({ name: name.data }).eq("id", id).select("id")
    : await supabase.from("travelers").insert({ name: name.data }).select("id");
  if (error?.code === "23505") return { fields: { [field]: "Já existe um viajante com esse nome." } };
  if (error) return { error: SAVE_ERROR };
  if (data.length === 0) return { error: "Este viajante não existe mais." };
  revalidatePath("/", "layout");
  return { ok: id ? "Nome salvo." : `${name.data} foi adicionado à lista.` };
}

export async function deleteTraveler(id: string): Promise<FormState> {
  const { supabase } = await requireUser();
  if (!z.uuid().safeParse(id).success) return { error: "Viajante inválido." };
  const { error } = await supabase.from("travelers").delete().eq("id", id);
  if (error) return { error: "Não foi possível excluir. Tente de novo." };
  revalidatePath("/", "layout");
  return {};
}
