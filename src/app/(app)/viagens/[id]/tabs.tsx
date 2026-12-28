"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const showTab = (tab: HTMLAnchorElement | null) => tab?.scrollIntoView({ block: "nearest", inline: "center" });

export function Tabs({ tripId }: { tripId: string }) {
  const path = usePathname();
  const base = `/viagens/${tripId}`;
  return (
    <nav aria-label="Seções da viagem" className="-mx-4 flex overflow-x-auto border-b border-line px-4 md:mx-0 md:px-0">
      {[
        [base, "Resumo"],
        [`${base}/roteiro`, "Roteiro"],
        [`${base}/reservas`, "Reservas"],
        [`${base}/financeiro`, "Financeiro"],
        [`${base}/documentos`, "Documentos"],
        [`${base}/tarefas`, "Tarefas"],
      ].map(([href, label]) => (
        <Link
          key={href}
          href={href}
          // No celular as abas rolam; a atual precisa ficar à vista.
          ref={path === href ? showTab : undefined}
          aria-current={path === href ? "page" : undefined}
          className={`flex min-h-11 shrink-0 items-center border-b-2 px-3 sm:px-4 ${
            path === href ? "border-accent font-semibold text-accent" : "border-transparent text-soft"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
