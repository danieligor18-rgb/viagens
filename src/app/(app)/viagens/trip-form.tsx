import Link from "next/link";
import { ActionForm, Input, Select, SubmitButton, Textarea } from "@/components/form";
import { formatCents } from "@/lib/rules/money";
import { PURPOSES, STATUSES } from "@/lib/rules/trips";
import { saveTrip } from "./actions";
import type { getTrip } from "./data";

export function TripForm({
  trip,
  travelers,
}: {
  trip?: Awaited<ReturnType<typeof getTrip>>;
  travelers: { id: string; name: string }[];
}) {
  const selected = new Set(trip?.travelers.map((t) => t.id));
  return (
    <ActionForm action={saveTrip.bind(null, trip?.id ?? null)} className="max-w-2xl space-y-5">
      <Input label="Nome da viagem" name="name" defaultValue={trip?.name} maxLength={120} autoComplete="off" />
      <Input
        label="Destinos"
        name="destinations"
        defaultValue={trip?.destinations.join(", ")}
        hint="Separe por vírgula: Lisboa, Porto"
        autoComplete="off"
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <Input label="Início" name="start_date" type="date" defaultValue={trip?.start_date} />
        <Input label="Fim" name="end_date" type="date" defaultValue={trip?.end_date} />
        <Select label="Motivo" name="purpose" options={PURPOSES} defaultValue={trip?.purpose ?? "lazer"} />
        <Select label="Status" name="status" options={STATUSES} defaultValue={trip?.status ?? "planejada"} />
      </div>
      <Input
        label="Orçamento total (R$)"
        name="budget"
        inputMode="decimal"
        autoComplete="off"
        placeholder="0,00"
        hint="Opcional"
        defaultValue={trip?.budget_cents == null ? "" : formatCents(trip.budget_cents)}
      />
      <fieldset>
        <legend className="font-medium">Viajantes</legend>
        {travelers.length === 0 ? (
          <p className="mt-1.5 text-sm text-soft">
            Nenhum viajante cadastrado. Você pode adicionar depois, na tela Viajantes.
          </p>
        ) : (
          <div className="mt-2 flex flex-wrap gap-2">
            {travelers.map((t) => (
              <label key={t.id} className="btn gap-2 has-checked:border-accent has-checked:bg-accent-wash">
                <input
                  type="checkbox"
                  name="traveler_ids"
                  value={t.id}
                  defaultChecked={selected.has(t.id)}
                  className="size-4 accent-accent"
                />
                {t.name}
              </label>
            ))}
          </div>
        )}
      </fieldset>
      <Textarea label="Notas" name="notes" defaultValue={trip?.notes} maxLength={5000} />
      <div className="flex gap-3">
        <SubmitButton>Salvar viagem</SubmitButton>
        <Link href={trip ? `/viagens/${trip.id}` : "/viagens"} className="btn">
          Cancelar
        </Link>
      </div>
    </ActionForm>
  );
}
