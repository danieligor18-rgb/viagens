"use server";

import { redirect } from "next/navigation";
import { text, type FormState } from "@/lib/form";
import { createClient } from "@/lib/supabase/server";

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const email = text(form, "email").trim();
  const password = text(form, "password");
  if (!email || !password) return { error: "Preencha o e-mail e a senha." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error?.code === "invalid_credentials") return { error: "E-mail ou senha incorretos." };
  if (error?.code === "email_not_confirmed") return { error: "Este e-mail ainda não foi confirmado no Supabase." };
  if (error?.status === 429) return { error: "Muitas tentativas. Aguarde alguns minutos." };
  if (error) return { error: "Não foi possível entrar agora. Tente de novo em instantes." };
  redirect("/viagens");
}
