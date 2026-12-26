"use client";

import Form from "next/form";
import { STATUSES } from "@/lib/rules/trips";

export function Filters({ search, status, year, years }: { search: string; status: string; year: string; years: number[] }) {
  const submit = (event: React.ChangeEvent<HTMLSelectElement>) => event.currentTarget.form?.requestSubmit();
  return (
    <Form action="/viagens" role="search" className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_auto_auto_auto]">
      <input
        type="search"
        name="busca"
        defaultValue={search}
        placeholder="Nome ou destino"
        aria-label="Buscar por nome ou destino"
        className="control col-span-2 sm:col-span-1"
      />
      <select name="status" defaultValue={status} onChange={submit} aria-label="Status" className="control">
        <option value="">Todos os status</option>
        {Object.entries(STATUSES).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <select name="ano" defaultValue={year} onChange={submit} aria-label="Ano" className="control">
        <option value="">Todos os anos</option>
        {years.map((y) => (
          <option key={y}>{y}</option>
        ))}
      </select>
      <button type="submit" className="btn col-span-2 sm:col-span-1">
        Buscar
      </button>
    </Form>
  );
}
