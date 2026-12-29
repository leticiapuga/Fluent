import { T } from "@/components/language";
export function Skeleton() {
  return (
    <div role="status" className="grid gap-6 md:grid-cols-3">
      <span className="sr-only">
        <T>Carregando produtos…</T>
      </span>
      {[1, 2, 3].map((n) => (
        <div key={n} className="h-72 animate-pulse rounded-2xl bg-border" />
      ))}
    </div>
  );
}
