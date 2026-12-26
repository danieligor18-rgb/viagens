"use client";

import { useState } from "react";

/** Mostra um código e o copia com um toque. */
export function CopyButton({ value, label }: { value: string; label: string }) {
  const [message, setMessage] = useState("Copiar");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setMessage("Copiado");
    } catch {
      setMessage("Não copiou");
    }
    setTimeout(() => setMessage("Copiar"), 2000);
  };
  return (
    <button type="button" onClick={copy} aria-label={`Copiar ${label} ${value}`} className="btn max-w-full gap-3 py-1">
      <span className="min-w-0 truncate font-mono select-all">{value}</span>
      <span aria-live="polite" className="text-sm text-accent">
        {message}
      </span>
    </button>
  );
}
