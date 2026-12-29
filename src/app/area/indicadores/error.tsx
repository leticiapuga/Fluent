"use client";
import { T } from "@/components/language";
import Link from "next/link";
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="wrap grid max-w-3xl gap-4 py-10">
      <h1 role="alert">
        <T>Não foi possível carregar os indicadores.</T>
      </h1>
      <button className="btn" onClick={() => retry()}>
        <T>Tentar novamente</T>
      </button>
      <Link className="underline" href="/area">
        <T>Minha área</T>
      </Link>
    </main>
  );
}
