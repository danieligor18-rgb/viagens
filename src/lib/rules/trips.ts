import { z } from "zod";
import { isValidDate } from "./dates";
import { parseBRL } from "./money";

export const PURPOSES = {
  lazer: "Lazer",
  trabalho: "Trabalho",
  familia: "Família",
  outro: "Outro",
} as const;

export const STATUSES = {
  ideia: "Ideia",
  planejada: "Planejada",
  confirmada: "Confirmada",
  concluida: "Concluída",
  cancelada: "Cancelada",
} as const;

export type Purpose = keyof typeof PURPOSES;
export type Status = keyof typeof STATUSES;

const date = (message: string) => z.string().refine(isValidDate, message);

export const tripSchema = z
  .object({
    name: z.string().trim().min(1, "Dê um nome à viagem.").max(120, "Use até 120 caracteres."),
    destinations: z
      .string()
      .max(1000, "Lista de destinos longa demais.")
      .transform((text) => [...new Set(text.split(/[,\n]/).map((d) => d.trim()).filter(Boolean))]),
    start_date: date("Informe a data de início."),
    end_date: date("Informe a data de fim."),
    purpose: z.enum(Object.keys(PURPOSES) as [Purpose, ...Purpose[]], "Escolha o motivo."),
    status: z.enum(Object.keys(STATUSES) as [Status, ...Status[]], "Escolha o status."),
    budget: z.string().transform((text, ctx) => {
      if (!text.trim()) return null;
      const cents = parseBRL(text);
      if (cents === null) ctx.addIssue({ code: "custom", message: "Digite um valor como 1.234,56." });
      return cents;
    }),
    notes: z.string().trim().max(5000, "Use até 5.000 caracteres."),
    traveler_ids: z.array(z.uuid()),
  })
  .refine((trip) => trip.end_date >= trip.start_date, {
    path: ["end_date"],
    message: "O fim não pode ser anterior ao início.",
    // Verifica as datas mesmo que outro campo tenha erro.
    when: ({ value }) => {
      const v = value as { start_date?: unknown; end_date?: unknown };
      return [v.start_date, v.end_date].every((d) => typeof d === "string" && isValidDate(d));
    },
  });

export const nameSchema = z
  .string()
  .trim()
  .min(1, "Informe o nome.")
  .max(100, "Use até 100 caracteres.");

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

type Filterable = {
  name: string;
  destinations: string[];
  start_date: string;
  end_date: string;
  status: string;
};

/** Anos cobertos pela viagem; uma viagem de réveillon conta nos dois. */
export function tripYears(trip: Pick<Filterable, "start_date" | "end_date">): number[] {
  const first = Number(trip.start_date.slice(0, 4));
  const last = Number(trip.end_date.slice(0, 4));
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}

/** Busca por nome ou destino (ignora acentos e maiúsculas) e filtra por status e ano. */
export function filterTrips<T extends Filterable>(
  trips: T[],
  filter: { search?: string; status?: string; year?: string },
): T[] {
  const search = normalize(filter.search?.trim() ?? "");
  return trips.filter(
    (trip) =>
      (!search || normalize([trip.name, ...trip.destinations].join("\n")).includes(search)) &&
      (!filter.status || trip.status === filter.status) &&
      (!filter.year || tripYears(trip).includes(Number(filter.year))),
  );
}
