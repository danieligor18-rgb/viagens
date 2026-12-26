import { beforeAll, describe, expect, it } from "vitest";
import { anonClient, clientFor, localSupabase, resetUsers } from "../local-supabase";

const status = localSupabase();
const DONA = "dona@rls.local";
const OUTRA = "outra@rls.local";
const BOOKINGS = ["transports", "lodgings", "activities"] as const;
const TABLES = ["profiles", "trips", "travelers", "trip_travelers", ...BOOKINGS] as const;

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
});
