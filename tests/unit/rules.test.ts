import { describe, expect, it } from "vitest";
import { formatDate, isValidDate, tripDays } from "@/lib/rules/dates";
import { formatBRL, formatCents, parseBRL } from "@/lib/rules/money";
import { filterTrips, tripSchema, tripYears } from "@/lib/rules/trips";

describe("dinheiro", () => {
  it.each([
    ["1.234,56", 123456],
    ["1234,5", 123450],
    ["R$ 10", 1000],
    ["1.000", 100000],
    ["1234.56", 123456],
    ["0,29", 29],
    ["999.999.999,99", 99999999999],
  ])("lê %s como %i centavos", (text, cents) => expect(parseBRL(text)).toBe(cents));

  it.each(["", "abc", "-5", "1,234", "1.23.4", "1.000.000.000,00"])("recusa %j", (text) =>
    expect(parseBRL(text)).toBeNull(),
  );

  it("formata em reais", () => {
    expect(formatBRL(123456789)).toBe("R$\u00a01.234.567,89");
    expect(formatCents(5)).toBe("0,05");
    expect(formatCents(-100000)).toBe("-1.000,00");
  });

  it("formatar e ler de volta mantém o valor", () => {
    for (const cents of [0, 1, 29, 100, 99999, 100000, 99999999999]) {
      expect(parseBRL(formatBRL(cents))).toBe(cents);
    }
  });
});

describe("datas", () => {
  it("valida o calendário", () => {
    expect(isValidDate("2028-02-29")).toBe(true);
    expect(isValidDate("2027-02-29")).toBe(false);
    expect(isValidDate("09/03/2027")).toBe(false);
  });
  it("formata em dd/mm/aaaa", () => expect(formatDate("2027-03-09")).toBe("09/03/2027"));
  it("conta o primeiro e o último dia", () => {
    expect(tripDays("2027-01-01", "2027-01-01")).toBe(1);
    expect(tripDays("2028-02-28", "2028-03-01")).toBe(3);
  });
});

const valid = {
  name: " Japão ",
  destinations: "Tóquio, Quioto, , Tóquio",
  start_date: "2027-04-01",
  end_date: "2027-04-15",
  purpose: "lazer",
  status: "planejada",
  budget: "20.000,00",
  notes: "",
  traveler_ids: [],
};

describe("viagem", () => {
  it("limpa e converte os campos", () => {
    expect(tripSchema.parse(valid)).toMatchObject({
      name: "Japão",
      destinations: ["Tóquio", "Quioto"],
      budget: 2000000,
    });
  });
  it("aceita viagem de um dia e sem orçamento", () => {
    const trip = tripSchema.parse({ ...valid, end_date: valid.start_date, budget: "" });
    expect(trip.budget).toBeNull();
  });
  it("recusa fim anterior ao início, mesmo com outro erro no formulário", () => {
    const result = tripSchema.safeParse({ ...valid, name: "", end_date: "2027-03-31" });
    expect(result.error?.issues.map((i) => i.path[0])).toEqual(["name", "end_date"]);
  });
  it("recusa status desconhecido", () => {
    expect(tripSchema.safeParse({ ...valid, status: "x" }).success).toBe(false);
  });
});

describe("busca e filtros", () => {
  const trips = [
    { name: "Japão", destinations: ["Tóquio"], start_date: "2027-04-01", end_date: "2027-04-15", status: "ideia" },
    { name: "Réveillon", destinations: ["Rio"], start_date: "2026-12-28", end_date: "2027-01-02", status: "confirmada" },
  ];
  const names = (f: Parameters<typeof filterTrips>[1]) => filterTrips(trips, f).map((t) => t.name);

  it("ignora acentos e busca nos destinos", () => {
    expect(names({ search: "JAPAO" })).toEqual(["Japão"]);
    expect(names({ search: "toquio" })).toEqual(["Japão"]);
  });
  it("conta a virada do ano nos dois anos", () => {
    expect(tripYears(trips[1])).toEqual([2026, 2027]);
    expect(names({ year: "2026" })).toEqual(["Réveillon"]);
    expect(names({ year: "2027" })).toHaveLength(2);
  });
  it("combina filtros", () => expect(names({ year: "2027", status: "ideia" })).toEqual(["Japão"]));
});
