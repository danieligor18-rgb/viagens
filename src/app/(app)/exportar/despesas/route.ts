import { expensesCsv } from "@/lib/rules/export";
import { getToday } from "@/lib/supabase/server";
import { listExpenses } from "../../financeiro/data";
import { listTrips } from "../../viagens/data";

export async function GET() {
  const [expenses, trips, today] = await Promise.all([listExpenses(), listTrips(), getToday()]);
  const names = new Map(trips.map((trip) => [trip.id, trip.name]));
  return new Response(expensesCsv(expenses.reverse(), (id) => names.get(id) ?? ""), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="despesas-${today}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
