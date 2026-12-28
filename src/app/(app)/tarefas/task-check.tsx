"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setTaskDone } from "./actions";

/** Caixa que conclui ou reabre a tarefa com um toque, com o texto ao lado. */
export function TaskCheck({ id, title, done, children }: { id: string; title: string; done: boolean; children?: React.ReactNode }) {
  const [checked, setChecked] = useOptimistic(done);
  const [failed, setFailed] = useState(false);
  const [, startTransition] = useTransition();
  return (
    <div className="min-w-0 flex-1">
      <label className="flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => {
            const next = event.target.checked;
            startTransition(async () => {
              setChecked(next);
              const saved = await setTaskDone(id, next).catch(() => false);
              startTransition(() => setFailed(!saved));
            });
          }}
          className="size-5 shrink-0 accent-accent"
        />
        <span className={`min-w-0 wrap-anywhere ${checked ? "text-soft line-through" : ""}`}>{title}</span>
      </label>
      {children && <div className="pl-8 text-sm text-soft">{children}</div>}
      {failed && (
        <p role="alert" className="pl-8 text-sm text-danger">
          Não foi possível salvar. Tente de novo.
        </p>
      )}
    </div>
  );
}
