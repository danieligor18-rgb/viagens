"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fieldErrors, SAVE_ERROR, text, type FormState } from "@/lib/form";
import { BUCKET, documentSchema, FILE_TYPES, fileProblem } from "@/lib/rules/documents";
import { requireUser } from "@/lib/supabase/server";

const isId = (id: string) => z.uuid().safeParse(id).success;
const values = (form: FormData) => ({ name: text(form, "name"), booking: text(form, "booking") });

/** Passo 1 do envio: confere os dados e autoriza o aparelho a mandar um arquivo para a pasta da viagem. */
export async function prepareUpload(
  tripId: string,
  file: { type: string; size: number },
): Promise<{ url: string; path: string } | { error: string }> {
  const { supabase, userId } = await requireUser();
  const problem = fileProblem(file);
  if (problem) return { error: problem };
  if (!isId(tripId)) return { error: SAVE_ERROR };
  const trip = await supabase.from("trips").select("id").eq("id", tripId).maybeSingle();
  if (trip.error) return { error: SAVE_ERROR };
  if (!trip.data) return { error: "Esta viagem não existe mais." };
  const path = `${userId}/${tripId}/${randomUUID()}.${FILE_TYPES[file.type]}`;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path);
  return error ? { error: SAVE_ERROR } : { url: data.signedUrl, path };
}

/** Passo 2: com o arquivo já enviado, registra o documento. Se não der, apaga o arquivo. */
export async function saveDocument(tripId: string, path: string, form: FormData): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!isId(tripId) || !path.startsWith(`${userId}/${tripId}/`)) return { error: SAVE_ERROR };
  const bucket = supabase.storage.from(BUCKET);
  const parsed = documentSchema.safeParse(values(form));
  // Tipo e tamanho vêm do arquivo recebido, não do que o aparelho informou.
  const info = parsed.success ? await bucket.info(path) : null;
  if (parsed.success && info?.data) {
    const { name, booking } = parsed.data;
    const { error } = await supabase.from("documents").insert({
      trip_id: tripId,
      name,
      path,
      mime_type: info.data.contentType ?? "",
      size_bytes: info.data.size ?? 0,
      ...booking,
    });
    if (!error) {
      revalidatePath("/", "layout");
      return { ok: `${name} foi guardado.` };
    }
  }
  await bucket.remove([path]);
  return parsed.success ? { error: SAVE_ERROR } : { fields: fieldErrors(parsed.error.issues) };
}

export async function updateDocument(id: string, _: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  if (!isId(id)) return { error: SAVE_ERROR };
  const parsed = documentSchema.safeParse({ name: text(form, `name-${id}`), booking: text(form, `booking-${id}`) });
  if (!parsed.success) {
    const fields = fieldErrors(parsed.error.issues);
    return { fields: Object.fromEntries(Object.entries(fields).map(([key, message]) => [`${key}-${id}`, message])) };
  }
  const { name, booking } = parsed.data;
  const { data, error } = await supabase.from("documents").update({ name, ...booking }).eq("id", id).select("id");
  if (error) return { error: SAVE_ERROR };
  if (!data.length) return { error: "Este documento não existe mais." };
  revalidatePath("/", "layout");
  return { ok: "Documento salvo." };
}

export async function deleteDocument(id: string): Promise<FormState> {
  const { supabase } = await requireUser();
  const failed = { error: "Não foi possível excluir. Tente de novo." };
  if (!isId(id)) return failed;
  const { data, error } = await supabase.from("documents").select("path").eq("id", id).maybeSingle();
  if (error) return failed;
  if (data) {
    // O arquivo sai primeiro: se falhar, o documento continua na lista para tentar de novo.
    const file = await supabase.storage.from(BUCKET).remove([data.path]);
    if (file.error) return failed;
    const row = await supabase.from("documents").delete().eq("id", id);
    if (row.error) return failed;
  }
  revalidatePath("/", "layout");
  return {};
}
