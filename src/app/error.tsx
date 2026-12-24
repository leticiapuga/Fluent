"use client";
import { useEffect } from "react";
import { logError } from "@/lib/errors";
export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => logError("render", error), [error]);
  return (
    <main className="p-8">
      <h1>Não foi possível carregar a página.</h1>
      <button className="mt-4 underline" onClick={reset}>
        Tentar novamente
      </button>
    </main>
  );
}
