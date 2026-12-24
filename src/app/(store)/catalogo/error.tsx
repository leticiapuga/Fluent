"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="py-16" role="alert">
      <h1>Catálogo indisponível</h1>
      <p className="my-6">
        Não foi possível consultar os produtos. Tente novamente em alguns instantes.
      </p>
      <button className="btn" onClick={reset}>
        Tentar novamente
      </button>
    </section>
  );
}
