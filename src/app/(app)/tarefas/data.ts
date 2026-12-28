import "server-only";
import { cache } from "react";
import { byDue } from "@/lib/rules/tasks";
import { requireUser } from "@/lib/supabase/server";

/** Tarefas de uma viagem ou, sem viagem, as pendentes de todas. */
export const listTasks = cache(async (tripId?: string) => {
  const { supabase } = await requireUser();
  const query = supabase.from("tasks").select("id, trip_id, title, due_date, done");
  const { data, error } = await (tripId ? query.eq("trip_id", tripId) : query.eq("done", false));
  if (error) throw error;
  return data.sort(byDue);
});

export type Task = Awaited<ReturnType<typeof listTasks>>[number];

export async function listChecklists() {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("checklists").select("id, name, items").order("name").order("id");
  if (error) throw error;
  return data;
}
