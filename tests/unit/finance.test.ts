import { describe, expect, it } from "vitest";
import { CURRENCIES } from "@/lib/rules/currencies";
import { addMonths, formatMonth } from "@/lib/rules/dates";
import {
  budgetLevel,
  expenseSchema,
  installmentState,
  percentOf,
  splitInstallments,
  suggestTrip,
  sumBy,
  summarize,
} from "@/lib/rules/finance";
import { divideCents, formatDecimal, formatMoney, parseDecimal, parseMoney, toBRLCents } from "@/lib/rules/money";

const amounts = (total: number, count: number) =>
  splitInstallments(total, count, "2027-01-10").map((i) => i.amount_cents);
const dues = (first: string, count: number) => splitInstallments(count, count, first).map((i) => i.due_date);

describe("regra 1: menor unidade da moeda", () => {
  it("respeita as casas de cada moeda", () => {
    expect(parseMoney("1.500", "JPY")).toBe(1500);
    expect(parseMoney("1500,50", "JPY")).toBeNull();
    expect(parseMoney("12,345", "KWD")).toBe(12345);
    expect(parseMoney("12,345", "USD")).toBeNull();
    expect(formatMoney(1500, "JPY")).toBe("JPY\u00a01.500");
    expect(formatMoney(5, "KWD")).toBe("KWD\u00a00,005");
    expect(formatMoney(-123456, "BRL")).toBe("-R$\u00a01.234,56");
  });
  it("não perde centavos que o ponto flutuante perderia", () => {
    expect(parseMoney("1,15", "BRL")).toBe(115);
    expect(parseMoney("4,35", "BRL")).toBe(435);
  });
  it("ida e volta em todas as moedas", () => {
    for (const currency of Object.keys(CURRENCIES)) {
      const shown = formatMoney(1234567, currency).split("\u00a0")[1];
      expect(parseMoney(shown, currency), currency).toBe(1234567);
    }
  });
});

describe("regra 2: conversão", () => {
  it("valor x cotação x (1 + IOF/100)", () => {
    expect(toBRLCents(10000, "USD", "5.4321", "3.5")).toBe(56222); // 562,22235
    expect(toBRLCents(10000, "USD", "5", "0")).toBe(50000);
    expect(toBRLCents(1500, "JPY", "0.036", "0")).toBe(5400);
    expect(toBRLCents(1000, "KWD", "17.5", "0")).toBe(1750);
  });
  it("arredonda meio centavo para longe do zero, com exatidão", () => {
    expect(toBRLCents(1, "USD", "1.5", "0")).toBe(2);
    expect(toBRLCents(-1, "USD", "1.5", "0")).toBe(-2);
    // Em ponto flutuante, 1.005 * 100 = 100.49999999999999.
    expect(toBRLCents(100, "USD", "1.005", "0")).toBe(101);
    expect(toBRLCents(1, "USD", "0.1", "0")).toBe(0);
  });
  it("recusa resultado acima do limite", () => expect(toBRLCents(99999999999, "USD", "100", "0")).toBeNull());
  it("lê cotação e IOF como decimais exatos", () => {
    expect(parseDecimal("5,4321", 8)).toBe("5.4321");
    expect(parseDecimal("0.036", 8)).toBe("0.036");
    expect(parseDecimal("1.234,5", 8)).toBe("1234.5");
    expect(parseDecimal("3,50%", 4)).toBe("3.5");
    expect(parseDecimal("1,123456789", 8)).toBeNull();
    expect(parseDecimal("abc", 8)).toBeNull();
    expect(formatDecimal("5.43210000")).toBe("5,4321");
    expect(formatDecimal("0.0000")).toBe("0");
    expect(formatDecimal("10")).toBe("10");
  });
});

describe("regra 3: parcelas", () => {
  it("R$ 100,00 em 3: 33,33 + 33,33 + 33,34", () => expect(amounts(10000, 3)).toEqual([3333, 3333, 3334]));
  it("a soma é sempre igual ao total", () => {
    for (const total of [1, 5, 9999, 10000, 123457, -10000, 0]) {
      for (const count of [1, 2, 3, 7, 12, 48]) {
        const list = amounts(total, count);
        expect(list).toHaveLength(count);
        expect(list.reduce((a, b) => a + b, 0)).toBe(total);
      }
    }
  });
  it("vencimento no dia 31 cai no último dia dos meses curtos e volta ao 31", () => {
    expect(dues("2027-01-31", 5)).toEqual(["2027-01-31", "2027-02-28", "2027-03-31", "2027-04-30", "2027-05-31"]);
    expect(addMonths("2027-11-30", 3)).toBe("2028-02-29");
    expect(addMonths("2027-12-15", 1)).toBe("2028-01-15");
    expect(formatMonth("2027-04")).toBe("abril de 2027");
  });
});

const parcel = (due_date: string, amount_cents: number, paid_on: string | null = null) => ({ due_date, amount_cents, paid_on });

describe("regra 4: pago e a pagar", () => {
  it("vencida é só antes de hoje", () => {
    expect(installmentState(parcel("2027-04-09", 1), "2027-04-10")).toBe("vencida");
    expect(installmentState(parcel("2027-04-10", 1), "2027-04-10")).toBe("a_pagar");
    expect(installmentState(parcel("2027-04-01", 1, "2027-04-02"), "2027-04-10")).toBe("paga");
  });
  it("soma pelas parcelas", () => {
    const expenses = [
      { total_cents: 300, installments: [parcel("2027-03-10", 100, "2027-03-10"), parcel("2027-04-09", 100), parcel("2027-05-10", 100)] },
      { total_cents: -50, installments: [parcel("2027-04-01", -50, "2027-04-01")] },
    ];
    expect(summarize(expenses, "2027-04-10")).toEqual({ committed: 250, paid: 50, open: 200, overdue: 100 });
  });
});

describe("regra 5: orçamento", () => {
  it("avisa ao atingir 80% e ao passar de 100%", () => {
    expect(budgetLevel(7999, 10000)).toBe("ok");
    expect(budgetLevel(8000, 10000)).toBe("alerta");
    expect(budgetLevel(10000, 10000)).toBe("alerta");
    expect(budgetLevel(10001, 10000)).toBe("estourou");
    expect(budgetLevel(100, null)).toBeNull();
    expect(budgetLevel(0, 0)).toBe("ok");
    expect(budgetLevel(1, 0)).toBe("estourou");
    expect(percentOf(9999, 10000)).toBe(99);
  });
  it("soma por categoria, da maior para a menor", () => {
    const items = [{ c: "a", total_cents: 1 }, { c: "b", total_cents: 5 }, { c: "a", total_cents: 2 }];
    expect(sumBy(items, (i) => i.c)).toEqual([["b", 5], ["a", 3]]);
  });
  it("divide custo por dia e por pessoa", () => {
    expect(divideCents(10000, 3)).toBe(3333);
    expect(divideCents(5, 2)).toBe(3);
    expect(divideCents(-5, 2)).toBe(-3);
  });
});

describe("viagem sugerida", () => {
  const t = (name: string, start_date: string, end_date: string, status = "confirmada") => ({ name, start_date, end_date, status });
  const past = t("passada", "2027-01-01", "2027-01-10");
  const now = t("atual", "2027-04-01", "2027-04-20");
  const next = t("próxima", "2027-06-01", "2027-06-20");
  it("em andamento, depois a próxima, depois a última", () => {
    expect(suggestTrip([next, past, now], "2027-04-20")?.name).toBe("atual");
    expect(suggestTrip([next, past], "2027-04-20")?.name).toBe("próxima");
    expect(suggestTrip([past], "2027-04-20")?.name).toBe("passada");
    expect(suggestTrip([{ ...now, status: "cancelada" }, next], "2027-04-10")?.name).toBe("próxima");
    expect(suggestTrip([], "2027-04-10")).toBeUndefined();
  });
});

const form = {
  trip_id: "7c9e6679-7425-40de-944b-e07fc1f90ae7", description: "", category: "alimentacao", date: "2027-04-10",
  amount: "45,90", refund: "", currency: "BRL", rate: "9", iof: "9", payment_method: "pix", booking: "",
  installments: "1", first_due: "2027-04-10", first_paid: "on", notes: "",
};
const errors = (input: object) => expenseSchema.safeParse({ ...form, ...input }).error?.issues.map((i) => i.path[0]);

describe("formulário de despesa", () => {
  it("em reais, ignora cotação e IOF e usa a categoria como descrição", () => {
    const { expense, installments, firstPaid } = expenseSchema.parse(form);
    expect(expense).toMatchObject({ description: "Alimentação", exchange_rate: "1", iof_percent: "0", total_cents: 4590 });
    expect(installments).toEqual([{ number: 1, due_date: "2027-04-10", amount_cents: 4590 }]);
    expect(firstPaid).toBe(true);
  });
  it("reembolso fica negativo", () => {
    expect(expenseSchema.parse({ ...form, refund: "on" }).expense).toMatchObject({ amount_minor: -4590, total_cents: -4590 });
  });
  it("moeda estrangeira exige cotação", () => {
    expect(errors({ currency: "USD", rate: "" })).toEqual(["rate"]);
    expect(errors({ currency: "USD", rate: "0" })).toEqual(["rate"]);
    expect(errors({ currency: "USD", rate: "5", iof: "101" })).toEqual(["iof"]);
    expect(errors({ currency: "JPY", rate: "0,036" })).toEqual(["amount"]);
  });
  it("recusa valor zero e número de parcelas inválido", () => {
    expect(errors({ amount: "0" })).toEqual(["amount"]);
    expect(errors({ installments: "0" })).toEqual(["installments"]);
    expect(errors({ installments: "49" })).toEqual(["installments"]);
  });
  it("liga a uma reserva", () => {
    const booking = `lodging:${form.trip_id}`;
    expect(expenseSchema.parse({ ...form, booking }).expense).toMatchObject({ lodging_id: form.trip_id, transport_id: null });
  });
});
