"use client";

import { ActionForm, Input, Select, SubmitButton } from "@/components/form";
import { SAVE_ERROR, text, type FormState } from "@/lib/form";
import { FILE_TYPES, fileProblem, nameFromFile } from "@/lib/rules/documents";
import { prepareUpload, saveDocument } from "./actions";

const UPLOAD_ERROR = "O arquivo não foi enviado. Confira a conexão e tente de novo.";

/** Envia o arquivo do aparelho direto para o armazenamento: a hospedagem do site só aceita envios pequenos. */
export function UploadForm({ tripId, bookings }: { tripId: string; bookings: Record<string, string> }) {
  const upload = async (_: FormState, form: FormData): Promise<FormState> => {
    const file = form.get("file");
    if (!(file instanceof File)) return { error: SAVE_ERROR };
    const problem = fileProblem(file);
    if (problem) return { fields: { file: problem } };

    const target = await prepareUpload(tripId, { type: file.type, size: file.size });
    if ("error" in target) return { error: target.error };
    const sent = await fetch(target.url, { method: "PUT", headers: { "Content-Type": file.type }, body: file }).catch(
      () => null,
    );
    if (!sent?.ok) return { error: UPLOAD_ERROR };

    form.delete("file");
    if (!text(form, "name").trim()) form.set("name", nameFromFile(file.name));
    return saveDocument(tripId, target.path, form);
  };

  return (
    <ActionForm action={upload} resetOnSuccess className="panel space-y-4 p-5">
      <Input
        label="Arquivo"
        name="file"
        type="file"
        accept={Object.keys(FILE_TYPES).join(",")}
        hint="PDF ou imagem, até 10 MB"
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Nome" name="name" maxLength={200} autoComplete="off" placeholder="Vazio: usa o nome do arquivo" />
        <Select label="Reserva relacionada" name="booking" options={bookings} />
      </div>
      <SubmitButton>Guardar documento</SubmitButton>
    </ActionForm>
  );
}
