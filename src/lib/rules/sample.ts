import { addDays } from "./dates";
import { splitInstallments } from "./finance";
import { toInstant } from "./timezones";

export const SAMPLE_NAME = "Exemplo: Lisboa";

const SP = "America/Sao_Paulo";
const MADRID = "Europe/Madrid";
const LISBON = "Europe/Lisbon";

/** Viagem fictícia que começa em 10 dias e mostra todos os recursos. */
export function sampleTrip(today: string) {
  const day = (n: number) => addDays(today, n);
  // Nenhum destes horários cai na virada do horário de verão, que é de madrugada.
  const at = (n: number, time: string, zone: string) => toInstant(`${day(n)}T${time}`, zone)!;
  const flight = { type: "voo", company: "Companhia Exemplo", status: "confirmada" };

  const expense = {
    currency: "BRL",
    exchange_rate: "1",
    iof_percent: "0",
    payment_method: "credito",
    transport_id: null,
    lodging_id: null,
    activity_id: null,
    notes: "",
  };
  return {
    trip: {
      p_name: SAMPLE_NAME,
      p_destinations: ["Lisboa", "Sintra"],
      p_start_date: day(10),
      p_end_date: day(17),
      p_purpose: "lazer",
      p_status: "confirmada",
      p_budget_cents: 1200000,
      p_notes: "Viagem fictícia para conhecer o sistema. Pode excluir quando quiser.",
      p_traveler_ids: [],
    },
    transports: [
      {
        ...flight, number: "EX100", locator: "EXEMPL", origin: "São Paulo (GRU)", destination: "Madri (MAD)",
        departure_at: at(10, "22:10", SP), departure_tz: SP, arrival_at: at(11, "13:15", MADRID), arrival_tz: MADRID, seat: "24A",
      },
      {
        ...flight, number: "EX210", locator: "EXEMPL", origin: "Madri (MAD)", destination: "Lisboa (LIS)",
        departure_at: at(11, "16:00", MADRID), departure_tz: MADRID, arrival_at: at(11, "16:25", LISBON), arrival_tz: LISBON, seat: "8C",
      },
    ],
    lodgings: [
      {
        name: "Hotel de Exemplo", address: "Rua Fictícia, 100, Lisboa", timezone: LISBON, status: "confirmada",
        check_in_at: at(11, "18:00", LISBON), check_out_at: at(17, "11:00", LISBON),
        free_cancel_until: at(5, "18:00", LISBON), reservation_code: "HOTEL123",
      },
    ],
    activities: [
      { title: "Passeio em Sintra", date: day(13), time: "09:30", timezone: LISBON, location: "Sintra", status: "a_confirmar" },
      { title: "Tarde livre na Baixa", date: day(14), time: null, timezone: LISBON, location: "Lisboa", status: "confirmada" },
    ],
    budgets: [
      { category: "passagem", amount_cents: 500000 },
      { category: "hospedagem", amount_cents: 400000 },
      { category: "alimentacao", amount_cents: 200000 },
    ],
    expenses: [
      {
        expense: { ...expense, description: "Passagens", category: "passagem", date: day(-20), amount_minor: 450000, total_cents: 450000 },
        installments: splitInstallments(450000, 3, day(-20)),
        paidOn: day(-20),
      },
      {
        // 500 euros x 6,00, sem IOF: um exemplo não deve sugerir alíquota.
        expense: {
          ...expense, description: "Sinal do hotel", category: "hospedagem", date: day(-5),
          amount_minor: 50000, currency: "EUR", exchange_rate: "6", total_cents: 300000,
        },
        installments: splitInstallments(300000, 1, day(8)),
        paidOn: null,
      },
    ],
    tasks: [
      { title: "Conferir validade do passaporte", due_date: day(2), done: false },
      { title: "Contratar seguro viagem", due_date: day(5), done: false },
      { title: "Comprar passagens", due_date: null, done: true },
    ],
  };
}
