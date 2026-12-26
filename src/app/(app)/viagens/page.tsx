import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import { formatDate } from "@/lib/rules/dates";
import { formatBRL } from "@/lib/rules/money";
import { filterTrips, tripYears } from "@/lib/rules/trips";
import { listTrips } from "./data";
import { Filters } from "./filters";

export const metadata: Metadata = { title: "Suas viagens" };

export default async function TripsPage({ searchParams }: PageProps<"/viagens">) {
  const params = await searchParams;
  const one = (key: string) => {
    const value = params[key];
    return typeof value === "string" ? value : "";
  };
  const filter = { search: one("busca"), status: one("status"), year: one("ano") };
  const all = await listTrips();
  const trips = filterTrips(all, filter);
  const years = [...new Set(all.flatMap(tripYears))].sort((a, b) => b - a);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Viagens</h1>
        <Link href="/viagens/nova" className="btn btn-primary">
          Nova viagem
        </Link>
      </div>

      {all.length === 0 ? (
        <div className="panel px-6 py-14 text-center">
          <h2 className="text-lg font-semibold">Para onde vamos?</h2>
          <p className="mt-1 text-soft">Cadastre a primeira viagem, mesmo que ainda seja só uma ideia.</p>
        </div>
      ) : (
        <>
          <Filters key={JSON.stringify(filter)} {...filter} years={years} />
          {trips.length === 0 && (
            <p className="text-soft">
              Nenhuma viagem com esses filtros.{" "}
              <Link href="/viagens" className="text-accent underline">
                Limpar filtros
              </Link>
            </p>
          )}
          <ul className="grid gap-4 sm:grid-cols-2">
            {trips.map((trip) => (
              <li key={trip.id} className="panel relative flex flex-col gap-2 p-5 hover:border-accent">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="min-w-0 text-lg font-semibold wrap-anywhere">
                    <Link href={`/viagens/${trip.id}`} className="after:absolute after:inset-0">
                      {trip.name}
                    </Link>
                  </h2>
                  <StatusBadge status={trip.status} />
                </div>
                {trip.destinations.length > 0 && <p className="wrap-anywhere">{trip.destinations.join(", ")}</p>}
                <p className="mt-auto text-soft tabular-nums">
                  {formatDate(trip.start_date)} a {formatDate(trip.end_date)}
                </p>
                {trip.budget_cents !== null && (
                  <p className="text-sm text-soft tabular-nums">Orçamento: {formatBRL(trip.budget_cents)}</p>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
