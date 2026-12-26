import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import { formatDate } from "@/lib/rules/dates";
import { getTrip } from "../../data";
import { Tabs } from "../tabs";

export default async function TripLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const trip = await getTrip((await params).id);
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
      {children}
    </div>
  );
}
