import Link from "next/link";
import { KeepOffline } from "@/components/offline";
import { StatusBadge } from "@/components/status-badge";
import { formatDate } from "@/lib/rules/dates";
import { renderedAt } from "@/lib/supabase/server";
import { listDocuments } from "../../../documentos/data";
import { getTrip } from "../../data";
import { Tabs } from "../tabs";

export default async function TripLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [trip, documents] = await Promise.all([getTrip(id), listDocuments(id)]);
  return (
    <div className="space-y-6">
      <Link href="/viagens" className="inline-block text-accent underline">
        Todas as viagens
      </Link>
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="min-w-0 text-2xl font-semibold wrap-anywhere">{trip.name}</h1>
          <StatusBadge status={trip.status} />
        </div>
        <p className="mt-1 text-soft tabular-nums">
          {formatDate(trip.start_date)} a {formatDate(trip.end_date)}
        </p>
      </div>
      <Tabs tripId={trip.id} />
      <KeepOffline trip={trip.id} documents={documents.map((d) => d.id)} stamp={renderedAt()} />
      {children}
    </div>
  );
}
