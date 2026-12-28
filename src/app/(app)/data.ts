import "server-only";
import type { Bookings } from "@/lib/rules/itinerary";
import { requireUser } from "@/lib/supabase/server";

/** Reservas de todas as viagens que ainda não terminaram. */
export async function listCurrentBookings(now: string): Promise<Bookings> {
  const { supabase } = await requireUser();
  // Um dia de folga: em alguns fusos ainda é ontem.
  const yesterday = new Date(Date.parse(now) - 86_400_000).toISOString().slice(0, 10);
  const [transports, lodgings, activities] = await Promise.all([
    supabase.from("transports").select("*").gte("departure_at", now).order("departure_at"),
    supabase.from("lodgings").select("*").gte("check_out_at", now).order("check_in_at"),
    supabase.from("activities").select("*").gte("date", yesterday).order("date"),
  ]);
  const error = transports.error ?? lodgings.error ?? activities.error;
  if (error) throw error;
  return { transports: transports.data!, lodgings: lodgings.data!, activities: activities.data! };
}
