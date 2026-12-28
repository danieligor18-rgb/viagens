"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fieldErrors, SAVE_ERROR, text, type FormState } from "@/lib/form";
import { BUCKET } from "@/lib/rules/documents";
import { tripSchema } from "@/lib/rules/trips";
import { requireUser } from "@/lib/supabase/server";

export async function saveTrip(id: string | null, _: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const parsed = tripSchema.safeParse({
    ...Object.fromEntries(
      ["name", "destinations", "start_date", "end_date", "purpose", "status", "budget", "notes"].map((field) => [
        field,
        text(form, field),
      ]),
    ),
    traveler_ids: form.getAll("traveler_ids"),
  });
  if (!parsed.success) return { fields: fieldErrors(parsed.error.issues) };

  const trip = parsed.data;
  const { data, error } = await supabase.rpc("save_trip", {
    ...(id && { p_id: id }),
    p_name: trip.name,
    p_destinations: trip.destinations,
    p_start_date: trip.start_date,
    p_end_date: trip.end_date,
    p_purpose: trip.purpose,
    p_status: trip.status,
    // Os tipos gerados não registram que o parâmetro aceita nulo.
    p_budget_cents: trip.budget as number,
    p_notes: trip.notes,
    p_traveler_ids: trip.traveler_ids,
  });
  if (error?.code === "P0002") return { error: "Esta viagem não existe mais." };
  if (error) return { error: SAVE_ERROR };

  revalidatePath("/", "layout");
  redirect(`/viagens/${data}`);
}

export async function deleteTrip(id: string): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!z.uuid().safeParse(id).success) return { error: "Viagem inválida." };
  const failed = { error: "Não foi possível excluir. Tente de novo." };
  // O banco apaga o resto em cascata, mas os arquivos precisam ser apagados por aqui, e antes.
  const bucket = supabase.storage.from(BUCKET);
  const folder = `${userId}/${id}`;
  for (;;) {
    const files = await bucket.list(folder, { limit: 100 });
    if (files.error) return failed;
    if (!files.data.length) break;
    const removed = await bucket.remove(files.data.map((file) => `${folder}/${file.name}`));
    if (removed.error || !removed.data.length) return failed;
  }
  const { error } = await supabase.from("trips").delete().eq("id", id);
  if (error) return failed;
  revalidatePath("/", "layout");
  redirect("/viagens");
}
