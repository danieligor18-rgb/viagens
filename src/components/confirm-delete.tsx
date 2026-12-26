"use client";

import { useId, useRef } from "react";
import type { FormState } from "@/lib/form";
import { ActionForm, SubmitButton } from "./form";

/** Botão de excluir que sempre pede confirmação e explica o que será apagado. */
export function ConfirmDelete({
  title,
  action,
  children,
  label = "Excluir",
  ariaLabel,
}: {
  title: string;
  action: (state: FormState) => Promise<FormState>;
  children: React.ReactNode;
  label?: string;
  ariaLabel?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return (
    <>
      <button type="button" className="btn text-danger" aria-label={ariaLabel} onClick={() => dialog.current?.showModal()}>
        {label}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="panel m-auto w-[min(28rem,calc(100vw-2rem))] p-6 text-ink backdrop:bg-black/50"
      >
        <h2 id={titleId} className="text-xl font-semibold wrap-anywhere">
          {title}
        </h2>
        <div className="mt-3 space-y-3 text-soft">{children}</div>
        <ActionForm action={action} className="mt-6 space-y-3">
          <div className="flex flex-wrap justify-end gap-3">
            <button type="button" className="btn" autoFocus onClick={() => dialog.current?.close()}>
              Cancelar
            </button>
            <SubmitButton danger>Excluir</SubmitButton>
          </div>
        </ActionForm>
      </dialog>
    </>
  );
}
