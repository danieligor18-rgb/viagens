"use client";

import { useState } from "react";
import { searchCities, timeZoneName, type City } from "@/lib/rules/cities";
import { FieldWrapper, useField, type FieldProps } from "./form";

/** Campo de cidade que grava o fuso IANA. O texto digitado só vale se for uma cidade da lista. */
export function TimeZoneField({ label, name, hint, defaultValue }: FieldProps & { defaultValue: string }) {
  const field = useField({ label, name, hint });
  const [city, setCity] = useState<City>({ name: timeZoneName(defaultValue), timeZone: defaultValue });
  const [query, setQuery] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const open = query !== null;
  const options = open ? searchCities(query) : [];

  const choose = (option: City | undefined) => {
    if (option) setCity(option);
    setQuery(null);
  };

  return (
    <FieldWrapper label={label} name={name} hint={hint} error={field.error}>
      <div className="relative">
        <input
          {...field.props}
          name={undefined}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${name}-lista`}
          aria-autocomplete="list"
          aria-activedescendant={open && options[active] ? `${name}-${active}` : undefined}
          autoComplete="off"
          placeholder="Digite uma cidade"
          value={query ?? city.name}
          onFocus={(event) => event.target.select()}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (!open) {
              if (event.key === "ArrowDown") setQuery("");
              return;
            }
            const move = { ArrowDown: 1, ArrowUp: -1 }[event.key];
            if (move && options.length) setActive((active + move + options.length) % options.length);
            else if (event.key === "Enter") choose(options[active]);
            else if (event.key === "Escape") setQuery(null);
            else return;
            event.preventDefault();
          }}
          // Ao sair com algo digitado, fica a melhor sugestão; sem sugestão, volta a anterior.
          onBlur={() => choose(query?.trim() ? options[active] : undefined)}
        />
        <input type="hidden" name={name} value={city.timeZone} />
        <ul
          id={`${name}-lista`}
          role="listbox"
          aria-label="Cidades"
          hidden={!open}
          className="panel absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-auto py-1 shadow-lg"
        >
          {options.map((option, index) => (
            <li
              key={`${option.name}-${option.timeZone}`}
              id={`${name}-${index}`}
              role="option"
              aria-selected={index === active}
              className={`flex min-h-11 cursor-pointer items-center px-3 ${index === active ? "bg-accent-wash" : ""}`}
              // Antes do blur, para o toque valer.
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => choose(option)}
            >
              {option.name}
            </li>
          ))}
          {options.length === 0 && <li className="px-3 py-2 text-soft">Nenhuma cidade encontrada. Tente uma maior, próxima.</li>}
        </ul>
      </div>
    </FieldWrapper>
  );
}
