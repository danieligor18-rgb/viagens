import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmDelete } from "@/components/confirm-delete";
import { StatusBadge } from "@/components/status-badge";
import { formatDate, tripDays } from "@/lib/rules/dates";
import { formatBRL } from "@/lib/rules/money";
import { PURPOSES, type Purpose } from "@/lib/rules/trips";
import { deleteTrip } from "../actions";
import { getTrip } from "../data";

export async function generateMetadata({ params }: PageProps<"/viagens/[id]">): Promise<Metadata> {
  return { title: (await getTrip((await params).id)).name };
}

export default async function TripPage({ params }: PageProps<"/viagens/[id]">) {
  const trip = await getTrip((await params).id);
  const days = tripDays(trip.start_date, trip.end_date);
  const names = trip.travelers.map((t) => t.name).join(", ");
  const details = [
    ["Datas", `${formatDate(trip.start_date)} a ${formatDate(trip.end_date)} (${days} ${days === 1 ? "dia" : "dias"})`],
    ["Destinos", trip.destinations.join(", ") || "Não informados"],
    ["Viajantes", names || "Nenhum"],
    ["Motivo", PURPOSES[trip.purpose as Purpose]],
    ["Orçamento total", trip.budget_cents === null ? "Não definido" : formatBRL(trip.budget_cents)],
  ];

  return (
    <div className="space-y-6">
      <Link href="/viagens" className="inline-block text-accent underline">
        Todas as viagens
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="min-w-0 text-2xl font-semibold wrap-anywhere">{trip.name}</h1>
        <StatusBadge status={trip.status} />
      </div>

      <dl className="panel divide-y divide-line px-5">
        {details.map(([term, value]) => (
          <div key={term} className="py-3 sm:flex sm:gap-4">
            <dt className="text-soft sm:w-40 sm:shrink-0">{term}</dt>
            <dd className="min-w-0 wrap-anywhere tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      {trip.notes && (
        <section>
          <h2 className="mb-2 text-lg font-semibold">Notas</h2>
          <p className="wrap-anywhere whitespace-pre-wrap">{trip.notes}</p>
        </section>
      )}

      <div className="flex flex-wrap gap-3">
        <Link href={`/viagens/${trip.id}/editar`} className="btn">
          Editar
        </Link>
        <ConfirmDelete title={`Excluir “${trip.name}”?`} action={deleteTrip.bind(null, trip.id)} label="Excluir viagem">
          <p>Serão apagados: as datas, os destinos, o orçamento e as notas desta viagem.</p>
          {names && <p>Os viajantes ({names}) continuam cadastrados.</p>}
          <p>Não é possível desfazer.</p>
        </ConfirmDelete>
      </div>
    </div>
  );
}
