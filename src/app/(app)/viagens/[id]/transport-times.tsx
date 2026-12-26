import { formatDate } from "@/lib/rules/dates";
import { arrivalLocal, departureLocal, type Transport } from "@/lib/rules/itinerary";
import { dayShift, formatDayShift, formatDuration, localDate, localTime } from "@/lib/rules/timezones";

/** Partida e chegada na hora de cada lugar, com "+1 dia" e a duração real. */
export function TransportTimes({ transport }: { transport: Transport }) {
  const from = departureLocal(transport);
  const to = arrivalLocal(transport);
  const shift = formatDayShift(dayShift(from, to));
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-3 tabular-nums">
      <div className="min-w-0">
        <p className="text-xl font-semibold">{localTime(from)}</p>
        <p className="wrap-anywhere">{transport.origin}</p>
        <p className="text-sm text-soft">{formatDate(localDate(from))}</p>
      </div>
      <p className="pt-1 text-center text-sm text-soft">
        <span className="sr-only">Duração: </span>
        {formatDuration(transport.departure_at, transport.arrival_at)}
        <span aria-hidden className="mt-1 block border-t border-control" />
      </p>
      <div className="min-w-0 text-right">
        <p className="text-xl font-semibold">
          {localTime(to)}
          {shift && <span className="ml-1.5 text-sm font-medium text-warm">{shift}</span>}
        </p>
        <p className="wrap-anywhere">{transport.destination}</p>
        <p className="text-sm text-soft">{formatDate(localDate(to))}</p>
      </div>
    </div>
  );
}

export const OutsideNotice = () => (
  <p className="w-fit rounded bg-warm-wash px-2 py-0.5 text-sm text-warm">Fora do período da viagem</p>
);
