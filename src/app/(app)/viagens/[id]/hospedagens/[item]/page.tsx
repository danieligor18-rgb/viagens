import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmDelete } from "@/components/confirm-delete";
import { ActionForm, Input, Select, SubmitButton, Textarea } from "@/components/form";
import { TimeZoneField } from "@/components/time-zone-field";
import { BOOKING_STATUSES } from "@/lib/rules/bookings";
import { suggestTimeZone } from "@/lib/rules/itinerary";
import { toLocal } from "@/lib/rules/timezones";
import { deleteLodging, saveLodging } from "../../../booking-actions";
import { findItem, getBookings, getTrip } from "../../../data";

export const metadata: Metadata = { title: "Hospedagem" };

export default async function LodgingPage({ params }: PageProps<"/viagens/[id]/hospedagens/[item]">) {
  const { id, item } = await params;
  const [trip, bookings] = await Promise.all([getTrip(id), getBookings(id)]);
  const lodging = findItem(bookings.lodgings, item);
  const at = (instant: string | null | undefined) => (lodging && instant ? toLocal(instant, lodging.timezone) : undefined);

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{lodging ? "Editar hospedagem" : "Nova hospedagem"}</h1>
        <p className="text-soft wrap-anywhere">{trip.name}</p>
      </div>
      <ActionForm action={saveLodging.bind(null, id, lodging?.id ?? null)} className="space-y-5">
        <Input label="Nome" name="name" defaultValue={lodging?.name} autoComplete="off" />
        <Input label="Endereço" name="address" defaultValue={lodging?.address} autoComplete="off" />
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Check-in" name="check_in" type="datetime-local" defaultValue={at(lodging?.check_in_at) ?? `${trip.start_date}T15:00`} />
          <Input label="Check-out" name="check_out" type="datetime-local" defaultValue={at(lodging?.check_out_at) ?? `${trip.end_date}T11:00`} />
          <TimeZoneField label="Fuso do local" name="timezone" defaultValue={lodging?.timezone ?? suggestTimeZone(bookings)} hint="Cidade com a mesma hora local" />
          <Select label="Status" name="status" options={BOOKING_STATUSES} defaultValue={lodging?.status ?? "confirmada"} />
          <Input label="Código da reserva" name="reservation_code" defaultValue={lodging?.reservation_code} autoComplete="off" />
          <Input
            label="Cancelamento grátis até"
            name="free_cancel"
            type="datetime-local"
            defaultValue={at(lodging?.free_cancel_until)}
            hint="Opcional, na hora do local"
          />
        </div>
        <Input label="Contato" name="contact" defaultValue={lodging?.contact} placeholder="Telefone ou e-mail" autoComplete="off" />
        <Textarea label="Notas" name="notes" defaultValue={lodging?.notes} maxLength={5000} />
        <div className="flex gap-3">
          <SubmitButton>Salvar hospedagem</SubmitButton>
          <Link href={`/viagens/${id}/reservas`} className="btn">
            Cancelar
          </Link>
        </div>
      </ActionForm>
      {lodging && (
        <ConfirmDelete title={`Excluir “${lodging.name}”?`} action={deleteLodging.bind(null, id, lodging.id)} label="Excluir hospedagem">
          <p>Serão apagados as datas, o código da reserva, o contato e as notas. Despesas e documentos ligados continuam na viagem. Não é possível desfazer.</p>
          <p>Se a reserva foi cancelada, prefira mudar o status para Cancelada.</p>
        </ConfirmDelete>
      )}
    </div>
  );
}
