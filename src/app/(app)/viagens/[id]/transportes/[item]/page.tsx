import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmDelete } from "@/components/confirm-delete";
import { ActionForm, Input, Select, SubmitButton, Textarea } from "@/components/form";
import { TimeZoneField } from "@/components/time-zone-field";
import { BOOKING_STATUSES, TRANSPORT_TYPES } from "@/lib/rules/bookings";
import { arrivalLocal, departureLocal } from "@/lib/rules/itinerary";
import { deleteTransport, saveTransport } from "../../../booking-actions";
import { findItem, getBookings, getTrip } from "../../../data";

export const metadata: Metadata = { title: "Transporte" };

export default async function TransportPage({ params, searchParams }: PageProps<"/viagens/[id]/transportes/[item]">) {
  const { id, item } = await params;
  const { conexao } = await searchParams;
  const [trip, { transports }] = await Promise.all([getTrip(id), getBookings(id)]);
  const transport = findItem(transports, item);
  // Em uma conexão nova, aproveita o que já se sabe do trecho anterior.
  const previous = transport ? undefined : transports.find((t) => t.id === conexao);
  const back = `/viagens/${id}/reservas`;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">
          {transport ? "Editar transporte" : previous ? "Nova conexão" : "Novo transporte"}
        </h1>
        <p className="text-soft wrap-anywhere">{trip.name}</p>
      </div>
      <ActionForm action={saveTransport.bind(null, id, transport?.id ?? null)} className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Select label="Tipo" name="type" options={TRANSPORT_TYPES} defaultValue={(transport ?? previous)?.type ?? "voo"} />
          <Select label="Status" name="status" options={BOOKING_STATUSES} defaultValue={(transport ?? previous)?.status ?? "confirmada"} />
          <Input label="Empresa" name="company" defaultValue={(transport ?? previous)?.company} autoComplete="off" />
          <Input label="Número" name="number" defaultValue={transport?.number} placeholder="LA8084" autoComplete="off" />
        </div>
        <Input
          label="Localizador"
          name="locator"
          defaultValue={(transport ?? previous)?.locator}
          hint={
            previous && !previous.locator
              ? "Para aparecer como conexão, os dois trechos precisam do mesmo localizador. Preencha também no anterior."
              : "Trechos com o mesmo localizador aparecem juntos, como conexão."
          }
          autoComplete="off"
          autoCapitalize="characters"
        />
        <fieldset className="panel space-y-5 p-5">
          <legend className="px-1 font-semibold">Partida</legend>
          <Input label="Origem" name="origin" defaultValue={transport?.origin ?? previous?.destination} placeholder="São Paulo (GRU)" autoComplete="off" />
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label="Data e hora da partida"
              name="departure"
              type="datetime-local"
              defaultValue={transport && departureLocal(transport)}
              hint="Na hora do lugar de partida"
            />
            <TimeZoneField label="Fuso da partida" name="departure_tz" defaultValue={transport?.departure_tz ?? previous?.arrival_tz ?? "America/Sao_Paulo"} hint="Cidade com a mesma hora local" />
          </div>
        </fieldset>
        <fieldset className="panel space-y-5 p-5">
          <legend className="px-1 font-semibold">Chegada</legend>
          <Input label="Destino" name="destination" defaultValue={transport?.destination} placeholder="Tóquio (HND)" autoComplete="off" />
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label="Data e hora da chegada"
              name="arrival"
              type="datetime-local"
              defaultValue={transport && arrivalLocal(transport)}
              hint="Na hora do lugar de chegada"
            />
            <TimeZoneField label="Fuso da chegada" name="arrival_tz" defaultValue={transport?.arrival_tz ?? previous?.arrival_tz ?? "America/Sao_Paulo"} hint="Cidade com a mesma hora local" />
          </div>
        </fieldset>
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Assento" name="seat" defaultValue={transport?.seat} autoComplete="off" />
          <Input label="Bagagem" name="baggage" defaultValue={(transport ?? previous)?.baggage} placeholder="1 de 23 kg" autoComplete="off" />
        </div>
        <Textarea label="Notas" name="notes" defaultValue={transport?.notes} maxLength={5000} />
        <div className="flex gap-3">
          <SubmitButton>Salvar transporte</SubmitButton>
          <Link href={back} className="btn">
            Cancelar
          </Link>
        </div>
      </ActionForm>
      {transport && (
        <ConfirmDelete
          title={`Excluir ${transport.origin} a ${transport.destination}?`}
          action={deleteTransport.bind(null, id, transport.id)}
          label="Excluir transporte"
        >
          <p>Só este trecho será apagado, com horários, assento e notas. Despesas e documentos ligados continuam na viagem. Não é possível desfazer.</p>
          <p>Se a reserva foi cancelada, prefira mudar o status para Cancelada.</p>
        </ConfirmDelete>
      )}
    </div>
  );
}
