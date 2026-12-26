"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="py-16 text-center">
      <h1 className="text-2xl font-semibold">Não foi possível carregar</h1>
      <p className="mt-2 text-soft">Confira sua conexão. Seus dados não foram alterados.</p>
      <button type="button" className="btn btn-primary mt-6" onClick={reset}>
        Tentar de novo
      </button>
    </div>
  );
}
