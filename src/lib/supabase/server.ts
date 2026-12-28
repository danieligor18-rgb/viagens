import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { isTimeZone, toLocal } from "../rules/timezones";
import { supabaseEnv } from "./env";
import type { Database } from "./types";

export async function createClient() {
  const store = await cookies();
  const { url, key } = supabaseEnv();
  return createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(list) {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Componentes de servidor não gravam cookies; o proxy já renovou a sessão.
        }
      },
    },
  });
}

/** Cliente do banco com sessão confirmada. Sem sessão, leva à tela de entrada. */
export const requireUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) redirect("/entrar");
  return { supabase, userId: data.claims.sub, email: data.claims.email ?? "" };
});

/** Data de hoje (aaaa-mm-dd) no fuso do aparelho, gravado em cookie pelo menu. */
export const getToday = cache(async () => {
  const zone = (await cookies()).get("fuso")?.value;
  const now = new Date().toISOString();
  return toLocal(now, zone && isTimeZone(zone) ? zone : "America/Sao_Paulo").slice(0, 10);
});

/** Muda a cada vez que o servidor desenha a página; avisa o aparelho para renovar a cópia sem internet. */
export const renderedAt = () => new Date().toISOString();
