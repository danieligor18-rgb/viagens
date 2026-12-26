import { beforeAll, describe, expect, it } from "vitest";
import { anonClient, clientFor, localSupabase, resetUsers } from "../local-supabase";

const status = localSupabase();
const DONA = "dona@rls.local";
const OUTRA = "outra@rls.local";
const TABLES = ["profiles", "trips", "travelers", "trip_travelers"] as const;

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

  it("excluir a viagem mantém o viajante", async () => {
    const { data: id } = await owner.client
      .rpc("save_trip", { ...trip, p_name: "Temporária", p_traveler_ids: [travelerId] })
      .throwOnError();
    await owner.client.from("trips").delete().eq("id", id).throwOnError();
    expect((await owner.client.from("trip_travelers").select().eq("trip_id", id)).data).toEqual([]);
    expect((await owner.client.from("travelers").select().eq("id", travelerId)).data).toHaveLength(1);
  });
});
