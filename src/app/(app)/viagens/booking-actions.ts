"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fieldErrors, SAVE_ERROR, text, type FormState } from "@/lib/form";
import { activitySchema, lodgingSchema, transportSchema } from "@/lib/rules/bookings";
import { requireUser } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof requireUser>>["supabase"];
type Result = PromiseLike<{ data: { id: string }[] | null; error: { code: string } | null }>;

const values = (form: FormData, schema: z.ZodPipe<z.ZodObject, z.ZodTransform>) =>
  Object.fromEntries(Object.keys(schema.in.shape).map((field) => [field, text(form, field)]));

const validIds = (...ids: (string | null)[]) => ids.every((id) => id === null || z.uuid().safeParse(id).success);

async function finish(result: Result, destination: string): Promise<FormState> {
  const { data, error } = await result;
  if (error?.code === "23503") return { error: "Esta viagem não existe mais." };
  if (error) return { error: SAVE_ERROR };
  if (!data?.length) return { error: "Este item não existe mais." };
  revalidatePath("/", "layout");
  redirect(destination);
}

export async function saveTransport(tripId: string, id: string | null, _: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  if (!validIds(tripId, id)) return { error: SAVE_ERROR };
  const parsed = transportSchema.safeParse(values(form, transportSchema));
  if (!parsed.success) return { fields: fieldErrors(parsed.error.issues) };
  const table = supabase.from("transports");
  return finish(
    id
      ? table.update(parsed.data).eq("id", id).eq("trip_id", tripId).select("id")
      : table.insert({ ...parsed.data, trip_id: tripId }).select("id"),
    `/viagens/${tripId}/reservas`,
  );
}

export async function saveLodging(tripId: string, id: string | null, _: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  if (!validIds(tripId, id)) return { error: SAVE_ERROR };
  const parsed = lodgingSchema.safeParse(values(form, lodgingSchema));
  if (!parsed.success) return { fields: fieldErrors(parsed.error.issues) };
  const table = supabase.from("lodgings");
  return finish(
    id
      ? table.update(parsed.data).eq("id", id).eq("trip_id", tripId).select("id")
      : table.insert({ ...parsed.data, trip_id: tripId }).select("id"),
    `/viagens/${tripId}/reservas`,
  );
}

export async function saveActivity(tripId: string, id: string | null, _: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  if (!validIds(tripId, id)) return { error: SAVE_ERROR };
  const parsed = activitySchema.safeParse(values(form, activitySchema));
  if (!parsed.success) return { fields: fieldErrors(parsed.error.issues) };
  const table = supabase.from("activities");
  return finish(
    id
      ? table.update(parsed.data).eq("id", id).eq("trip_id", tripId).select("id")
      : table.insert({ ...parsed.data, trip_id: tripId }).select("id"),
    `/viagens/${tripId}/roteiro`,
  );
}

async function remove(supabase: Supabase, table: "transports" | "lodgings" | "activities", ids: string[], to: string) {
  if (!validIds(...ids)) return { error: "Item inválido." };
  const [tripId, id] = ids;
  const { error } = await supabase.from(table).delete().eq("id", id).eq("trip_id", tripId);
  if (error) return { error: "Não foi possível excluir. Tente de novo." };
  revalidatePath("/", "layout");
  redirect(`/viagens/${tripId}/${to}`);
}

export async function deleteTransport(tripId: string, id: string): Promise<FormState> {
  return remove((await requireUser()).supabase, "transports", [tripId, id], "reservas");
}
export async function deleteLodging(tripId: string, id: string): Promise<FormState> {
  return remove((await requireUser()).supabase, "lodgings", [tripId, id], "reservas");
}
export async function deleteActivity(tripId: string, id: string): Promise<FormState> {
  return remove((await requireUser()).supabase, "activities", [tripId, id], "roteiro");
}
