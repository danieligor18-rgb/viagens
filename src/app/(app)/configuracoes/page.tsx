import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { ActionForm, Input, Select, SubmitButton } from "@/components/form";
import { currencyOptions } from "@/lib/rules/currencies";
import { formatDecimal } from "@/lib/rules/money";
import { requireUser } from "@/lib/supabase/server";
import { isTheme, THEMES } from "@/lib/theme";
import { SampleButton } from "./sample-button";
import { saveSettings, signOut } from "./actions";

export const metadata: Metadata = { title: "Ajustes" };

export default async function SettingsPage() {
  const { supabase, email } = await requireUser();
  const { data, error } = await supabase.from("profiles").select("name, default_currency, default_iof_percent::text").maybeSingle();
  if (error) throw error;
  const theme = (await cookies()).get("tema")?.value;

  return (
    <div className="max-w-2xl space-y-8">
      <h1 className="text-2xl font-semibold">Ajustes</h1>
      <ActionForm action={saveSettings} className="space-y-5">
        <Input label="Seu nome" name="name" defaultValue={data?.name} maxLength={100} autoComplete="name" />
        <Select
          label="Aparência"
          name="theme"
          options={THEMES}
          defaultValue={isTheme(theme) ? theme : "sistema"}
          hint="Vale só para este aparelho."
        />
        <Select
          label="Moeda sugerida"
          name="currency"
          options={currencyOptions}
          defaultValue={data?.default_currency ?? "BRL"}
          hint="Já vem escolhida em novas despesas."
        />
        <Input
          label="IOF sugerido (%)"
          name="iof"
          inputMode="decimal"
          defaultValue={formatDecimal(data?.default_iof_percent ?? "0")}
          autoComplete="off"
          hint="Usado em novas despesas em outra moeda. Confira a alíquota atual com seu banco."
        />
        <SubmitButton>Salvar</SubmitButton>
      </ActionForm>
      <section className="space-y-3 border-t border-line pt-6">
        <h2 className="text-lg font-semibold">Cadastros</h2>
        <div className="flex flex-wrap gap-3">
          <Link href="/viajantes" className="btn">
            Viajantes
          </Link>
          <Link href="/modelos" className="btn">
            Modelos de checklist
          </Link>
        </div>
      </section>
      <section className="space-y-3 border-t border-line pt-6">
        <h2 className="text-lg font-semibold">Seus dados</h2>
        <p className="text-soft">
          As despesas abrem no Excel ou no Google Planilhas. A cópia completa tem tudo, menos os arquivos dos documentos.
        </p>
        <div className="flex flex-wrap gap-3">
          <a href="/exportar/despesas" download className="btn">
            Baixar despesas (CSV)
          </a>
          <a href="/exportar/dados" download className="btn">
            Baixar tudo (JSON)
          </a>
        </div>
        <p className="pt-3 text-soft">Para conhecer os recursos, crie uma viagem fictícia. Depois é só excluí-la.</p>
        <SampleButton />
      </section>
      <form action={signOut} className="border-t border-line pt-6">
        <p className="mb-3 text-soft wrap-anywhere">Você entrou como {email}.</p>
        <button type="submit" className="btn">
          Sair
        </button>
      </form>
    </div>
  );
}
