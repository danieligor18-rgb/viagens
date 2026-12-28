import { getToday, requireUser } from "@/lib/supabase/server";

const PAGE = 1000;

/** Todas as tabelas. Cotação e IOF saem como texto, para não perder casas decimais. */
const TABLES = {
  perfil: ["profiles", "*, default_iof_percent::text", "user_id"],
  viajantes: ["travelers", "*", "id"],
  viagens: ["trips", "*", "id"],
  viajantes_por_viagem: ["trip_travelers", "*", "trip_id,traveler_id"],
  transportes: ["transports", "*", "id"],
  hospedagens: ["lodgings", "*", "id"],
  atividades: ["activities", "*", "id"],
  despesas: ["expenses", "*, exchange_rate::text, iof_percent::text", "id"],
  parcelas: ["installments", "*", "id"],
  orcamento_por_categoria: ["category_budgets", "*", "trip_id,category"],
  documentos: ["documents", "*", "id"],
  tarefas: ["tasks", "*", "id"],
  modelos_de_checklist: ["checklists", "*", "id"],
} as const;

export async function GET() {
  const { supabase } = await requireUser();
  const load = async ([table, columns, order]: (typeof TABLES)[keyof typeof TABLES]) => {
    const all: Record<string, unknown>[] = [];
    for (;;) {
      let query = supabase.from(table).select(columns as "*");
      for (const column of order.split(",")) query = query.order(column as "user_id");
      const { data, error } = await query.range(all.length, all.length + PAGE - 1);
      if (error) throw error;
      all.push(...data.map((row) => Object.fromEntries(Object.entries(row).filter(([key]) => key !== "user_id"))));
      if (data.length < PAGE) return all;
    }
  };
  const [today, ...tables] = await Promise.all([getToday(), ...Object.values(TABLES).map(load)]);
  const body = {
    formato: 1,
    exportado_em: new Date().toISOString(),
    observacao:
      "Valores terminados em _cents e _minor estão na menor unidade da moeda (centavos, no real). Horários em UTC. Os arquivos dos documentos não estão incluídos.",
    ...Object.fromEntries(Object.keys(TABLES).map((name, index) => [name, tables[index]])),
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="viagens-${today}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}
