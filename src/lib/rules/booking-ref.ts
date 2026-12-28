import { z } from "zod";
import type { Bookings } from "./itinerary";

/** Ligação opcional de uma despesa ou documento a uma reserva: "transport:<id>" nos formulários. */
export type BookingRef = { transport_id: string | null; lodging_id: string | null; activity_id: string | null };

export const bookingRefSchema = z
  .string()
  .regex(/^((transport|lodging|activity):[0-9a-f-]{36})?$/, "Escolha uma reserva da lista.")
  .transform((value): BookingRef => {
    const [kind, id] = value.split(":");
    return {
      transport_id: kind === "transport" ? id : null,
      lodging_id: kind === "lodging" ? id : null,
      activity_id: kind === "activity" ? id : null,
    };
  });

export function bookingValue(ref: BookingRef | undefined): string {
  if (ref?.transport_id) return `transport:${ref.transport_id}`;
  if (ref?.lodging_id) return `lodging:${ref.lodging_id}`;
  if (ref?.activity_id) return `activity:${ref.activity_id}`;
  return "";
}

/** Opções para o campo "Reserva relacionada". */
export const bookingOptions = ({ transports, lodgings, activities }: Bookings): Record<string, string> => ({
  "": "Nenhuma",
  ...Object.fromEntries([
    ...transports.map((t) => [`transport:${t.id}`, `${t.origin} a ${t.destination}`]),
    ...lodgings.map((l) => [`lodging:${l.id}`, l.name]),
    ...activities.map((a) => [`activity:${a.id}`, a.title]),
  ]),
});
