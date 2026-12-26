import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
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
