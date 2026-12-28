"use client";

import { unstable_rethrow } from "next/navigation";
import { createContext, startTransition, useActionState, useContext, useEffect, useRef } from "react";
import { SAVE_ERROR, type FormState } from "@/lib/form";

const FormContext = createContext<{ state: FormState; pending: boolean }>({ state: {}, pending: false });

/** Formulário que mostra os erros da ação e mantém o que foi digitado quando algo falha. */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, run, pending] = useActionState(
    async (previous: FormState, { data, form }: { data: FormData; form: HTMLFormElement }) => {
      try {
        const next = await action(previous, data);
        if (next.ok !== undefined && resetOnSuccess) form.reset();
        return next;
      } catch (error) {
        unstable_rethrow(error);
        return { error: SAVE_ERROR };
      }
    },
    {},
  );

  // Em formulários longos, leva ao primeiro campo com erro.
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.fields) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  return (
    <FormContext value={{ state, pending }}>
      <form
        ref={formRef}
        noValidate
        className={className}
        onSubmit={(event) => {
          event.preventDefault();
          if (pending) return;
          const form = event.currentTarget;
          const data = new FormData(form);
          startTransition(() => run({ data, form }));
        }}
      >
        {children}
        <div aria-live="polite">
          {state.error && <p className="text-danger">{state.error}</p>}
          {state.fields && !state.error && <p className="text-danger">Confira os campos destacados.</p>}
          {state.ok && <p className="text-accent">{state.ok}</p>}
        </div>
      </form>
    </FormContext>
  );
}

export function SubmitButton({
  children,
  className = "",
  danger = false,
  plain = false,
  ariaLabel,
}: {
  children: React.ReactNode;
  className?: string;
  danger?: boolean;
  plain?: boolean;
  ariaLabel?: string;
}) {
  const { pending } = useContext(FormContext);
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label={ariaLabel}
      className={`btn ${danger ? "btn-danger" : plain ? "" : "btn-primary"} ${className}`}
    >
      {pending ? "Aguarde…" : children}
    </button>
  );
}

export type FieldProps = { label: string; name: string; hint?: string };

export function useField({ name, hint }: FieldProps) {
  const error = useContext(FormContext).state.fields?.[name];
  const describedBy = [hint && `${name}-dica`, error && `${name}-erro`].filter(Boolean).join(" ");
  return {
    error,
    props: {
      id: name,
      name,
      "aria-invalid": Boolean(error),
      "aria-describedby": describedBy || undefined,
      className: "control",
    },
  };
}

export function FieldWrapper({ label, name, hint, error, children }: FieldProps & { error?: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={name} className="block font-medium">
        {label}
      </label>
      {children}
      {hint && (
        <p id={`${name}-dica`} className="text-sm text-soft">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${name}-erro`} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function Input({ label, hint, ...props }: FieldProps & React.ComponentProps<"input">) {
  const field = useField({ label, hint, name: props.name });
  return (
    <FieldWrapper label={label} hint={hint} name={props.name} error={field.error}>
      <input {...props} {...field.props} />
    </FieldWrapper>
  );
}

export function Textarea({ label, hint, ...props }: FieldProps & React.ComponentProps<"textarea">) {
  const field = useField({ label, hint, name: props.name });
  return (
    <FieldWrapper label={label} hint={hint} name={props.name} error={field.error}>
      <textarea rows={4} {...props} {...field.props} />
    </FieldWrapper>
  );
}

export function Select({
  label,
  hint,
  options,
  ...props
}: FieldProps & { options: Record<string, string> } & React.ComponentProps<"select">) {
  const field = useField({ label, hint, name: props.name });
  return (
    <FieldWrapper label={label} hint={hint} name={props.name} error={field.error}>
      <select {...props} {...field.props}>
        {Object.entries(options).map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </FieldWrapper>
  );
}
