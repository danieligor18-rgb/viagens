import { execFileSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";

/** Usuários fictícios, criados somente no Supabase local. */
export const PASSWORD = "senha-local-de-teste";
export const ANA = "ana@teste.local";
export const BIA = "bia@teste.local";
export const FABI = "fabi@teste.local";
export const EVA = "eva@teste.local";
export const DAVI = "davi@teste.local";
export const CLARA = "clara@teste.local";

type Status = { API_URL: string; PUBLISHABLE_KEY: string; SECRET_KEY: string };

export function localSupabase(): Status {
  const out = execFileSync("npx", ["supabase", "status", "-o", "json"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  const status = JSON.parse(out.slice(out.indexOf("{"))) as Status;
  // Os testes apagam dados: nunca rodar contra o projeto real.
  if (!["127.0.0.1", "localhost"].includes(new URL(status.API_URL).hostname)) {
    throw new Error("Os testes só podem usar o Supabase local.");
  }
  return status;
}

const options = { auth: { persistSession: false, autoRefreshToken: false } };

/** Recria os usuários; apagar o usuário apaga em cascata tudo o que era dele. */
export async function resetUsers(status: Status, emails: string[]) {
  const admin = createClient<Database>(status.API_URL, status.SECRET_KEY, options);
  const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;
  for (const user of data.users) {
    if (!emails.includes(user.email ?? "")) continue;
    const deleted = await admin.auth.admin.deleteUser(user.id);
    if (deleted.error) throw deleted.error;
  }
  for (const email of emails) {
    const created = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
    if (created.error) throw created.error;
  }
}

export const anonClient = (status: Status) =>
  createClient<Database>(status.API_URL, status.PUBLISHABLE_KEY, options);

export async function clientFor(status: Status, email: string) {
  const client = anonClient(status);
  const { data, error } = await client.auth.signInWithPassword({ email, password: PASSWORD });
  if (error) throw error;
  return { client, userId: data.user.id };
}
