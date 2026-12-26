/** Datas de calendário no formato ISO (aaaa-mm-dd), sem hora e sem fuso. */

export function isValidDate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const date = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso);
}

/** "2026-03-09" → "09/03/2026" */
export function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

/** Quantidade de dias da viagem, contando o primeiro e o último. */
export function tripDays(start: string, end: string): number {
  const ms = Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`);
  return ms / 86_400_000 + 1;
}

/** "2027-04-15" → "qui. 15/04/2027" */
export function formatWeekday(iso: string): string {
  const weekday = new Intl.DateTimeFormat("pt-BR", { weekday: "short", timeZone: "UTC" }).format(new Date(iso));
  return `${weekday} ${formatDate(iso)}`;
}

/** "2027-04-15T23:55" → "15/04/2027, 23:55" */
export function formatDateTime(local: string): string {
  return `${formatDate(local.slice(0, 10))}, ${local.slice(11, 16)}`;
}
