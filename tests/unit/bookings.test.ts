import { describe, expect, it } from "vitest";
import { activitySchema, lodgingSchema, transportSchema } from "@/lib/rules/bookings";
import { searchCities, timeZoneName } from "@/lib/rules/cities";
import {
  buildItinerary,
  groupConnections,
  lodgingOutside,
  transportOutside,
  type Activity,
  type Lodging,
  type Transport,
} from "@/lib/rules/itinerary";
import { dayShift, formatDayShift, formatDuration, isTimeZone, toInstant, toLocal } from "@/lib/rules/timezones";

const SP = "America/Sao_Paulo";
const DOHA = "Asia/Qatar";
const TOKYO = "Asia/Tokyo";
const NY = "America/New_York";
const LA = "America/Los_Angeles";

const base = { user_id: "u", trip_id: "v", notes: "", created_at: "", updated_at: "", status: "confirmada" };

/** Trecho a partir das horas locais, como a pessoa digita. */
function flight(id: string, from: [string, string, string], to: [string, string, string], extra = {}): Transport {
  return {
    ...base,
    id,
    type: "voo",
    company: "",
    number: "",
    locator: "",
    seat: "",
    baggage: "",
    origin: from[0],
    departure_at: toInstant(from[1], from[2])!,
    departure_tz: from[2],
    destination: to[0],
    arrival_at: toInstant(to[1], to[2])!,
    arrival_tz: to[2],
    ...extra,
  };
}

const lodging = (id: string, from: string, to: string, timezone: string, extra = {}): Lodging => ({
  ...base,
  id,
  name: id,
  address: "",
  timezone,
  check_in_at: toInstant(from, timezone)!,
  check_out_at: toInstant(to, timezone)!,
  reservation_code: "",
  free_cancel_until: null,
  contact: "",
  ...extra,
});

const activity = (id: string, date: string, time: string | null, timezone: string, extra = {}): Activity => ({
  ...base,
  id,
  title: id,
  date,
  time,
  timezone,
  location: "",
  reservation_code: "",
  link: "",
  ...extra,
});

describe("fusos", () => {
  it("converte ida e volta entre hora local e UTC", () => {
    expect(toInstant("2027-04-15T23:55", SP)).toBe("2027-04-16T02:55:00.000Z");
    expect(toLocal("2027-04-16T02:55:00Z", SP)).toBe("2027-04-15T23:55");
    expect(toInstant("2027-04-15T00:00", "Asia/Kathmandu")).toBe("2027-04-14T18:15:00.000Z");
    expect(toLocal("2027-04-14T18:15:00+00:00", "Asia/Kathmandu")).toBe("2027-04-15T00:00");
  });

  it("respeita o horário de verão do lugar", () => {
    expect(toInstant("2027-01-10T12:00", NY)).toBe("2027-01-10T17:00:00.000Z");
    expect(toInstant("2027-07-10T12:00", NY)).toBe("2027-07-10T16:00:00.000Z");
    // 14/03/2027: às 2h o relógio pula para 3h.
    expect(toInstant("2027-03-14T02:30", NY)).toBeNull();
    expect(toInstant("2027-03-14T03:00", NY)).toBe("2027-03-14T07:00:00.000Z");
    // 07/11/2027: 1h30 acontece duas vezes; vale a primeira.
    expect(toInstant("2027-11-07T01:30", NY)).toBe("2027-11-07T05:30:00.000Z");
  });

  it("reconhece fusos válidos", () => {
    expect(isTimeZone(TOKYO)).toBe(true);
    expect(isTimeZone("Tóquio")).toBe(false);
    expect(isTimeZone("")).toBe(false);
  });

  it("voo que cruza fusos e chega no dia seguinte", () => {
    const f = flight("1", ["GRU", "2027-04-15T20:30", SP], ["DOH", "2027-04-16T17:00", DOHA]);
    expect(formatDuration(f.departure_at, f.arrival_at)).toBe("14 h 30 min");
    expect(formatDayShift(dayShift("2027-04-15T20:30", "2027-04-16T17:00"))).toBe("+1 dia");
  });

  it("cruzando a linha de data, chega antes de sair no calendário", () => {
    const f = flight("1", ["AKL", "2027-04-16T00:30", "Pacific/Auckland"], ["LAX", "2027-04-15T17:30", LA]);
    expect(formatDuration(f.departure_at, f.arrival_at)).toBe("12 h");
    expect(formatDayShift(dayShift("2027-04-16T00:30", "2027-04-15T17:30"))).toBe("−1 dia");
    expect(formatDayShift(2)).toBe("+2 dias");
    expect(formatDayShift(0)).toBe("");
  });

  it("duração curta", () => expect(formatDuration("2027-01-01T10:00:00Z", "2027-01-01T10:45:00Z")).toBe("45 min"));
});

describe("cidades", () => {
  it("todos os fusos da lista existem", () => {
    for (const city of searchCities("", 1000)) expect(isTimeZone(city.timeZone), city.name).toBe(true);
  });
  it("busca sem acento e prioriza o começo do nome", () => {
    expect(searchCities("toquio")[0]).toEqual({ name: "Tóquio", timeZone: TOKYO });
    expect(searchCities("orlando")[0].timeZone).toBe(NY);
    expect(searchCities("porto").slice(0, 2).map((c) => c.name)).toContain("Porto Alegre");
  });
  it("encontra fusos fora da lista e dá nome a eles", () => {
    expect(searchCities("Dhaka")[0].timeZone).toBe("Asia/Dhaka");
    expect(timeZoneName("Asia/Dhaka")).toBe("Dhaka");
    expect(timeZoneName(TOKYO)).toBe("Tóquio");
  });
});

const validTransport = {
  type: "voo",
  company: "",
  number: "",
  locator: " abc123 ",
  origin: "GRU",
  destination: "NRT",
  departure: "2027-04-15T20:30",
  departure_tz: SP,
  arrival: "2027-04-17T09:00",
  arrival_tz: TOKYO,
  seat: "",
  baggage: "",
  status: "confirmada",
  notes: "",
};
const errors = (result: { error?: { issues: { path: PropertyKey[] }[] } }) =>
  result.error?.issues.map((i) => i.path[0]);

describe("validação das reservas", () => {
  it("transporte vira instantes em UTC", () => {
    expect(transportSchema.parse(validTransport)).toMatchObject({
      locator: "ABC123",
      departure_at: "2027-04-15T23:30:00.000Z",
      arrival_at: "2027-04-17T00:00:00.000Z",
    });
  });
  it("compara a chegada pelo instante real, não pelo relógio", () => {
    const earlierClock = { ...validTransport, departure: "2027-04-15T17:00", departure_tz: TOKYO, arrival: "2027-04-15T11:00", arrival_tz: LA };
    expect(transportSchema.safeParse(earlierClock).success).toBe(true);
    const impossible = { ...validTransport, arrival: "2027-04-16T08:30" };
    expect(errors(transportSchema.safeParse(impossible))).toEqual(["arrival"]);
  });
  it("recusa hora inexistente e fuso inválido", () => {
    const gap = { ...validTransport, departure: "2027-03-14T02:30", departure_tz: NY };
    expect(errors(transportSchema.safeParse(gap))).toEqual(["departure"]);
    expect(errors(transportSchema.safeParse({ ...validTransport, arrival_tz: "" }))).toEqual(["arrival_tz"]);
  });
  it("hospedagem: check-out depois do check-in e cancelamento opcional", () => {
    const value = {
      name: "Hotel", address: "", timezone: TOKYO, check_in: "2027-04-17T15:00", check_out: "2027-04-20T11:00",
      reservation_code: "", free_cancel: "", contact: "", status: "a_confirmar", notes: "",
    };
    expect(lodgingSchema.parse(value).free_cancel_until).toBeNull();
    expect(lodgingSchema.parse({ ...value, free_cancel: "2027-04-10T18:00" }).free_cancel_until).toBe("2027-04-10T09:00:00.000Z");
    expect(errors(lodgingSchema.safeParse({ ...value, check_out: "2027-04-17T11:00" }))).toEqual(["check_out"]);
  });
  it("atividade: hora opcional e link seguro", () => {
    const value = {
      title: "Museu", date: "2027-04-18", time: "", timezone: TOKYO, location: "", reservation_code: "",
      link: "museu.jp/ingresso", status: "confirmada", notes: "",
    };
    expect(activitySchema.parse(value)).toMatchObject({ time: null, link: "https://museu.jp/ingresso" });
    expect(errors(activitySchema.safeParse({ ...value, link: "javascript:alert(1)" }))).toEqual(["link"]);
    expect(errors(activitySchema.safeParse({ ...value, time: "25:00" }))).toEqual(["time"]);
  });
});

const L = { locator: "ABC123" };
const ida1 = flight("ida1", ["São Paulo", "2027-04-15T20:30", SP], ["Doha", "2027-04-16T17:00", DOHA], L);
const ida2 = flight("ida2", ["Doha", "2027-04-16T20:00", DOHA], ["Tóquio", "2027-04-17T12:00", TOKYO], L);
const volta = flight("volta", ["Tóquio", "2027-04-25T22:00", TOKYO], ["São Paulo", "2027-04-26T16:00", SP], L);
const ids = (groups: Transport[][]) => groups.map((g) => g.map((t) => t.id));

describe("conexões", () => {
  it("junta os trechos da ida e separa a volta, mesmo com o mesmo localizador", () => {
    expect(ids(groupConnections([volta, ida2, ida1]))).toEqual([["ida1", "ida2"], ["volta"]]);
  });
  it("bate-volta no mesmo dia não é conexão", () => {
    const go = flight("a", ["São Paulo", "2027-04-15T07:00", SP], ["Rio", "2027-04-15T08:00", SP], L);
    const back = flight("b", ["Rio", "2027-04-15T18:00", SP], ["Sao Paulo", "2027-04-15T19:00", SP], L);
    expect(ids(groupConnections([go, back]))).toEqual([["a"], ["b"]]);
  });
  it("não junta sem localizador nem com trecho cancelado", () => {
    expect(groupConnections([{ ...ida1, locator: "" }, { ...ida2, locator: "" }])).toHaveLength(2);
    expect(groupConnections([ida1, { ...ida2, status: "cancelada" }])).toHaveLength(2);
  });
});

describe("roteiro", () => {
  const trip = { start_date: "2027-04-15", end_date: "2027-04-20" };
  const none = { transports: [], lodgings: [], activities: [] };
  const keys = (date: string, days: ReturnType<typeof buildItinerary>) =>
    days.find((d) => d.date === date)?.entries.map((e) => e.key);

  it("mostra todos os dias da viagem, mesmo vazios", () => {
    const days = buildItinerary(trip, none);
    expect(days.map((d) => d.number)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("põe cada compromisso no dia local e em ordem", () => {
    const days = buildItinerary(trip, {
      transports: [ida1, ida2],
      lodgings: [lodging("hotel", "2027-04-17T15:00", "2027-04-20T11:00", TOKYO)],
      activities: [
        activity("jantar", "2027-04-17", "19:00:00", TOKYO),
        activity("livre", "2027-04-17", null, TOKYO),
      ],
    });
    expect(keys("2027-04-15", days)).toEqual(["ida1-partida"]);
    expect(keys("2027-04-16", days)).toEqual(["ida1-chegada", "ida2-partida"]);
    expect(keys("2027-04-17", days)).toEqual(["livre", "ida2-chegada", "hotel-check-in", "jantar"]);
    expect(keys("2027-04-20", days)).toEqual(["hotel-check-out"]);
    expect(days.filter((d) => d.nights.length).map((d) => d.date)).toEqual(["2027-04-17", "2027-04-18", "2027-04-19"]);
  });

  it("deixa os cancelados de fora", () => {
    const off = { status: "cancelada" };
    const days = buildItinerary(trip, {
      transports: [{ ...ida1, ...off }],
      lodgings: [lodging("hotel", "2027-04-17T15:00", "2027-04-20T11:00", TOKYO, off)],
      activities: [activity("jantar", "2027-04-17", null, TOKYO, off)],
    });
    expect(days.every((d) => !d.entries.length && !d.nights.length)).toBe(true);
  });

  it("aceita e sinaliza reservas fora do período", () => {
    const days = buildItinerary(trip, { ...none, transports: [volta] });
    expect(days.filter((d) => d.number === null).map((d) => d.date)).toEqual(["2027-04-25", "2027-04-26"]);
    expect(transportOutside(volta, trip)).toBe(true);
    expect(transportOutside(ida1, trip)).toBe(false);
    expect(lodgingOutside(lodging("h", "2027-04-18T15:00", "2027-04-21T11:00", TOKYO), trip)).toBe(true);
  });
});
