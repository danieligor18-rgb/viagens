import { BOOKING_STATUSES, type BookingStatus } from "@/lib/rules/bookings";
import { STATUSES, type Status } from "@/lib/rules/trips";

const LABELS = { ...STATUSES, ...BOOKING_STATUSES };
const STYLES: Record<Status | BookingStatus, string> = {
  ideia: "bg-warm-wash text-warm",
  a_confirmar: "bg-warm-wash text-warm",
  planejada: "bg-accent-wash text-accent",
  confirmada: "bg-accent text-on-accent",
  concluida: "bg-page text-soft",
  cancelada: "bg-page text-danger",
};

export function StatusBadge({ status }: { status: string }) {
  const key = status as Status | BookingStatus;
  return (
    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-sm font-medium ${STYLES[key]}`}>{LABELS[key]}</span>
  );
}
