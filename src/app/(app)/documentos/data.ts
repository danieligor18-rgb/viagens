import "server-only";
import { cache } from "react";
import { requireUser } from "@/lib/supabase/server";

export const listDocuments = cache(async (tripId: string) => {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("documents").select("*").eq("trip_id", tripId).order("name").order("id");
  if (error) throw error;
  return data;
});
