import { describe, expect, it } from "vitest";
import { expensesCsv } from "@/lib/rules/export";
import { groupConnections, type Transport } from "@/lib/rules/itinerary";
import { toBRLCents } from "@/lib/rules/money";
import { sampleTrip } from "@/lib/rules/sample";

const expense = {
  trip_id: "v", description: "Jantar; vinho", category: "alimentacao", date: "2027-04-10", amount_minor: 123456,
  currency: "USD", exchange_rate: "5.43210000", iof_percent: "3.5000", total_cents: 694101, payment_method: "pix",
  notes: 'disse "oi"\nfim',
  installments: [
    { due_date: "2027-04-10", amount_cents: 347050, paid_on: "2027-04-10" },
    { due_date: "2027-05-10", amount_cents: 347051, paid_on: null },
  ],
};

describe("despesas em CSV", () => {
  it("usa ponto e vírgula, vírgula decimal e aspas quando preciso", () => {
    const [header, row] = expensesCsv([expense], () => "Orlando").split("\r\n");
    expect(header.startsWith("\uFEFFViagem;Data;Descrição;")).toBe(true);
    expect(row).toBe(
      'Orlando;10/04/2027;"Jantar; vinho";Alimentação;1234,56;USD;5,4321;3,5;6941,01;3470,50;3470,51;2;Pix;"disse ""oi""\nfim"',
    );
  });
  it("não deixa a planilha executar texto como fórmula, mas mantém negativos como número", () => {
    const refund = { ...expense, description: '=HYPERLINK("x")', notes: "@a", amount_minor: -1000, currency: "JPY" };
    const csv = expensesCsv([refund], () => "+1");
    expect(csv).toContain(`'+1;`);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(csv).toContain(";'@a\r\n");
    expect(csv).toContain(";-1000;JPY;");
  });
});

describe("viagem de exemplo", () => {
  it.each(["2026-12-28", "2027-03-18", "2027-10-20", "2028-02-19"])("é válida começando em %s", (today) => {
    const sample = sampleTrip(today);
    for (const { departure_at, arrival_at } of sample.transports) expect(arrival_at > departure_at).toBe(true);
    expect(groupConnections(sample.transports as unknown as Transport[])).toHaveLength(1);
    for (const { expense: e, installments } of sample.expenses) {
      expect(toBRLCents(e.amount_minor, e.currency, e.exchange_rate, e.iof_percent)).toBe(e.total_cents);
      expect(installments.reduce((sum, i) => sum + i.amount_cents, 0)).toBe(e.total_cents);
    }
  });
});
