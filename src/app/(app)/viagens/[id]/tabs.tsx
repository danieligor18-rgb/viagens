"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function Tabs({ tripId }: { tripId: string }) {
  const path = usePathname();
  const base = `/viagens/${tripId}`;
  return (
    <nav aria-label="Seções da viagem" className="flex border-b border-line max-sm:justify-between">
      {[
        [base, "Resumo"],
        [`${base}/roteiro`, "Roteiro"],
        [`${base}/reservas`, "Reservas"],
        [`${base}/financeiro`, "Financeiro"],
      ].map(([href, label]) => (
        <Link
          key={href}
          href={href}
          aria-current={path === href ? "page" : undefined}
          className={`-mb-px flex min-h-11 items-center border-b-2 px-2 sm:px-4 ${
            path === href ? "border-accent font-semibold text-accent" : "border-transparent text-soft"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
