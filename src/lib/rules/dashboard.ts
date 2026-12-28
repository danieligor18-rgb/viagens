import { addDays, tripDays } from "./dates";
import { departureLocal, type Activity, type Bookings, type Lodging, type Transport } from "./itinerary";
import { localDate, toInstant, toLocal } from "./timezones";

type Trip = { id: string; start_date: string; end_date: string; status: string };

/** Viagem em andamento ou a próxima. Canceladas, concluídas e passadas ficam de fora. */
export function nextTrip<T extends Trip>(trips: T[], today: string): T | undefined {
  return trips
    .filter((trip) => trip.end_date >= today && trip.status !== "cancelada" && trip.status !== "concluida")
    .sort((a, b) => a.start_date.localeCompare(b.start_date) || a.end_date.localeCompare(b.end_date))[0];
}

export function countdown(trip: { start_date: string; end_date: string }, today: string): string {
  if (trip.start_date <= today) {
    return `Dia ${tripDays(trip.start_date, today)} de ${tripDays(trip.start_date, trip.end_date)}`;
  }
  const days = tripDays(today, trip.start_date) - 1;
  return days === 1 ? "É amanhã" : `Faltam ${days} dias`;
}

export type Commitment = { key: string; tripId: string; date: string; time: string | null; at: number } & (
  | { kind: "transport"; item: Transport }
  | { kind: "check-in" | "check-out"; item: Lodging }
  | { kind: "activity"; item: Activity }
);

const isActive = (item: { status: string }) => item.status !== "cancelada";

/** Próximas partidas, check-ins, check-outs e atividades, na ordem em que acontecem. */
export function upcoming(bookings: Bookings, now: string): Commitment[] {
  const list: Commitment[] = [];
  const nowAt = Date.parse(now);
  for (const item of bookings.transports.filter(isActive)) {
    const local = departureLocal(item);
    list.push({
      kind: "transport",
      key: item.id,
      tripId: item.trip_id,
      date: localDate(local),
      time: local.slice(11, 16),
      at: Date.parse(item.departure_at),
      item,
    });
  }
  for (const item of bookings.lodgings.filter(isActive)) {
    for (const [kind, instant] of [["check-in", item.check_in_at], ["check-out", item.check_out_at]] as const) {
      const local = toLocal(instant, item.timezone);
      list.push({
        kind,
        key: `${item.id}-${kind}`,
        tripId: item.trip_id,
        date: localDate(local),
        time: local.slice(11, 16),
        at: Date.parse(instant),
        item,
      });
    }
  }
  for (const item of bookings.activities.filter(isActive)) {
    const time = item.time?.slice(0, 5) ?? null;
    // Sem hora, vale o dia inteiro: continua na lista até o dia acabar no lugar da atividade.
    const at = time && toInstant(`${item.date}T${time}`, item.timezone);
    if (!at && item.date < localDate(toLocal(now, item.timezone))) continue;
    list.push({
      kind: "activity",
      key: item.id,
      tripId: item.trip_id,
      date: item.date,
      time,
      at: at ? Date.parse(at) : Math.max(nowAt, Date.parse(`${item.date}T00:00:00Z`)),
      item,
    });
  }
  return list.filter((entry) => entry.at >= nowAt).sort((a, b) => a.at - b.at);
}

/** Parcelas não pagas vencidas ou que vencem nos próximos 30 dias. */
export function dueInstallments<E extends { installments: { due_date: string; paid_on: string | null }[] }>(
  expenses: E[],
  today: string,
) {
  const limit = addDays(today, 30);
  return expenses
    .flatMap((expense) => expense.installments.map((installment: E["installments"][number]) => ({ expense, installment })))
    .filter(({ installment }) => !installment.paid_on && installment.due_date <= limit)
    .sort((a, b) => a.installment.due_date.localeCompare(b.installment.due_date));
}

/** Cancelamentos grátis que ainda valem e terminam em até 7 dias, na data do local. */
export function endingCancellations(lodgings: Lodging[], now: string): Lodging[] {
  return lodgings
    .filter((lodging) => {
      const until = lodging.free_cancel_until;
      if (!until || !isActive(lodging) || Date.parse(until) <= Date.parse(now)) return false;
      const local = (instant: string) => localDate(toLocal(instant, lodging.timezone));
      return local(until) <= addDays(local(now), 7);
    })
    .sort((a, b) => Date.parse(a.free_cancel_until!) - Date.parse(b.free_cancel_until!));
}
