import type { Metadata } from "next";
import { ConfirmDelete } from "@/components/confirm-delete";
import { ActionForm, Input, Select, SubmitButton } from "@/components/form";
import { bookingOptions, bookingValue } from "@/lib/rules/booking-ref";
import { formatSize } from "@/lib/rules/documents";
import { deleteDocument, updateDocument } from "../../../../documentos/actions";
import { listDocuments } from "../../../../documentos/data";
import { UploadForm } from "../../../../documentos/upload-form";
import { getBookings, getTrip } from "../../../data";

export const metadata: Metadata = { title: "Documentos" };

export default async function DocumentsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [, documents, bookings] = await Promise.all([getTrip(id), listDocuments(id), getBookings(id)]);
  const options = bookingOptions(bookings);

  return (
    <div className="max-w-2xl space-y-8">
      {documents.length === 0 ? (
        <p className="text-soft">Guarde aqui cartões de embarque, vouchers e seguros para abrir no celular.</p>
      ) : (
        <ul className="panel divide-y divide-line px-5">
          {documents.map((document) => {
            const booking = bookingValue(document);
            return (
              <li key={document.id} className="space-y-2 py-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="font-medium wrap-anywhere">{document.name}</h2>
                    <p className="text-sm text-soft wrap-anywhere">
                      {document.mime_type === "application/pdf" ? "PDF" : "Imagem"}, {formatSize(document.size_bytes)}
                      {booking && `, ${options[booking]}`}
                    </p>
                  </div>
                  <a
                    href={`/documentos/${document.id}`}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Abrir ${document.name}`}
                    className="btn shrink-0"
                  >
                    Abrir
                  </a>
                </div>
                <details>
                  <summary aria-label={`Editar ${document.name}`} className="min-h-11 content-center text-accent">
                    Editar
                  </summary>
                  <div className="mt-2 space-y-4">
                    <ActionForm action={updateDocument.bind(null, document.id)} className="space-y-4">
                      <Input
                        label="Nome"
                        name={`name-${document.id}`}
                        defaultValue={document.name}
                        maxLength={200}
                        autoComplete="off"
                      />
                      <Select
                        label="Reserva relacionada"
                        name={`booking-${document.id}`}
                        options={options}
                        defaultValue={booking}
                      />
                      <SubmitButton>Salvar</SubmitButton>
                    </ActionForm>
                    <ConfirmDelete
                      title={`Excluir “${document.name}”?`}
                      action={deleteDocument.bind(null, document.id)}
                      label="Excluir documento"
                      ariaLabel={`Excluir documento ${document.name}`}
                    >
                      <p>O arquivo será apagado. Não é possível desfazer.</p>
                    </ConfirmDelete>
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      )}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Guardar documento</h2>
        <UploadForm tripId={id} bookings={options} />
      </section>
    </div>
  );
}
