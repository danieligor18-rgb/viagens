import { beforeAll, describe, expect, it } from "vitest";
import { anonClient, clientFor, localSupabase, resetUsers } from "../local-supabase";

const status = localSupabase();
const DONA = "dona@rls.local";
const OUTRA = "outra@rls.local";
const BOOKINGS = ["transports", "lodgings", "activities"] as const;
const ORGANIZER = ["documents", "tasks", "checklists"] as const;
const FINANCE = ["expenses", "installments", "category_budgets"] as const;
const TABLES = ["profiles", "trips", "travelers", "trip_travelers", ...BOOKINGS, ...FINANCE, ...ORGANIZER] as const;

const transport = {
  type: "voo",
  origin: "GRU",
  destination: "LIS",
  departure_at: "2027-05-01T20:00:00Z",
  departure_tz: "America/Sao_Paulo",
  arrival_at: "2027-05-02T06:00:00Z",
  arrival_tz: "Europe/Lisbon",
  status: "confirmada",
};
const lodging = {
  name: "Hotel",
  timezone: "Europe/Lisbon",
  check_in_at: "2027-05-02T14:00:00Z",
  check_out_at: "2027-05-05T10:00:00Z",
  status: "confirmada",
};
const activity = { title: "Museu", date: "2027-05-03", timezone: "Europe/Lisbon", status: "confirmada" };

const expense = {
  description: "Passagem",
  category: "passagem",
  date: "2027-01-31",
  amount_minor: 10000,
  currency: "BRL",
  exchange_rate: "1",
  iof_percent: "0",
  total_cents: 10000,
  payment_method: "credito",
  transport_id: null as string | null,
  lodging_id: null,
  activity_id: null,
  notes: "",
};
const total = [{ number: 1, due_date: "2027-01-31", amount_cents: 10000 }];

const pdf = new Blob(["%PDF-1.4"], { type: "application/pdf" });
const file = { name: "Cartão", mime_type: "application/pdf", size_bytes: 8 };

const trip = {
  p_name: "Lisboa",
  p_destinations: ["Lisboa"],
  p_start_date: "2027-05-01",
  p_end_date: "2027-05-10",
  p_purpose: "lazer",
  p_status: "planejada",
  p_budget_cents: 1000000,
  p_notes: "",
};

let owner: Awaited<ReturnType<typeof clientFor>>;
let other: Awaited<ReturnType<typeof clientFor>>;
let tripId: string;
let travelerId: string;
let expenseId: string;
let path: string;

beforeAll(async () => {
  await resetUsers(status, [DONA, OUTRA]);
  [owner, other] = await Promise.all([clientFor(status, DONA), clientFor(status, OUTRA)]);
  await owner.client.from("profiles").insert({ name: "Dona" }).throwOnError();
  const traveler = await owner.client.from("travelers").insert({ name: "Caio" }).select().single().throwOnError();
  travelerId = traveler.data.id;
  const saved = await owner.client.rpc("save_trip", { ...trip, p_traveler_ids: [travelerId] }).throwOnError();
  tripId = saved.data;
  await owner.client.from("transports").insert({ ...transport, trip_id: tripId }).throwOnError();
  await owner.client.from("lodgings").insert({ ...lodging, trip_id: tripId }).throwOnError();
  await owner.client.from("activities").insert({ ...activity, trip_id: tripId }).throwOnError();
  const created = await owner.client
    .rpc("save_expense", { p_expense: { ...expense, trip_id: tripId }, p_installments: total, p_first_paid_on: "2027-01-31" })
    .throwOnError();
  expenseId = created.data;
  await owner.client
    .rpc("save_category_budgets", { p_trip_id: tripId, p_budgets: [{ category: "passagem", amount_cents: 500 }] })
    .throwOnError();
  const { data } = await owner.client.auth.getUser();
  path = `${data.user!.id}/${tripId}/cartao.pdf`;
  const upload = await owner.client.storage.from("documentos").upload(path, pdf);
  if (upload.error) throw upload.error;
  await owner.client.from("documents").insert({ ...file, path, trip_id: tripId }).throwOnError();
  await owner.client.from("tasks").insert({ title: "Passaporte", trip_id: tripId }).throwOnError();
  await owner.client.from("checklists").insert({ name: "Mala", items: ["Meias"] }).throwOnError();
});

describe("isolamento entre usuários", () => {
  it.each(TABLES)("%s: a dona vê, a outra não, visitante é barrado", async (table) => {
    expect((await owner.client.from(table).select("*")).data).toHaveLength(1);
    expect((await other.client.from(table).select("*")).data).toEqual([]);
    expect((await anonClient(status).from(table).select("*")).error?.code).toBe("42501");
  });

  it("a outra não altera nem exclui", async () => {
    for (const [table, id] of [["trips", tripId], ["travelers", travelerId]] as const) {
      expect((await other.client.from(table).update({ name: "x" }).eq("id", id).select()).data).toEqual([]);
      expect((await other.client.from(table).delete().eq("id", id).select()).data).toEqual([]);
    }
    const update = await other.client.rpc("save_trip", { ...trip, p_id: tripId, p_name: "x", p_traveler_ids: [] });
    expect(update.error?.code).toBe("P0002");
    const { data } = await owner.client.from("trips").select("name, travelers(name)").single().throwOnError();
    expect(data).toEqual({ name: "Lisboa", travelers: [{ name: "Caio" }] });
  });

  it("a outra não grava em nome da dona nem usa o viajante dela", async () => {
    const forged = await other.client.from("travelers").insert({ name: "x", user_id: owner.userId });
    expect(forged.error?.code).toBe("42501");
    const linked = await other.client.rpc("save_trip", { ...trip, p_traveler_ids: [travelerId] });
    expect(linked.error?.code).toBe("23503");
    // A gravação é tudo ou nada: a viagem também não ficou salva.
    expect((await other.client.from("trips").select("id")).data).toEqual([]);
  });

  it("a outra não altera, não exclui nem cria reservas na viagem da dona", async () => {
    for (const table of BOOKINGS) {
      const update = other.client.from(table).update({ notes: "x" }).eq("trip_id", tripId).select();
      expect((await update).data, table).toEqual([]);
      expect((await other.client.from(table).delete().eq("trip_id", tripId).select()).data, table).toEqual([]);
      expect((await owner.client.from(table).select("notes")).data, table).toEqual([{ notes: "" }]);
    }
    const created = await Promise.all([
      other.client.from("transports").insert({ ...transport, trip_id: tripId }),
      other.client.from("lodgings").insert({ ...lodging, trip_id: tripId }),
      other.client.from("activities").insert({ ...activity, trip_id: tripId }),
    ]);
    expect(created.map((r) => r.error?.code)).toEqual(["23503", "23503", "23503"]);
  });

  it("a outra não mexe no financeiro da dona", async () => {
    const mine = { ...expense, trip_id: tripId };
    const insert = await other.client.rpc("save_expense", { p_expense: mine, p_installments: total });
    expect(insert.error?.code).toBe("23503");
    const update = await other.client.rpc("save_expense", { p_expense: mine, p_installments: total, p_id: expenseId });
    expect(update.error?.code).toBe("P0002");
    const budgets = await other.client.rpc("save_category_budgets", {
      p_trip_id: tripId,
      p_budgets: [{ category: "passagem", amount_cents: 1 }],
    });
    expect(budgets.error?.code).toBe("23503");
    const pay = await other.client.from("installments").update({ paid_on: null }).eq("expense_id", expenseId).select();
    expect(pay.data).toEqual([]);
    expect((await other.client.from("expenses").delete().eq("id", expenseId).select()).data).toEqual([]);
    expect((await owner.client.from("category_budgets").select("amount_cents")).data).toEqual([{ amount_cents: 500 }]);
    for (const fn of ["save_expense", "save_category_budgets"] as const) {
      const args = { p_expense: mine, p_installments: total, p_trip_id: tripId, p_budgets: [] };
      expect((await anonClient(status).rpc(fn, args as never)).error, fn).not.toBeNull();
    }
  });

  it("a outra não mexe em documentos, tarefas e modelos da dona", async () => {
    for (const table of ORGANIZER) {
      const { data } = await owner.client.from(table).select("id").single().throwOnError();
      expect((await other.client.from(table).delete().eq("id", data.id).select()).data, table).toEqual([]);
    }
    expect((await other.client.from("tasks").update({ done: true }).eq("trip_id", tripId).select()).data).toEqual([]);
    expect((await other.client.from("tasks").insert({ title: "x", trip_id: tripId })).error?.code).toBe("23503");
    const { data } = await other.client.auth.getUser();
    const mine = { ...file, trip_id: tripId };
    const own = await other.client.from("documents").insert({ ...mine, path: `${data.user!.id}/${tripId}/x.pdf` });
    expect(own.error?.code).toBe("23503");
    // Nem apontar um documento próprio para o arquivo da dona.
    expect((await other.client.from("documents").insert({ ...mine, path: `${path}2` })).error?.code).toBe("23514");
  });

  it("arquivos: só a dona lê, lista, envia e apaga na própria pasta", async () => {
    const mine = owner.client.storage.from("documentos");
    const folder = path.slice(0, path.lastIndexOf("/"));
    expect(await (await mine.download(path)).data!.text()).toBe("%PDF-1.4");
    for (const [who, client] of [["outra", other.client], ["visitante", anonClient(status)]] as const) {
      const bucket = client.storage.from("documentos");
      expect((await bucket.download(path)).error, who).not.toBeNull();
      expect((await bucket.createSignedUrl(path, 60)).error, who).not.toBeNull();
      expect((await bucket.createSignedUploadUrl(`${folder}/novo.pdf`)).error, who).not.toBeNull();
      expect((await bucket.upload(`${folder}/novo.pdf`, pdf)).error, who).not.toBeNull();
      expect((await bucket.list(folder)).data ?? [], who).toEqual([]);
      expect((await bucket.remove([path])).data ?? [], who).toEqual([]);
    }
    const publicUrl = mine.getPublicUrl(path).data.publicUrl;
    expect((await fetch(publicUrl)).ok).toBe(false);
    expect((await mine.list(folder)).data).toHaveLength(1);
  });

  it("não aceita cadastro público", async () => {
    const { error } = await anonClient(status).auth.signUp({ email: "x@rls.local", password: "senha-qualquer-123" });
    expect(error?.code).toBe("signup_disabled");
  });
});

describe("regras no banco", () => {
  it("recusa fim anterior ao início", async () => {
    const { error } = await owner.client.rpc("save_trip", { ...trip, p_end_date: "2027-04-30", p_traveler_ids: [] });
    expect(error?.code).toBe("23514");
  });

  it("recusa chegada antes da partida, check-out antes do check-in e link perigoso", async () => {
    const results = await Promise.all([
      owner.client.from("transports").insert({ ...transport, trip_id: tripId, arrival_at: transport.departure_at }),
      owner.client.from("lodgings").insert({ ...lodging, trip_id: tripId, check_out_at: lodging.check_in_at }),
      owner.client.from("activities").insert({ ...activity, trip_id: tripId, link: "javascript:alert(1)" }),
    ]);
    expect(results.map((r) => r.error?.code)).toEqual(["23514", "23514", "23514"]);
  });

  it("arquivos: recusa outros tipos e acima de 10 MB", async () => {
    const bucket = owner.client.storage.from("documentos");
    const html = new Blob(["<script>"], { type: "text/html" });
    expect((await bucket.upload(`${path}.html`, html)).error).not.toBeNull();
    const big = new Blob([new Uint8Array(10 * 1024 * 1024 + 1)], { type: "application/pdf" });
    expect((await bucket.upload(`${path}-grande.pdf`, big)).error).not.toBeNull();
  });

  it("a soma das parcelas tem de ser o total, na função e fora dela", async () => {
    const short = [{ ...total[0], amount_cents: 9999 }];
    const mine = { ...expense, trip_id: tripId };
    expect((await owner.client.rpc("save_expense", { p_expense: mine, p_installments: short })).error?.code).toBe("23514");
    expect((await owner.client.rpc("save_expense", { p_expense: mine, p_installments: [] })).error?.code).toBe("23514");
    const direct = await owner.client.from("installments").update({ amount_cents: 1 }).eq("expense_id", expenseId);
    expect(direct.error?.code).toBe("23514");
    expect((await owner.client.from("installments").delete().eq("expense_id", expenseId)).error?.code).toBe("23514");
  });

  it("alterar a despesa mantém os pagamentos, e excluir a reserva mantém a despesa", async () => {
    const parts = [1, 2, 3].map((number) => ({
      number,
      due_date: `2027-0${number}-28`,
      amount_cents: number === 3 ? 3334 : 3333,
    }));
    const booking = await owner.client
      .from("transports").insert({ ...transport, trip_id: tripId }).select("id").single().throwOnError();
    const p_expense = { ...expense, trip_id: tripId, transport_id: booking.data.id };
    await owner.client.rpc("save_expense", { p_expense, p_installments: parts, p_id: expenseId }).throwOnError();
    await owner.client.from("transports").delete().eq("id", booking.data.id).throwOnError();
    const { data } = await owner.client
      .from("expenses")
      .select("transport_id, installments(number, amount_cents, paid_on)")
      .eq("id", expenseId)
      .order("number", { referencedTable: "installments" })
      .single()
      .throwOnError();
    expect(data).toEqual({
      transport_id: null,
      installments: [
        { number: 1, amount_cents: 3333, paid_on: "2027-01-31" },
        { number: 2, amount_cents: 3333, paid_on: null },
        { number: 3, amount_cents: 3334, paid_on: null },
      ],
    });
  });

  it("guarda a cotação exata e recusa reserva de outra viagem", async () => {
    const second = await owner.client.rpc("save_trip", { ...trip, p_traveler_ids: [] }).throwOnError();
    const { data: booking } = await owner.client.from("transports").select("id").eq("trip_id", tripId).limit(1).single().throwOnError();
    const mine = { ...expense, trip_id: second.data, currency: "USD", exchange_rate: "5.43210987", total_cents: 10000 };
    const wrong = await owner.client.rpc("save_expense", {
      p_expense: { ...mine, transport_id: booking.id },
      p_installments: total,
    });
    expect(wrong.error?.code).toBe("23503");
    const saved = await owner.client.rpc("save_expense", { p_expense: mine, p_installments: total }).throwOnError();
    const { data } = await owner.client
      .from("expenses").select("exchange_rate::text").eq("id", saved.data).single().throwOnError();
    expect(data.exchange_rate).toBe("5.43210987");
    await owner.client.from("trips").delete().eq("id", second.data).throwOnError();
    expect((await owner.client.from("installments").select().eq("expense_id", saved.data)).data).toEqual([]);
  });

  it("excluir a viagem apaga as reservas e mantém o viajante", async () => {
    const { data: id } = await owner.client
      .rpc("save_trip", { ...trip, p_name: "Temporária", p_traveler_ids: [travelerId] })
      .throwOnError();
    await owner.client.from("activities").insert({ ...activity, trip_id: id }).throwOnError();
    await owner.client.from("trips").delete().eq("id", id).throwOnError();
    expect((await owner.client.from("activities").select().eq("trip_id", id)).data).toEqual([]);
    expect((await owner.client.from("trip_travelers").select().eq("trip_id", id)).data).toEqual([]);
    expect((await owner.client.from("travelers").select().eq("id", travelerId)).data).toHaveLength(1);
  });

  it("excluir o usuário apaga tudo o que era dele", async () => {
    await expect(resetUsers(status, [DONA])).resolves.toBeUndefined();
    const again = await clientFor(status, DONA);
    expect((await again.client.from("expenses").select()).data).toEqual([]);
  });
});
