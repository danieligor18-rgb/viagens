import type { Metadata } from "next";
import Link from "next/link";
import { CopyButton } from "@/components/copy-button";
import { StatusBadge } from "@/components/status-badge";
import { TRANSPORT_TYPES, type TransportType } from "@/lib/rules/bookings";
import { timeZoneName } from "@/lib/rules/cities";
import { formatDateTime } from "@/lib/rules/dates";
import { groupConnections, lodgingOutside, transportOutside, type Lodging, type Transport } from "@/lib/rules/itinerary";
import { plural } from "@/lib/rules/text";
import { formatDuration, toLocal } from "@/lib/rules/timezones";
import { listDocuments } from "../../../../documentos/data";
import { getBookings, getTrip } from "../../../data";
import { OutsideNotice, TransportTimes } from "../../transport-times";

export const metadata: Metadata = { title: "Reservas" };

type Document = Awaited<ReturnType<typeof listDocuments>>[number];
type Trip = Awaited<ReturnType<typeof getTrip>>;
const cancelledLast = (a: { status: string }, b: { status: string }) =>
  Number(a.status === "cancelada") - Number(b.status === "cancelada");

export default async function BookingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [trip, { transports, lodgings }, documents] = await Promise.all([getTrip(id), getBookings(id), listDocuments(id)]);
  const groups = groupConnections(transports).sort((a, b) => cancelledLast(a[0], b[0]));

  return (
    <div className="space-y-10">
      <Section title="Transportes" add="Novo transporte" href={`/viagens/${id}/transportes/novo`} empty="Nenhum transporte cadastrado.">
        {groups.map((group) => (
          <TransportCard key={group[0].id} group={group} trip={trip} documents={documents} />
        ))}
      </Section>
      <Section title="Hospedagens" add="Nova hospedagem" href={`/viagens/${id}/hospedagens/novo`} empty="Nenhuma hospedagem cadastrada.">
        {[...lodgings].sort(cancelledLast).map((lodging) => (
          <LodgingCard key={lodging.id} lodging={lodging} trip={trip} documents={documents} />
        ))}
      </Section>
    </div>
  );
}

function Section({ title, add, href, empty, children }: { title: string; add: string; href: string; empty: string; children: React.ReactNode[] }) {
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        <Link href={href} className="btn">
          {add}
        </Link>
      </div>
      {children.length ? <ul className="space-y-4">{children}</ul> : <p className="text-soft">{empty}</p>}
    </section>
  );
}

function Details({ items }: { items: [string, string][] }) {
  const filled = items.filter(([, value]) => value);
  if (!filled.length) return null;
  return (
    <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
      {filled.map(([term, value]) => (
        <div key={term} className="flex min-w-0 gap-1.5">
          <dt className="text-soft">{term}</dt>
          <dd className="min-w-0 wrap-anywhere whitespace-pre-wrap">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function DocumentLinks({ documents }: { documents: Document[] }) {
  if (!documents.length) return null;
  return (
    <ul className="flex flex-wrap gap-3">
      {documents.map((document) => (
        <li key={document.id} className="min-w-0">
          <a href={`/documentos/${document.id}`} target="_blank" rel="noreferrer" className="btn wrap-anywhere">
            Abrir {document.name}
          </a>
        </li>
      ))}
    </ul>
  );
}

function TransportCard({ group, trip, documents }: { group: Transport[]; trip: Trip; documents: Document[] }) {
  const first = group[0];
  const last = group[group.length - 1];
  return (
    <li className="panel space-y-4 p-5">
      {group.length > 1 && (
        <p className="font-semibold wrap-anywhere">
          {first.origin} a {last.destination}: {plural(group.length - 1, "conexão", "conexões")},{" "}
          {formatDuration(first.departure_at, last.arrival_at)} no total
        </p>
      )}
      {group.map((transport, index) => (
        <div key={transport.id} className="space-y-3">
          {index > 0 && (
            <p className="rounded bg-page px-3 py-2 text-sm">
              Conexão em {transport.origin}: {formatDuration(group[index - 1].arrival_at, transport.departure_at)}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="min-w-0 font-medium wrap-anywhere">
              {[TRANSPORT_TYPES[transport.type as TransportType], transport.company, transport.number].filter(Boolean).join(" ")}
            </h3>
            <StatusBadge status={transport.status} />
          </div>
          {transport.status !== "cancelada" && transportOutside(transport, trip) && <OutsideNotice />}
          <TransportTimes transport={transport} />
          <Details
            items={[
              ["Assento", transport.seat],
              ["Bagagem", transport.baggage],
              ["Notas", transport.notes],
            ]}
          />
          <DocumentLinks documents={documents.filter((d) => d.transport_id === transport.id)} />
          <Link href={`/viagens/${trip.id}/transportes/${transport.id}`} className="inline-block py-1 text-accent underline">
            Editar {group.length > 1 ? "trecho" : "transporte"}
          </Link>
        </div>
      ))}
      <div className="flex flex-wrap gap-3 border-t border-line pt-4">
        {first.locator && <CopyButton value={first.locator} label="localizador" />}
        {last.status !== "cancelada" && (
          <Link href={`/viagens/${trip.id}/transportes/novo?conexao=${last.id}`} className="btn">
            Adicionar conexão
          </Link>
        )}
      </div>
    </li>
  );
}

function LodgingCard({ lodging, trip, documents }: { lodging: Lodging; trip: Trip; documents: Document[] }) {
  const at = (instant: string) => formatDateTime(toLocal(instant, lodging.timezone));
  const cancelled = lodging.status === "cancelada";
  return (
    <li className="panel space-y-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="min-w-0 font-medium wrap-anywhere">{lodging.name}</h3>
        <StatusBadge status={lodging.status} />
      </div>
      {!cancelled && lodgingOutside(lodging, trip) && <OutsideNotice />}
      <dl className="grid gap-3 tabular-nums sm:grid-cols-2">
        <div>
          <dt className="text-sm text-soft">Check-in</dt>
          <dd>{at(lodging.check_in_at)}</dd>
        </div>
        <div>
          <dt className="text-sm text-soft">Check-out</dt>
          <dd>{at(lodging.check_out_at)}</dd>
        </div>
      </dl>
      {lodging.free_cancel_until && !cancelled && (
        <p className="tabular-nums">
          Cancelamento grátis até {at(lodging.free_cancel_until)} (hora de {timeZoneName(lodging.timezone)})
        </p>
      )}
      <Details
        items={[
          ["Endereço", lodging.address],
          ["Contato", lodging.contact],
          ["Notas", lodging.notes],
        ]}
      />
      <DocumentLinks documents={documents.filter((d) => d.lodging_id === lodging.id)} />
      <div className="flex flex-wrap items-center gap-4">
        {lodging.reservation_code && <CopyButton value={lodging.reservation_code} label="código da reserva" />}
        <Link href={`/viagens/${trip.id}/hospedagens/${lodging.id}`} className="inline-block py-1 text-accent underline">
          Editar hospedagem
        </Link>
      </div>
    </li>
  );
}
