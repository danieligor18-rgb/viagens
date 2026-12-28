"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

const ITEMS = [
  { href: "/", label: "Início", icon: "M4 11l8-7 8 7v9h-5v-6H9v6H4z" },
  { href: "/viagens", label: "Viagens", icon: "M4 8h16v11H4zM9 8V5h6v3M4 13h16" },
  { href: "/lancar", label: "Lançar", icon: "M12 5v14M5 12h14" },
  { href: "/financeiro", label: "Financeiro", icon: "M4 6h16v12H4zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5M7 9.5v5M17 9.5v5" },
  { href: "/configuracoes", label: "Ajustes", icon: "M4 7h9m4 0h3M4 17h3m4 0h9M13 4v6M7 14v6" },
];

/** Cadastros que se abrem pelos Ajustes. */
const UNDER_SETTINGS = ["/viajantes", "/modelos"];

export function Nav() {
  const path = usePathname();
  // O servidor usa o fuso do aparelho para saber que dia é hoje, inclusive durante a viagem.
  useEffect(() => {
    document.cookie = `fuso=${Intl.DateTimeFormat().resolvedOptions().timeZone}; path=/; max-age=31536000; samesite=lax`;
  }, []);
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:inset-y-0 md:right-auto md:w-56 md:border-t-0 md:border-r md:p-4"
    >
      <p className="hidden px-3 pt-2 pb-6 text-lg font-semibold md:block">Viagens</p>
      <ul className="flex md:flex-col md:gap-1">
        {ITEMS.map(({ href, label, icon }) => {
          const quick = href === "/lancar";
          const active = path === href || (href !== "/" && path.startsWith(`${href}/`)) || (href === "/configuracoes" && UNDER_SETTINGS.includes(path));
          return (
            <li key={href} className="min-w-0 flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs md:min-h-11 md:flex-row md:justify-start md:gap-3 md:rounded-lg md:px-3 md:text-base ${
                  active ? "font-semibold text-accent md:bg-accent-wash" : "text-soft"
                }`}
              >
                <svg viewBox="0 0 24 24" className={quick ? "h-6 w-10 rounded-full bg-accent text-on-accent md:w-6" : "size-6 md:size-5"} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d={icon} />
                </svg>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
