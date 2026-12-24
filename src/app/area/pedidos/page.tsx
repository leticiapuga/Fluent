import Link from "next/link";
import { z } from "zod";
import { Panel } from "@/modules/identity/ui";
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
    .select("id,created_at,total_cents,state,order_items(title)")
    .eq("student_id", person.id)
    .order("created_at", { ascending: false })
    .order("id")
    .range(start, start + 10)
    .throwOnError();
  return (
    <Panel title="Meus pedidos" signed>
      {!data.length && <p>Nenhum pedido nesta página.</p>}
      {data.slice(0, 10).map((o) => (
        <article key={o.id} className="grid gap-2 border-b border-border pb-6">
          <p className="text-sm">
            {dateTime(o.created_at)} · #{o.id.slice(0, 8)}
          </p>
          <strong>
            {statusText[o.state as State]} · {money(o.total_cents)}
          </strong>
          <p>{o.order_items.map((i) => i.title).join(", ")}</p>
          <Link href={"/area/pedidos/" + o.id}>Ver pedido</Link>
        </article>
      ))}
      <nav className="flex gap-5">
        {page > 1 && <Link href={"?pagina=" + (page - 1)}>Anterior</Link>}
        {data.length > 10 && <Link href={"?pagina=" + (page + 1)}>Próxima</Link>}
      </nav>
      <Link href="/carrinho">Ir para o carrinho</Link>
    </Panel>
  );
}
