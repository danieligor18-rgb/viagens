import type { Metadata } from "next";
import Link from "next/link";
import { KeepOffline } from "@/components/offline";
import { StatusBadge } from "@/components/status-badge";
import { TRANSPORT_TYPES, type TransportType } from "@/lib/rules/bookings";
import { timeZoneName } from "@/lib/rules/cities";
import { countdown, dueInstallments, endingCancellations, nextTrip, upcoming, type Commitment } from "@/lib/rules/dashboard";
import { formatDate, formatDateTime, formatWeekday } from "@/lib/rules/dates";
import { formatBRL } from "@/lib/rules/money";
import { isLate } from "@/lib/rules/tasks";
import { toLocal } from "@/lib/rules/timezones";
import { getToday, renderedAt } from "@/lib/supabase/server";
import { listCurrentBookings } from "./data";
import { listDocuments } from "./documentos/data";
import { listExpenses } from "./financeiro/data";
import { InstallmentRow } from "./financeiro/parts";
import { SampleButton } from "./configuracoes/sample-button";
import { listTasks } from "./tarefas/data";
import { TaskCheck } from "./tarefas/task-check";
import { listTrips } from "./viagens/data";

export const metadata: Metadata = { title: "Início" };

const MAX_COMMITMENTS = 5;
const MAX_TASKS = 10;

function describe(entry: Commitment): { title: string; path: string } {
  if (entry.kind === "transport") {
    const { type, company, number, origin, destination } = entry.item;
    const name = [TRANSPORT_TYPES[type as TransportType], company, number].filter(Boolean).join(" ");
    return { title: `${name}: ${origin} a ${destination}`, path: "reservas" };
  }
  if (entry.kind === "activity") return { title: entry.item.title, path: "roteiro" };
  return { title: `${entry.kind === "check-in" ? "Check-in" : "Check-out"}: ${entry.item.name}`, path: "reservas" };
}

export default async function HomePage() {
  const now = new Date().toISOString();
  const [trips, allBookings, expenses, allTasks, today] = await Promise.all([
    listTrips(),
    listCurrentBookings(now),
    listExpenses(),
    listTasks(),
    getToday(),
  ]);

  if (!trips.length) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold">Início</h1>
        <div className="panel px-6 py-14 text-center">
          <h2 className="text-lg font-semibold">Para onde vamos?</h2>
          <p className="mt-1 text-soft">Cadastre a primeira viagem, mesmo que ainda seja só uma ideia.</p>
          <Link href="/viagens/nova" className="btn btn-primary mt-6">
            Nova viagem
          </Link>
          <p className="mt-6 text-soft">Ou conheça o sistema com uma viagem fictícia:</p>
          <SampleButton />
        </div>
      </div>
    );
  }

  const tripName = new Map(trips.map((trip) => [trip.id, trip.name]));
  // Viagem cancelada não tem compromissos nem tarefas, mas suas parcelas continuam a vencer.
  const active = new Set(trips.filter((trip) => trip.status !== "cancelada").map((trip) => trip.id));
  const inActive = (item: { trip_id: string }) => active.has(item.trip_id);
  const bookings = {
    transports: allBookings.transports.filter(inActive),
    lodgings: allBookings.lodgings.filter(inActive),
    activities: allBookings.activities.filter(inActive),
  };
  const trip = nextTrip(trips, today);
  const commitments = upcoming(bookings, now).slice(0, MAX_COMMITMENTS);
  const cancellations = endingCancellations(bookings.lodgings, now);
  const due = dueInstallments(expenses, today);
  const tasks = allTasks.filter(inActive);
  const documents = trip && (await listDocuments(trip.id)).map((document) => document.id);

  return (
    <div className="max-w-2xl space-y-10">
      <h1 className="text-2xl font-semibold">Início</h1>
      <KeepOffline trip={trip?.id} documents={documents} trips={trips.map(({ id }) => id)} stamp={renderedAt()} />

      {trip ? (
        <section className="panel relative space-y-1 p-6 hover:border-accent">
          <div className="flex items-start justify-between gap-3">
            <h2 className="min-w-0 text-lg font-semibold wrap-anywhere">
              <Link href={`/viagens/${trip.id}`} className="after:absolute after:inset-0">
                {trip.name}
              </Link>
            </h2>
            <StatusBadge status={trip.status} />
          </div>
          <p className="text-3xl font-semibold text-accent tabular-nums">{countdown(trip, today)}</p>
          <p className="text-soft tabular-nums">
            {formatDate(trip.start_date)} a {formatDate(trip.end_date)}
          </p>
        </section>
      ) : (
        <p className="text-soft">
          Nenhuma viagem pela frente.{" "}
          <Link href="/viagens/nova" className="text-accent underline">
            Planejar uma
          </Link>
        </p>
      )}

      {cancellations.length > 0 && (
        <Section title="Cancelamento grátis terminando">
          {cancellations.map((lodging) => (
            <li key={lodging.id} className="py-3">
              <Link href={`/viagens/${lodging.trip_id}/reservas`} className="font-medium wrap-anywhere hover:underline">
                {lodging.name}
              </Link>
              <p className="text-warm tabular-nums">
                Até {formatDateTime(toLocal(lodging.free_cancel_until!, lodging.timezone))} (hora de{" "}
                {timeZoneName(lodging.timezone)})
              </p>
              <p className="text-sm text-soft wrap-anywhere">{tripName.get(lodging.trip_id)}</p>
            </li>
          ))}
        </Section>
      )}

      <Section title="Próximos compromissos" empty="Nenhum compromisso marcado.">
        {commitments.map((entry) => {
          const { title, path } = describe(entry);
          return (
            <li key={entry.key} className="py-3">
              <p className="text-sm text-soft tabular-nums">
                {formatWeekday(entry.date)}
                {entry.time && `, ${entry.time}`}
              </p>
              <Link href={`/viagens/${entry.tripId}/${path}`} className="font-medium wrap-anywhere hover:underline">
                {title}
              </Link>
              <p className="text-sm text-soft wrap-anywhere">{tripName.get(entry.tripId)}</p>
            </li>
          );
        })}
      </Section>

      <Section
        title="Parcelas dos próximos 30 dias"
        empty="Nenhuma parcela a pagar."
        total={due.length ? formatBRL(due.reduce((sum, { installment }) => sum + installment.amount_cents, 0)) : undefined}
      >
        {due.map(({ expense, installment }) => (
          <InstallmentRow
            key={installment.id}
            installment={installment}
            today={today}
            name={`${expense.description}, parcela ${installment.number}`}
          >
            <p className="font-medium wrap-anywhere">
              {expense.description}
              {expense.installments.length > 1 && ` (${installment.number} de ${expense.installments.length})`}
            </p>
            <p className="text-sm text-soft wrap-anywhere">{tripName.get(expense.trip_id)}</p>
          </InstallmentRow>
        ))}
      </Section>

      <Section title="Tarefas pendentes" empty="Nada pendente.">
        {tasks.slice(0, MAX_TASKS).map((task) => (
          <li key={task.id} className="py-2">
            <TaskCheck id={task.id} title={task.title} done={task.done}>
              {task.due_date && (
                <p className={isLate(task, today) ? "font-medium text-danger" : ""}>
                  {isLate(task, today) ? "Atrasada, prazo" : "Prazo"} {formatDate(task.due_date)}
                </p>
              )}
              <Link href={`/viagens/${task.trip_id}/tarefas`} className="wrap-anywhere hover:underline">
                {tripName.get(task.trip_id)}
              </Link>
            </TaskCheck>
          </li>
        ))}
        {tasks.length > MAX_TASKS && (
          <li key="mais" className="py-3 text-soft">
            E mais {tasks.length - MAX_TASKS}, na aba Tarefas de cada viagem.
          </li>
        )}
      </Section>
    </div>
  );
}

function Section({
  title,
  total,
  empty,
  children,
}: {
  title: string;
  total?: string;
  empty?: string;
  children: React.ReactNode;
}) {
  const items = [children].flat(2).filter(Boolean);
  return (
    <section className="space-y-3">
      <h2 className="flex justify-between gap-4 text-lg font-semibold">
        <span>{title}</span>
        {total && <span className="tabular-nums">{total}</span>}
      </h2>
      {items.length ? <ul className="panel divide-y divide-line px-5">{items}</ul> : <p className="text-soft">{empty}</p>}
    </section>
  );
}
