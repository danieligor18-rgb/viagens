import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmDelete } from "@/components/confirm-delete";
import { formatDate, tripDays } from "@/lib/rules/dates";
import { formatBRL } from "@/lib/rules/money";
import { plural } from "@/lib/rules/text";
import { PURPOSES, type Purpose } from "@/lib/rules/trips";
import { deleteTrip } from "../../actions";
import { listExpenses } from "../../../financeiro/data";
import { listDocuments } from "../../../documentos/data";
import { listTasks } from "../../../tarefas/data";
import { getBookings, getTrip } from "../../data";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  return { title: (await getTrip((await params).id)).name };
}

export default async function TripPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [trip, { transports, lodgings, activities }, expenses, documents, tasks] = await Promise.all([
    getTrip(id),
    getBookings(id),
    listExpenses(id),
    listDocuments(id),
    listTasks(id),
  ]);

  const names = trip.travelers.map((t) => t.name).join(", ");
  const bookings = [
    transports.length && plural(transports.length, "transporte", "transportes"),
    lodgings.length && plural(lodgings.length, "hospedagem", "hospedagens"),
    activities.length && plural(activities.length, "atividade", "atividades"),
  ].filter(Boolean);
  const deleted = [
    ...bookings,
    expenses.length && `${plural(expenses.length, "despesa", "despesas")} com as parcelas`,
    documents.length && plural(documents.length, "documento", "documentos"),
    tasks.length && plural(tasks.length, "tarefa", "tarefas"),
  ].filter(Boolean);
  const openTasks = tasks.filter((task) => !task.done).length;
  const pending = [...transports, ...lodgings, ...activities].filter((item) => item.status === "a_confirmar").length;
  const details = [
    [
      "Datas",
      `${formatDate(trip.start_date)} a ${formatDate(trip.end_date)} (${plural(tripDays(trip.start_date, trip.end_date), "dia", "dias")})`,
    ],
    ["Destinos", trip.destinations.join(", ") || "Não informados"],
    ["Viajantes", names || "Nenhum"],
    ["Motivo", PURPOSES[trip.purpose as Purpose]],
    ["Orçamento total", trip.budget_cents === null ? "Não definido" : formatBRL(trip.budget_cents)],
    ["Gasto comprometido", formatBRL(expenses.reduce((sum, expense) => sum + expense.total_cents, 0))],
    ["Reservas", bookings.join(", ") || "Nenhuma"],
    [
      "Pendências",
      [
        pending && plural(pending, "reserva a confirmar", "reservas a confirmar"),
        openTasks && plural(openTasks, "tarefa", "tarefas"),
      ]
        .filter(Boolean)
        .join(", ") || "Nenhuma",
    ],
  ];

  return (
    <div className="space-y-6">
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
          <p>
            Serão apagados: as datas, os destinos, os orçamentos e as notas desta viagem
            {deleted.length > 0 && `, além de ${deleted.join(", ")}`}.
          </p>
          {names && <p>Os viajantes ({names}) continuam cadastrados.</p>}
          <p>Não é possível desfazer.</p>
        </ConfirmDelete>
      </div>
    </div>
  );
}
