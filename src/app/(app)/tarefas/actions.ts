"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fieldErrors, SAVE_ERROR, text, type FormState } from "@/lib/form";
import { checklistSchema, newTitles, taskSchema } from "@/lib/rules/tasks";
import { plural } from "@/lib/rules/text";
import { requireUser } from "@/lib/supabase/server";

const isId = (id: string) => z.uuid().safeParse(id).success;
const DELETE_ERROR = { error: "Não foi possível excluir. Tente de novo." };

/** Vários formulários na mesma página: cada campo leva o id do item, como em "title-<id>". */
const suffixed = (fields: Record<string, string>, suffix: string) =>
  Object.fromEntries(Object.entries(fields).map(([key, message]) => [key + suffix, message]));

export async function addTask(tripId: string, _: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  if (!isId(tripId)) return { error: SAVE_ERROR };
  const parsed = taskSchema.safeParse({ title: text(form, "title"), due_date: text(form, "due_date") });
  if (!parsed.success) return { fields: fieldErrors(parsed.error.issues) };
  const { error } = await supabase.from("tasks").insert({ ...parsed.data, trip_id: tripId });
  if (error) return { error: error.code === "23503" ? "Esta viagem não existe mais." : SAVE_ERROR };
  revalidatePath("/", "layout");
  return { ok: "Tarefa adicionada." };
}

export async function updateTask(id: string, _: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  if (!isId(id)) return { error: SAVE_ERROR };
  const parsed = taskSchema.safeParse({ title: text(form, `title-${id}`), due_date: text(form, `due_date-${id}`) });
  if (!parsed.success) return { fields: suffixed(fieldErrors(parsed.error.issues), `-${id}`) };
  const { data, error } = await supabase.from("tasks").update(parsed.data).eq("id", id).select("id");
  if (error) return { error: SAVE_ERROR };
  if (!data.length) return { error: "Esta tarefa não existe mais." };
  revalidatePath("/", "layout");
  return { ok: "Tarefa salva." };
}

/** Retorna se deu certo. */
export async function setTaskDone(id: string, done: boolean): Promise<boolean> {
  const { supabase } = await requireUser();
  if (!isId(id)) return false;
  const { data, error } = await supabase.from("tasks").update({ done: done === true }).eq("id", id).select("id");
  if (error || !data.length) return false;
  revalidatePath("/", "layout");
  return true;
}

export async function deleteTask(id: string): Promise<FormState> {
  const { supabase } = await requireUser();
  if (!isId(id)) return DELETE_ERROR;
  const { error } = await supabase.from("tasks").delete().eq("id", id);
  if (error) return DELETE_ERROR;
  revalidatePath("/", "layout");
  return {};
}

export async function applyChecklist(tripId: string, _: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const id = text(form, "checklist");
  if (!isId(tripId) || !isId(id)) return { fields: { checklist: "Escolha um modelo." } };
  const [checklist, tasks] = await Promise.all([
    supabase.from("checklists").select("items").eq("id", id).maybeSingle(),
    supabase.from("tasks").select("title").eq("trip_id", tripId),
  ]);
  if (checklist.error || tasks.error) return { error: SAVE_ERROR };
  if (!checklist.data) return { error: "Este modelo não existe mais." };
  const titles = newTitles(checklist.data.items, tasks.data.map((task) => task.title));
  if (!titles.length) return { ok: "Esta viagem já tem todas as tarefas do modelo." };
  const { error } = await supabase.from("tasks").insert(titles.map((title) => ({ title, trip_id: tripId })));
  if (error) return { error: error.code === "23503" ? "Esta viagem não existe mais." : SAVE_ERROR };
  revalidatePath("/", "layout");
  return { ok: plural(titles.length, "tarefa adicionada", "tarefas adicionadas") + "." };
}

export async function saveChecklist(id: string | null, _: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  if (id !== null && !isId(id)) return { error: SAVE_ERROR };
  const suffix = id ? `-${id}` : "";
  const parsed = checklistSchema.safeParse({ name: text(form, `name${suffix}`), items: text(form, `items${suffix}`) });
  if (!parsed.success) return { fields: suffixed(fieldErrors(parsed.error.issues), suffix) };
  const { data, error } = id
    ? await supabase.from("checklists").update(parsed.data).eq("id", id).select("id")
    : await supabase.from("checklists").insert(parsed.data).select("id");
  if (error) return { error: SAVE_ERROR };
  if (!data.length) return { error: "Este modelo não existe mais." };
  revalidatePath("/", "layout");
  return { ok: "Modelo salvo." };
}

export async function deleteChecklist(id: string): Promise<FormState> {
  const { supabase } = await requireUser();
  if (!isId(id)) return DELETE_ERROR;
  const { error } = await supabase.from("checklists").delete().eq("id", id);
  if (error) return DELETE_ERROR;
  revalidatePath("/", "layout");
  return {};
}
