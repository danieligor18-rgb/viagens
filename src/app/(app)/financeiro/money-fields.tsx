"use client";

import { useState } from "react";
import { Input, Select } from "@/components/form";
import { currencyOptions } from "@/lib/rules/currencies";
import { formatBRL, formatDecimal, parseDecimal, parseMoney, toBRLCents } from "@/lib/rules/money";

/** Valor, moeda, cotação e IOF, com o total em reais calculado enquanto se digita. */
export function MoneyFields({
  amount: initialAmount = "",
  currency: initialCurrency,
  rate: initialRate,
  iof: initialIof,
  rates,
  autoFocus,
}: {
  amount?: string;
  currency: string;
  rate?: string;
  iof: string;
  /** Última cotação usada em cada moeda. */
  rates: Record<string, string>;
  autoFocus?: boolean;
}) {
  const suggested = (code: string) => (rates[code] ? formatDecimal(rates[code]) : "");
  const [amount, setAmount] = useState(initialAmount);
  const [currency, setCurrency] = useState(initialCurrency);
  const [rate, setRate] = useState(initialRate ? formatDecimal(initialRate) : suggested(initialCurrency));
  const [iof, setIof] = useState(formatDecimal(initialIof));

  const minor = parseMoney(amount, currency);
  const parsedRate = parseDecimal(rate, 8);
  const parsedIof = parseDecimal(iof || "0", 4);
  const total = minor && parsedRate && parsedIof ? toBRLCents(minor, currency, parsedRate, parsedIof) : null;

  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Valor"
          name="amount"
          inputMode="decimal"
          autoComplete="off"
          autoFocus={autoFocus}
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
        <Select
          label="Moeda"
          name="currency"
          options={currencyOptions}
          value={currency}
          onChange={(event) => {
            setCurrency(event.target.value);
            setRate(suggested(event.target.value));
          }}
        />
      </div>
      {currency !== "BRL" && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Cotação (R$)"
              name="rate"
              inputMode="decimal"
              autoComplete="off"
              hint={`Quanto vale 1 ${currency}`}
              value={rate}
              onChange={(event) => setRate(event.target.value)}
            />
            <Input
              label="IOF (%)"
              name="iof"
              inputMode="decimal"
              autoComplete="off"
              value={iof}
              onChange={(event) => setIof(event.target.value)}
            />
          </div>
          <p className="font-medium tabular-nums" aria-live="polite">
            {total === null ? "Preencha o valor e a cotação." : `Total: ${formatBRL(total)}`}
          </p>
        </div>
      )}
    </>
  );
}
