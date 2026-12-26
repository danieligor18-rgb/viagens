/**
 * Instantes em UTC e fusos IANA. "Local" é sempre texto "aaaa-mm-ddThh:mm",
 * o mesmo formato do campo datetime-local.
 */

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(timeZone: string) {
  let format = formatters.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-US", {
      timeZone,
      calendar: "gregory",
      numberingSystem: "latn",
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
    formatters.set(timeZone, format);
  }
  return format;
}

export function isTimeZone(value: string): boolean {
  if (!value) return false;
  try {
    formatter(value);
    return true;
  } catch {
    return false;
  }
}

/** Data e hora que o relógio do lugar mostra naquele instante. */
export function toLocal(instant: string | number, timeZone: string): string {
  const parts = Object.fromEntries(
    formatter(timeZone)
      .formatToParts(new Date(instant))
      .map((part) => [part.type, part.value]),
  );
  return `${parts.year.padStart(4, "0")}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

/**
 * Converte a hora local em instante UTC (ISO). Retorna null se a hora não existe
 * naquele fuso (relógio adiantado para o horário de verão). Se a hora acontece
 * duas vezes (relógio atrasado), usa a primeira.
 */
export function toInstant(local: string, timeZone: string): string | null {
  const wall = Date.parse(`${local}:00Z`);
  const DAY = 86_400_000;
  const matches = [wall - DAY, wall + DAY]
    // Diferença do fuso antes e depois: cobre qualquer mudança de relógio no meio.
    .map((near) => wall - (Date.parse(`${toLocal(near, timeZone)}:00Z`) - near))
    .filter((instant) => toLocal(instant, timeZone) === local);
  return matches.length ? new Date(Math.min(...matches)).toISOString() : null;
}

/** Diferença entre os dias do calendário de cada lugar: 1 vira "+1 dia". */
export function dayShift(departureLocal: string, arrivalLocal: string): number {
  return (Date.parse(arrivalLocal.slice(0, 10)) - Date.parse(departureLocal.slice(0, 10))) / 86_400_000;
}

export function formatDayShift(shift: number): string {
  if (shift === 0) return "";
  const days = Math.abs(shift);
  return `${shift > 0 ? "+" : "−"}${days} ${days === 1 ? "dia" : "dias"}`;
}

/** Duração real entre dois instantes: "12 h 5 min". */
export function formatDuration(from: string, to: string): string {
  const minutes = Math.round((Date.parse(to) - Date.parse(from)) / 60_000);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours} h`, (rest || !hours) && `${rest} min`].filter(Boolean).join(" ");
}

export const localTime = (local: string) => local.slice(11, 16);
export const localDate = (local: string) => local.slice(0, 10);
