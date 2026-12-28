import { ActionForm, SubmitButton } from "@/components/form";
import { formatDate } from "@/lib/rules/dates";
import { budgetLevel, installmentState, percentOf } from "@/lib/rules/finance";
import { formatBRL } from "@/lib/rules/money";
import { savePaidOn } from "./actions";
import type { Expense } from "./data";

/** Barra horizontal decorativa: os valores sempre aparecem em texto ao lado. */
function Bar({ part, whole, level }: { part: number; whole: number; level?: string | null }) {
  const color = level === "estourou" ? "bg-danger" : level === "alerta" ? "bg-warm" : "bg-accent";
  const width = Math.min(100, Math.max(0, percentOf(part, whole)));
  return (
    <div aria-hidden className="mt-2 h-2 overflow-hidden rounded bg-accent-wash">
      <div className={`h-full rounded ${color}`} style={{ width: `${width}%` }} />
    </div>
  );
}

/** Gasto comparado ao orçamento, com aviso a partir de 80% e acima de 100%. */
export function BudgetRow({ label, spent, budget }: { label: string; spent: number; budget: number | null | undefined }) {
  const level = budgetLevel(spent, budget);
  return (
    <div className="py-3">
      <div className="flex flex-wrap justify-between gap-x-4 tabular-nums">
        <span>{label}</span>
        <span>
          <span className="font-medium">{formatBRL(spent)}</span>
          {budget != null && <span className="text-soft"> de {formatBRL(budget)}</span>}
        </span>
      </div>
      {budget != null && <Bar part={spent} whole={budget || spent} level={level} />}
      {level === "estourou" && (
        <p className="mt-1 text-sm font-medium text-danger">Passou {formatBRL(spent - budget!)} do orçamento</p>
      )}
      {level === "alerta" && (
        <p className="mt-1 text-sm font-medium text-warm">Atenção: {percentOf(spent, budget!)}% do orçamento usado</p>
      )}
    </div>
  );
}

/** Lista de valores do maior para o menor, com barra proporcional ao maior. */
export function Ranking({ rows }: { rows: { key: string; label: React.ReactNode; cents: number }[] }) {
  const max = Math.max(0, ...rows.map((row) => row.cents));
  return (
    <ul className="panel divide-y divide-line px-5">
      {rows.map(({ key, label, cents }) => (
        <li key={key} className="py-3">
          <div className="flex justify-between gap-4 tabular-nums">
            <span className="min-w-0 wrap-anywhere">{label}</span>
            <span className="shrink-0 font-medium">{formatBRL(cents)}</span>
          </div>
          <Bar part={cents} whole={max} />
        </li>
      ))}
    </ul>
  );
}

export function Totals({ items }: { items: [string, string, string?][] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map(([term, value, tone]) => (
        <div key={term} className="panel min-w-0 p-4">
          <dt className="text-sm text-soft">{term}</dt>
          <dd className={`mt-1 text-lg font-semibold wrap-anywhere ${tone ?? ""}`}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const STATE = {
  paga: { label: "Paga", className: "text-accent" },
  a_pagar: { label: "A pagar", className: "text-soft" },
  vencida: { label: "Vencida", className: "font-medium text-danger" },
};

export function InstallmentRow({
  installment,
  today,
  name,
  children,
}: {
  installment: Expense["installments"][number];
  today: string;
  /** Como a parcela é lida em voz alta: "Jantar, parcela 1". */
  name: string;
  children?: React.ReactNode;
}) {
  const state = installmentState(installment, today);
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
      <div className="min-w-0 tabular-nums">
        {children}
        <p>
          {formatBRL(installment.amount_cents)}{" "}
          <span className={`text-sm ${STATE[state].className}`}>
            {installment.paid_on
              ? `Paga em ${formatDate(installment.paid_on)}`
              : `${STATE[state].label}, vence em ${formatDate(installment.due_date)}`}
          </span>
        </p>
      </div>
      <ActionForm action={savePaidOn.bind(null, installment.id)}>
        <input type="hidden" name="paid_on" value={installment.paid_on ? "" : today} />
        <SubmitButton plain ariaLabel={`${installment.paid_on ? "Desfazer pagamento" : "Marcar como paga"}: ${name}`}>
          {installment.paid_on ? "Desfazer" : "Marcar paga"}
        </SubmitButton>
      </ActionForm>
    </li>
  );
}
