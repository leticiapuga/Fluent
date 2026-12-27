"use client";
import Link from "next/link";
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="wrap grid max-w-3xl gap-4 py-10">
      <h1 role="alert">Não foi possível carregar os indicadores.</h1>
      <button className="btn" onClick={() => retry()}>
        Tentar novamente
      </button>
      <Link className="underline" href="/area">
        Minha área
      </Link>
    </main>
  );
}
