"use client";
import { T } from "@/components/language";
import { useEffect } from "react";
import { logError } from "@/lib/errors";
export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => logError("render", error), [error]);
  return (
    <main className="p-8">
      <h1>
        <T>Não foi possível carregar a página.</T>
      </h1>
      <button className="mt-4 underline" onClick={reset}>
        <T>Tentar novamente</T>
      </button>
    </main>
  );
}
