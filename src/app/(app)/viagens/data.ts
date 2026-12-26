import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import type { Bookings } from "@/lib/rules/itinerary";
import { requireUser } from "@/lib/supabase/server";

export async function listTrips() {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("trips")
    .select("id, name, destinations, start_date, end_date, status, budget_cents")
    .order("start_date", { ascending: false })
    .order("name");
  if (error) throw error;
  return data;
}

/** Viagem com viajantes. Inexistente ou de outro usuário dão no mesmo: não encontrada. */
export const getTrip = cache(async (id: string) => {
  if (!z.uuid().safeParse(id).success) notFound();
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("trips")
    .select("*, travelers(id, name)")
    .eq("id", id)
    .order("name", { referencedTable: "travelers" })
    .maybeSingle();
  if (error) throw error;
  if (!data) notFound();
  return data;
});

export async function listTravelers() {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("travelers").select("id, name, trips(id, name)").order("name");
  if (error) throw error;
  return data;
}

/** Transportes, hospedagens e atividades da viagem, em ordem de data. */
export const getBookings = cache(async (tripId: string): Promise<Bookings> => {
  const { supabase } = await requireUser();
  const [transports, lodgings, activities] = await Promise.all([
    supabase.from("transports").select("*").eq("trip_id", tripId).order("departure_at"),
    supabase.from("lodgings").select("*").eq("trip_id", tripId).order("check_in_at"),
    supabase.from("activities").select("*").eq("trip_id", tripId).order("date").order("time", { nullsFirst: true }),
  ]);
  const error = transports.error ?? lodgings.error ?? activities.error;
  if (error) throw error;
  return { transports: transports.data!, lodgings: lodgings.data!, activities: activities.data! };
});

/** Item pelo id da rota: undefined para "novo", 404 se não existir. */
export function findItem<T extends { id: string }>(items: T[], id: string): T | undefined {
  if (id === "novo") return undefined;
  return items.find((item) => item.id === id) ?? notFound();
}
