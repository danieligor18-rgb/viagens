import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-2xl font-semibold">Não encontramos esta página</h1>
      <p className="mt-2 text-soft">Ela pode ter sido excluída ou o endereço está incorreto.</p>
      <Link href="/viagens" className="btn btn-primary mt-6">
        Ver viagens
      </Link>
    </main>
  );
}
