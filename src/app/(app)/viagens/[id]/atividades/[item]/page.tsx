import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmDelete } from "@/components/confirm-delete";
import { ActionForm, Input, Select, SubmitButton, Textarea } from "@/components/form";
import { TimeZoneField } from "@/components/time-zone-field";
import { BOOKING_STATUSES } from "@/lib/rules/bookings";
import { isValidDate } from "@/lib/rules/dates";
import { suggestTimeZone } from "@/lib/rules/itinerary";
import { deleteActivity, saveActivity } from "../../../booking-actions";
import { findItem, getBookings, getTrip } from "../../../data";

export const metadata: Metadata = { title: "Atividade" };

export default async function ActivityPage({ params, searchParams }: PageProps<"/viagens/[id]/atividades/[item]">) {
  const { id, item } = await params;
  const { data } = await searchParams;
  const [trip, bookings] = await Promise.all([getTrip(id), getBookings(id)]);
  const activity = findItem(bookings.activities, item);
  const date = typeof data === "string" && isValidDate(data) ? data : trip.start_date;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{activity ? "Editar atividade" : "Nova atividade"}</h1>
        <p className="text-soft wrap-anywhere">{trip.name}</p>
      </div>
      <ActionForm action={saveActivity.bind(null, id, activity?.id ?? null)} className="space-y-5">
        <Input label="Título" name="title" defaultValue={activity?.title} autoComplete="off" />
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Data" name="date" type="date" defaultValue={activity?.date ?? date} />
          <Input label="Hora" name="time" type="time" defaultValue={activity?.time?.slice(0, 5)} hint="Opcional" />
          <TimeZoneField label="Fuso do local" name="timezone" defaultValue={activity?.timezone ?? suggestTimeZone(bookings)} hint="Cidade com a mesma hora local" />
          <Select label="Status" name="status" options={BOOKING_STATUSES} defaultValue={activity?.status ?? "confirmada"} />
        </div>
        <Input label="Local" name="location" defaultValue={activity?.location} autoComplete="off" />
        <Input label="Código da reserva" name="reservation_code" defaultValue={activity?.reservation_code} autoComplete="off" />
        <Input label="Link" name="link" inputMode="url" defaultValue={activity?.link} autoComplete="off" autoCapitalize="none" />
        <Textarea label="Notas" name="notes" defaultValue={activity?.notes} maxLength={5000} />
        <div className="flex gap-3">
          <SubmitButton>Salvar atividade</SubmitButton>
          <Link href={`/viagens/${id}/roteiro`} className="btn">
            Cancelar
          </Link>
        </div>
      </ActionForm>
      {activity && (
        <ConfirmDelete title={`Excluir “${activity.title}”?`} action={deleteActivity.bind(null, id, activity.id)} label="Excluir atividade">
          <p>Serão apagados a data, o local, o código da reserva, o link e as notas. Despesas e documentos ligados continuam na viagem. Não é possível desfazer.</p>
        </ConfirmDelete>
      )}
    </div>
  );
}
