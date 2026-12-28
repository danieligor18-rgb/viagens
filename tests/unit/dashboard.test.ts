import { describe, expect, it } from "vitest";
import { countdown, dueInstallments, endingCancellations, nextTrip, upcoming } from "@/lib/rules/dashboard";
import { bookingRefSchema, bookingValue } from "@/lib/rules/booking-ref";
import { fileProblem, formatSize, nameFromFile } from "@/lib/rules/documents";
import type { Activity, Lodging, Transport } from "@/lib/rules/itinerary";
import { byDue, checklistSchema, isLate, newTitles } from "@/lib/rules/tasks";

const trip = (id: string, start_date: string, end_date: string, status = "confirmada") => ({ id, start_date, end_date, status });

describe("próxima viagem", () => {
  const today = "2027-04-10";
  it("prefere a em andamento e ignora canceladas, concluídas e passadas", () => {
    const list = [
      trip("futura", "2027-05-01", "2027-05-05"),
      trip("passada", "2027-04-01", "2027-04-09"),
      trip("cancelada", "2027-04-09", "2027-04-12", "cancelada"),
      trip("concluida", "2027-04-09", "2027-04-12", "concluida"),
    ];
    expect(nextTrip(list, today)?.id).toBe("futura");
    expect(nextTrip([...list, trip("atual", "2027-04-01", "2027-04-10")], today)?.id).toBe("atual");
    expect(nextTrip([], today)).toBeUndefined();
  });
  it("contagem regressiva", () => {
    expect(countdown(trip("", "2027-04-22", "2027-04-30"), today)).toBe("Faltam 12 dias");
    expect(countdown(trip("", "2027-04-11", "2027-04-30"), today)).toBe("É amanhã");
    expect(countdown(trip("", "2027-04-10", "2027-04-19"), today)).toBe("Dia 1 de 10");
    expect(countdown(trip("", "2027-04-01", "2027-04-10"), today)).toBe("Dia 10 de 10");
  });
});

const lodging = (over: Partial<Lodging>) =>
  ({
    id: "h", trip_id: "v", status: "confirmada", timezone: "Asia/Tokyo",
    check_in_at: "2027-04-12T06:00:00Z", check_out_at: "2027-04-14T02:00:00Z", free_cancel_until: null, ...over,
  }) as Lodging;
const activity = (over: Partial<Activity>) =>
  ({ id: "a", trip_id: "v", status: "confirmada", timezone: "Asia/Tokyo", date: "2027-04-10", time: null, ...over }) as Activity;
const flight = (over: Partial<Transport>) =>
  ({
    id: "t", trip_id: "v", status: "confirmada", departure_tz: "America/Sao_Paulo",
    departure_at: "2027-04-11T02:30:00Z", ...over,
  }) as Transport;

describe("próximos compromissos", () => {
  const now = "2027-04-10T14:30:00Z"; // 23:30 em Tóquio
  const keys = (b: Partial<Parameters<typeof upcoming>[0]>, at = now) =>
    upcoming({ transports: [], lodgings: [], activities: [], ...b }, at).map((c) => c.key);
  it("ordena pelo instante e mostra a data local", () => {
    const list = upcoming({ transports: [flight({})], lodgings: [lodging({})], activities: [] }, now);
    expect(list.map((c) => [c.key, c.date, c.time])).toEqual([
      ["t", "2027-04-10", "23:30"],
      ["h-check-in", "2027-04-12", "15:00"],
      ["h-check-out", "2027-04-14", "11:00"],
    ]);
  });
  it("sem o que já passou nem o que foi cancelado", () => {
    expect(keys({ lodgings: [lodging({ check_in_at: "2027-04-09T06:00:00Z" })] })).toEqual(["h-check-out"]);
    expect(keys({ transports: [flight({ status: "cancelada" })] })).toEqual([]);
    expect(keys({ activities: [activity({ time: "23:00:00" })] })).toEqual([]);
  });
  it("atividade sem hora vale até o fim do dia no lugar dela", () => {
    expect(keys({ activities: [activity({})] })).toEqual(["a"]);
    expect(keys({ activities: [activity({})] }, "2027-04-10T15:00:00Z")).toEqual([]);
  });
});

describe("prazos", () => {
  const parcel = (due_date: string, paid_on: string | null = null) => ({ due_date, paid_on });
  it("parcelas vencidas e dos próximos 30 dias", () => {
    const expenses = [
      { installments: [parcel("2027-05-10"), parcel("2027-05-11"), parcel("2027-03-01"), parcel("2027-04-11", "2027-04-01")] },
    ];
    expect(dueInstallments(expenses, "2027-04-10").map((d) => d.installment.due_date)).toEqual(["2027-03-01", "2027-05-10"]);
  });
  it("cancelamento grátis em até 7 dias, na data do local", () => {
    const now = "2027-04-10T12:00:00Z";
    const shown = (free_cancel_until: string | null, status = "confirmada") =>
      endingCancellations([lodging({ free_cancel_until, status })], now).length;
    expect(shown("2027-04-17T14:59:00Z")).toBe(1); // 17/04, 23:59 em Tóquio
    expect(shown("2027-04-17T15:00:00Z")).toBe(0); // já é 18/04 em Tóquio
    expect(shown("2027-04-10T11:59:00Z")).toBe(0);
    expect(shown("2027-04-11T00:00:00Z", "cancelada")).toBe(0);
    expect(shown(null)).toBe(0);
  });
  it("tarefas por prazo, sem prazo no fim", () => {
    const tasks = [{ title: "b", due_date: null }, { title: "c", due_date: "2027-04-12" }, { title: "a", due_date: null }];
    expect(tasks.sort(byDue).map((t) => t.title)).toEqual(["c", "a", "b"]);
    expect(isLate({ due_date: "2027-04-09" }, "2027-04-10")).toBe(true);
    expect(isLate({ due_date: "2027-04-10" }, "2027-04-10")).toBe(false);
    expect(isLate({ due_date: null }, "2027-04-10")).toBe(false);
  });
});

describe("modelos de checklist", () => {
  it("um item por linha, sem vazios nem repetidos", () => {
    expect(checklistSchema.parse({ name: "Praia", items: " Canga\n\nÓculos\noculos\n" }).items).toEqual(["Canga", "Óculos"]);
    expect(checklistSchema.safeParse({ name: "x", items: " \n" }).success).toBe(false);
  });
  it("não repete o que a viagem já tem", () => {
    expect(newTitles(["Passaporte", "Seguro"], ["passaporte "])).toEqual(["Seguro"]);
  });
});

describe("documentos", () => {
  it("aceita PDF e imagem de até 10 MB", () => {
    const mb = 1024 * 1024;
    expect(fileProblem({ size: 10 * mb, type: "application/pdf" })).toBeNull();
    expect(fileProblem({ size: 10 * mb + 1, type: "image/png" })).toBe("O arquivo passa de 10 MB.");
    expect(fileProblem({ size: 1, type: "text/html" })).toMatch(/PDF/);
    expect(fileProblem({ size: 0, type: "" })).toBe("Escolha um arquivo.");
    expect(nameFromFile("Cartão de embarque.v2.pdf")).toBe("Cartão de embarque.v2");
    expect(nameFromFile(".pdf")).toBe("Documento");
    expect(formatSize(1.5 * mb)).toBe("1,5 MB");
    expect(formatSize(200)).toBe("1 KB");
  });
  it("reserva relacionada vai e volta", () => {
    const value = "lodging:7c9e6679-7425-40de-944b-e07fc1f90ae7";
    expect(bookingValue(bookingRefSchema.parse(value))).toBe(value);
    expect(bookingValue(bookingRefSchema.parse(""))).toBe("");
    expect(bookingRefSchema.safeParse("hotel:1").success).toBe(false);
  });
});
