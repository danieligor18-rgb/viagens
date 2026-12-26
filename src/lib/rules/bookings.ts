import { z } from "zod";
import { isValidDate } from "./dates";
import { isTimeZone, toInstant } from "./timezones";

export const TRANSPORT_TYPES = {
  voo: "Voo",
  trem: "Trem",
  onibus: "Ônibus",
  carro: "Carro",
  outro: "Outro",
} as const;

export const BOOKING_STATUSES = {
  a_confirmar: "A confirmar",
  confirmada: "Confirmada",
  cancelada: "Cancelada",
} as const;

export type TransportType = keyof typeof TRANSPORT_TYPES;
export type BookingStatus = keyof typeof BOOKING_STATUSES;

const optional = (max = 200) => z.string().trim().max(max, `Use até ${max} caracteres.`);
const required = (message: string) => optional().min(1, message);
const timeZone = z.string().refine(isTimeZone, "Escolha uma cidade da lista.");
const isLocal = (value: string) =>
  /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(value) && isValidDate(value.slice(0, 10));
const local = (message: string) => z.string().refine(isLocal, message);
const status = z.enum(Object.keys(BOOKING_STATUSES) as [BookingStatus, ...BookingStatus[]], "Escolha o status.");

const GAP = "Esta hora não existe nesse lugar: o relógio é adiantado nesse dia. Confira o horário.";

function instant(value: string, zone: string, path: string, ctx: z.RefinementCtx): string {
  const result = toInstant(value, zone);
  if (!result) ctx.addIssue({ code: "custom", path: [path], message: GAP });
  return result ?? "";
}

export const transportSchema = z
  .object({
    type: z.enum(Object.keys(TRANSPORT_TYPES) as [TransportType, ...TransportType[]], "Escolha o tipo."),
    company: optional(),
    number: optional(),
    locator: optional().transform((value) => value.toUpperCase()),
    origin: required("Informe a origem."),
    destination: required("Informe o destino."),
    departure: local("Informe data e hora da partida."),
    departure_tz: timeZone,
    arrival: local("Informe data e hora da chegada."),
    arrival_tz: timeZone,
    seat: optional(),
    baggage: optional(),
    status,
    notes: optional(5000),
  })
  .transform(({ departure, arrival, ...rest }, ctx) => {
    const departure_at = instant(departure, rest.departure_tz, "departure", ctx);
    const arrival_at = instant(arrival, rest.arrival_tz, "arrival", ctx);
    if (departure_at && arrival_at && arrival_at <= departure_at) {
      ctx.addIssue({
        code: "custom",
        path: ["arrival"],
        message: "A chegada precisa ser depois da partida. Confira a data e os fusos.",
      });
    }
    return { ...rest, departure_at, arrival_at };
  });

export const lodgingSchema = z
  .object({
    name: required("Informe o nome da hospedagem."),
    address: optional(500),
    timezone: timeZone,
    check_in: local("Informe data e hora do check-in."),
    check_out: local("Informe data e hora do check-out."),
    reservation_code: optional(),
    free_cancel: z.string().refine((v) => !v || isLocal(v), "Informe data e hora, ou deixe vazio."),
    contact: optional(),
    status,
    notes: optional(5000),
  })
  .transform(({ check_in, check_out, free_cancel, ...rest }, ctx) => {
    const check_in_at = instant(check_in, rest.timezone, "check_in", ctx);
    const check_out_at = instant(check_out, rest.timezone, "check_out", ctx);
    if (check_in_at && check_out_at && check_out_at <= check_in_at) {
      ctx.addIssue({ code: "custom", path: ["check_out"], message: "O check-out precisa ser depois do check-in." });
    }
    const free_cancel_until = free_cancel ? instant(free_cancel, rest.timezone, "free_cancel", ctx) : null;
    return { ...rest, check_in_at, check_out_at, free_cancel_until };
  });

export const activitySchema = z
  .object({
    title: required("Informe o título."),
    date: z.string().refine(isValidDate, "Informe a data."),
    time: z.string().refine((v) => !v || /^([01]\d|2[0-3]):[0-5]\d$/.test(v), "Informe a hora, ou deixe vazio."),
    timezone: timeZone,
    location: optional(500),
    reservation_code: optional(),
    link: optional(2000)
      .transform((v) => (v && !/^[a-z][a-z\d+.-]*:/i.test(v) ? `https://${v}` : v))
      .refine((v) => !v || (/^https?:\/\//.test(v) && URL.canParse(v)), "Digite um endereço como https://site.com."),
    status,
    notes: optional(5000),
  })
  .transform((value, ctx) => {
    if (value.time) instant(`${value.date}T${value.time}`, value.timezone, "time", ctx);
    return { ...value, time: value.time || null };
  });
