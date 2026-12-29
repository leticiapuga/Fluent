"use client";
import { T } from "@/components/language";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="py-16" role="alert">
      <h1>
        <T>Catálogo indisponível</T>
      </h1>
      <p className="my-6">
        <T>
          Não foi possível consultar os produtos. Tente novamente em alguns instantes.
        </T>
      </p>
      <button className="btn" onClick={reset}>
        <T>Tentar novamente</T>
      </button>
    </section>
  );
}
