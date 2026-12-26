import type { Metadata } from "next";
import Link from "next/link";
import { CopyButton } from "@/components/copy-button";
import { StatusBadge } from "@/components/status-badge";
import { TRANSPORT_TYPES, type TransportType } from "@/lib/rules/bookings";
import { formatWeekday } from "@/lib/rules/dates";
import { arrivalLocal, buildItinerary, departureLocal, type Entry } from "@/lib/rules/itinerary";
import { dayShift, formatDayShift, formatDuration, localTime } from "@/lib/rules/timezones";
import { getBookings, getTrip } from "../../../data";

export const metadata: Metadata = { title: "Roteiro" };

export default async function ItineraryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [trip, bookings] = await Promise.all([getTrip(id), getBookings(id)]);
  const days = buildItinerary(trip, bookings);
  const cancelled = bookings.activities.filter((a) => a.status === "cancelada");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-soft">Horários na hora de cada lugar.</p>
        <Link href={`/viagens/${id}/atividades/novo`} className="btn">
          Nova atividade
        </Link>
      </div>

      <ol className="space-y-6">
        {days.map((day) => (
          <li key={day.date}>
            <div className="mb-2 flex flex-wrap items-baseline gap-x-3">
              <h2 className="font-semibold tabular-nums">{formatWeekday(day.date)}</h2>
              <p className={`text-sm ${day.number ? "text-soft" : "text-warm"}`}>
                {day.number ? `Dia ${day.number}` : "Fora do período da viagem"}
              </p>
            </div>
            {day.entries.length > 0 ? (
              <ul className="panel divide-y divide-line">
                {day.entries.map((entry) => (
                  <EntryRow key={entry.key} entry={entry} tripId={id} />
                ))}
              </ul>
            ) : (
              <Link href={`/viagens/${id}/atividades/novo?data=${day.date}`} className="inline-block py-1 text-soft underline">
                {day.nights.length ? "Dia livre: adicionar atividade" : "Nada marcado: adicionar atividade"}
              </Link>
            )}
            {day.nights.length > 0 && (
              <p className="mt-2 text-sm text-soft wrap-anywhere">
                Noite em {[...new Set(day.nights.map((n) => n.name))].join(", ")}
              </p>
            )}
          </li>
        ))}
      </ol>

      {cancelled.length > 0 && (
        <section>
          <h2 className="mb-2 font-semibold">Atividades canceladas</h2>
          <ul className="space-y-1">
            {cancelled.map((a) => (
              <li key={a.id}>
                <Link href={`/viagens/${id}/atividades/${a.id}`} className="inline-block py-1 text-soft underline wrap-anywhere">
                  {a.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function describe(entry: Entry): { path: string; title: string; detail: string } {
  if (entry.kind === "departure" || entry.kind === "arrival") {
    const t = entry.item;
    const name = [TRANSPORT_TYPES[t.type as TransportType], t.company, t.number].filter(Boolean).join(" ");
    if (entry.kind === "arrival") return { path: "transportes", title: `Chegada em ${t.destination}`, detail: name };
    const from = departureLocal(t);
    const to = arrivalLocal(t);
    const arrival = [`Chega às ${localTime(to)}`, formatDayShift(dayShift(from, to))].filter(Boolean).join(" ");
    return {
      path: "transportes",
      title: `${t.origin} a ${t.destination}`,
      detail: `${name}. ${arrival}, ${formatDuration(t.departure_at, t.arrival_at)} de viagem`,
    };
  }
  if (entry.kind === "activity") {
    return { path: "atividades", title: entry.item.title, detail: entry.item.location };
  }
  const title = `${entry.kind === "check-in" ? "Check-in" : "Check-out"}: ${entry.item.name}`;
  return { path: "hospedagens", title, detail: entry.kind === "check-in" ? entry.item.address : "" };
}

function EntryRow({ entry, tripId }: { entry: Entry; tripId: string }) {
  const { path, title, detail } = describe(entry);
  const link = entry.kind === "activity" && entry.item.link;
  return (
    <li className="flex gap-4 px-4 py-3">
      <p className="w-14 shrink-0 font-semibold tabular-nums">
        {entry.time ?? <span className="text-sm font-normal text-soft">Sem hora</span>}
      </p>
      <div className="min-w-0 flex-1">
        <Link href={`/viagens/${tripId}/${path}/${entry.item.id}`} className="block wrap-anywhere">
          <span className="font-medium">{title}</span>
          {detail && <span className="block text-sm text-soft">{detail}</span>}
        </Link>
        {link && (
          <a href={link} target="_blank" rel="noopener noreferrer" className="inline-block py-1 text-sm text-accent underline">
            Abrir link
          </a>
        )}
        {entry.kind === "activity" && entry.item.reservation_code && (
          <div className="mt-2">
            <CopyButton value={entry.item.reservation_code} label="código da reserva" />
          </div>
        )}
      </div>
      {entry.item.status === "a_confirmar" && (
        <div>
          <StatusBadge status={entry.item.status} />
        </div>
      )}
    </li>
  );
}
