import { T } from "@/components/language";
import Link from "next/link";
import { z } from "zod";
import { AccessDialog } from "@/modules/learning/access-dialog";
import { ReceiptText, ArrowRight } from "lucide-react";
import { session } from "@/modules/identity/session";
import { money, dateTime, statusText, type State } from "@/modules/commerce/domain";
export default async function Orders({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string }>;
}) {
  const { db, person } = await session("aluno");
  const page = z.coerce
    .number()
    .int()
    .min(1)
    .max(50000)
    .catch(1)
    .parse((await searchParams).pagina);
  const start = 10 * (page - 1);
  const { data } = await db
    .from("orders")
    .select("id,created_at,total_cents,state,order_items(title,product_id)")
    .eq("student_id", person.id)
    .order("created_at", { ascending: false })
    .order("id")
    .range(start, start + 10)
    .throwOnError();
  return (
    <main id="conteudo" className="mx-auto grid max-w-5xl gap-6 px-5 py-10 sm:px-8">
      <h1 className="text-3xl sm:text-4xl">
        <T>Meus pedidos</T>
      </h1>
      {!data.length && (
        <p>
          <T>Nenhum pedido nesta página.</T>
        </p>
      )}
      {data.slice(0, 10).map((o) => (
        <article
          key={o.id}
          className="min-w-0 overflow-hidden rounded-3xl border border-border bg-card shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
            <h2 className="flex items-center gap-2 text-lg">
              <ReceiptText size={20} className="text-primary" aria-hidden />
              <T>Pedido #</T>
              {o.id.slice(0, 8)}
            </h2>
            <time className="text-sm text-muted" dateTime={o.created_at}>
              {dateTime(o.created_at)}
            </time>
            <span
              className={
                "rounded-full px-3 py-1 text-sm font-semibold " +
                (o.state === "aprovado"
                  ? "bg-teal-50 text-deep"
                  : o.state === "pendente"
                    ? "bg-amber-100 text-amber-950"
                    : "bg-orange-100 text-orange-950")
              }
            >
              <T>{statusText[o.state as State]}</T>
            </span>
          </div>
          <ul className="divide-y divide-border px-5">
            {o.order_items.map((item) => (
              <li
                key={item.product_id}
                className="flex flex-wrap items-center justify-between gap-3 py-4"
              >
                <strong className="wrap-anywhere">{item.title}</strong>
                {o.state === "aprovado" && (
                  <AccessDialog id={item.product_id} title={item.title} />
                )}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border bg-background px-5 py-4">
            <strong className="text-lg">Total {money(o.total_cents)}</strong>
            <Link className="more" href={"/area/pedidos/" + o.id}>
              <T>Ver pedido</T> <ArrowRight size={17} aria-hidden />
            </Link>
          </div>
        </article>
      ))}
      <nav className="flex gap-5">
        {page > 1 && (
          <Link href={"?pagina=" + (page - 1)}>
            <T>Anterior</T>
          </Link>
        )}
        {data.length > 10 && (
          <Link href={"?pagina=" + (page + 1)}>
            <T>Próxima</T>
          </Link>
        )}
      </nav>
    </main>
  );
}
