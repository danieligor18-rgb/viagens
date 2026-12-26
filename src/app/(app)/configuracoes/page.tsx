import type { Metadata } from "next";
import { cookies } from "next/headers";
import { ActionForm, Input, Select, SubmitButton } from "@/components/form";
import { requireUser } from "@/lib/supabase/server";
import { isTheme, THEMES } from "@/lib/theme";
import { saveSettings, signOut } from "./actions";

export const metadata: Metadata = { title: "Configurações" };

export default async function SettingsPage() {
  const { supabase, email } = await requireUser();
  const { data, error } = await supabase.from("profiles").select("name").maybeSingle();
  if (error) throw error;
  const theme = (await cookies()).get("tema")?.value;

  return (
    <div className="max-w-2xl space-y-8">
      <h1 className="text-2xl font-semibold">Configurações</h1>
      <ActionForm action={saveSettings} className="space-y-5">
        <Input label="Seu nome" name="name" defaultValue={data?.name} maxLength={100} autoComplete="name" />
        <Select
          label="Aparência"
          name="theme"
          options={THEMES}
          defaultValue={isTheme(theme) ? theme : "sistema"}
          hint="Vale só para este aparelho."
        />
        <SubmitButton>Salvar</SubmitButton>
      </ActionForm>
      <form action={signOut} className="border-t border-line pt-6">
        <p className="mb-3 text-soft wrap-anywhere">Você entrou como {email}.</p>
        <button type="submit" className="btn">
          Sair
        </button>
      </form>
    </div>
  );
}
