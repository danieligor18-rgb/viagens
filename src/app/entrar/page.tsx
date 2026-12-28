import type { Metadata } from "next";
import { ActionForm, Input, SubmitButton } from "@/components/form";
import { ClearOffline } from "@/components/offline";
import { signIn } from "./actions";

export const metadata: Metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 py-10">
      <ClearOffline />
      <h1 className="text-3xl font-semibold">Viagens</h1>
      <p className="mt-1 mb-8 text-soft">Entre para ver e planejar suas viagens.</p>
      <ActionForm action={signIn} className="space-y-5">
        <Input label="E-mail" name="email" type="email" autoComplete="username" autoCapitalize="none" />
        <Input label="Senha" name="password" type="password" autoComplete="current-password" />
        <SubmitButton className="w-full">Entrar</SubmitButton>
      </ActionForm>
    </main>
  );
}
