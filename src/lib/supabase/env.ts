const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export function supabaseEnv() {
  if (!url || !key) {
    throw new Error(
      "Faltam as variáveis do Supabase. Copie .env.example para .env.local e preencha os dois valores.",
    );
  }
  return { url, key };
}
