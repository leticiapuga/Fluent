import { T } from "@/components/language";
export default function Loading() {
  return (
    <main role="status" className="wrap grid max-w-3xl gap-4 py-10">
      <p>
        <T>Carregando indicadores…</T>
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-36 rounded-2xl bg-border motion-safe:animate-pulse" />
        ))}
      </div>
    </main>
  );
}
