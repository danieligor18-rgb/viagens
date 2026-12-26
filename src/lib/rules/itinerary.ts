import type { Tables } from "@/lib/supabase/types";
import { normalize } from "./text";
import { localDate, localTime, toInstant, toLocal } from "./timezones";

export type Transport = Tables<"transports">;
export type Lodging = Tables<"lodgings">;
export type Activity = Tables<"activities">;
export type Bookings = { transports: Transport[]; lodgings: Lodging[]; activities: Activity[] };

const DAY = 86_400_000;
const isActive = (item: { status: string }) => item.status !== "cancelada";

export const departureLocal = (t: Transport) => toLocal(t.departure_at, t.departure_tz);
export const arrivalLocal = (t: Transport) => toLocal(t.arrival_at, t.arrival_tz);

/**
 * Agrupa trechos em viagens com conexão. É conexão quando o localizador é o mesmo,
 * a espera é menor que 24 h e o trecho não volta ao ponto de partida (isso é a volta).
 */
export function groupConnections(transports: Transport[]): Transport[][] {
  const sorted = [...transports].sort((a, b) => Date.parse(a.departure_at) - Date.parse(b.departure_at));
  const groups: Transport[][] = [];
  for (const segment of sorted) {
    const group = groups.findLast((g) => {
      const last = g[g.length - 1];
      const wait = Date.parse(segment.departure_at) - Date.parse(last.arrival_at);
      return (
        segment.locator !== "" &&
        segment.locator === last.locator &&
        isActive(segment) &&
        isActive(last) &&
        wait >= 0 &&
        wait < DAY &&
        normalize(segment.destination) !== normalize(g[0].origin)
      );
    });
    if (group) group.push(segment);
    else groups.push([segment]);
  }
  return groups;
}

type Period = { start_date: string; end_date: string };
const outside = (dates: string[], trip: Period) => dates.some((d) => d < trip.start_date || d > trip.end_date);

export const transportOutside = (t: Transport, trip: Period) =>
  outside([departureLocal(t), arrivalLocal(t)].map(localDate), trip);
export const lodgingOutside = (l: Lodging, trip: Period) =>
  outside([l.check_in_at, l.check_out_at].map((at) => localDate(toLocal(at, l.timezone))), trip);
export const activityOutside = (a: Activity, trip: Period) => outside([a.date], trip);

export type Entry = { key: string; time: string | null; sort: number } & (
  | { kind: "departure"; item: Transport }
  | { kind: "arrival"; item: Transport }
  | { kind: "check-in"; item: Lodging }
  | { kind: "check-out"; item: Lodging }
  | { kind: "activity"; item: Activity }
);

export type Day = {
  date: string;
  /** 1 no primeiro dia da viagem; null fora do período. */
  number: number | null;
  entries: Entry[];
  /** Onde se dorme nessa noite. */
  nights: Lodging[];
};

/** Linha do tempo por dia, na data local de cada compromisso. Cancelados ficam de fora. */
export function buildItinerary(trip: Period, bookings: Bookings): Day[] {
  const days = new Map<string, Day>();
  const day = (date: string) => {
    let found = days.get(date);
    if (!found) {
      const inside = date >= trip.start_date && date <= trip.end_date;
      const number = inside ? (Date.parse(date) - Date.parse(trip.start_date)) / DAY + 1 : null;
      days.set(date, (found = { date, number, entries: [], nights: [] }));
    }
    return found;
  };
  const eachDate = (from: string, to: string, visit: (date: string) => void) => {
    for (let at = Date.parse(from); at <= Date.parse(to); at += DAY) visit(new Date(at).toISOString().slice(0, 10));
  };

  // Mostra também os dias livres, exceto em viagens muito longas.
  if (Date.parse(trip.end_date) - Date.parse(trip.start_date) <= 90 * DAY) {
    eachDate(trip.start_date, trip.end_date, day);
  }

  for (const item of bookings.transports.filter(isActive)) {
    const from = departureLocal(item);
    const to = arrivalLocal(item);
    day(localDate(from)).entries.push({
      kind: "departure",
      key: `${item.id}-partida`,
      time: localTime(from),
      sort: Date.parse(item.departure_at),
      item,
    });
    if (localDate(to) !== localDate(from)) {
      day(localDate(to)).entries.push({
        kind: "arrival",
        key: `${item.id}-chegada`,
        time: localTime(to),
        sort: Date.parse(item.arrival_at),
        item,
      });
    }
  }

  for (const item of bookings.lodgings.filter(isActive)) {
    const from = toLocal(item.check_in_at, item.timezone);
    const to = toLocal(item.check_out_at, item.timezone);
    for (const [kind, at, local] of [
      ["check-in", item.check_in_at, from],
      ["check-out", item.check_out_at, to],
    ] as const) {
      day(localDate(local)).entries.push({
        kind,
        key: `${item.id}-${kind}`,
        time: localTime(local),
        sort: Date.parse(at),
        item,
      });
    }
    const lastNight = new Date(Date.parse(localDate(to)) - DAY).toISOString().slice(0, 10);
    // Estadias longas marcam só as noites dentro do período da viagem.
    const first = localDate(from) > trip.start_date ? localDate(from) : trip.start_date;
    const last = lastNight < trip.end_date ? lastNight : trip.end_date;
    eachDate(first, last, (date) => day(date).nights.push(item));
  }

  for (const item of bookings.activities.filter(isActive)) {
    const time = item.time?.slice(0, 5) ?? null;
    const at = time && toInstant(`${item.date}T${time}`, item.timezone);
    day(item.date).entries.push({
      kind: "activity",
      key: item.id,
      time,
      // Sem hora: aparece no começo do dia.
      sort: at ? Date.parse(at) : -Infinity,
      item,
    });
  }

  for (const { entries } of days.values()) {
    entries.sort((a, b) => (a.sort === b.sort ? 0 : a.sort - b.sort));
  }
  return [...days.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
}

/** Fuso provável de uma nova reserva no destino. */
export function suggestTimeZone({ lodgings, transports }: Bookings): string {
  return lodgings.find(isActive)?.timezone ?? transports.find(isActive)?.arrival_tz ?? "America/Sao_Paulo";
}
