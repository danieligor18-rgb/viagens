import { STATUSES, type Status } from "@/lib/rules/trips";

const STYLES: Record<Status, string> = {
  ideia: "bg-warm-wash text-warm",
  planejada: "bg-accent-wash text-accent",
  confirmada: "bg-accent text-on-accent",
  concluida: "bg-page text-soft",
  cancelada: "bg-page text-danger",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-sm font-medium ${STYLES[status as Status]}`}>
      {STATUSES[status as Status]}
    </span>
  );
}
