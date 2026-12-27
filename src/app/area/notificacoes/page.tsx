import Link from "next/link";
import { session } from "@/modules/identity/session";
import { Panel, type Query } from "@/modules/identity/ui";
import { notification, pageNumber } from "@/modules/automation/domain";
import { dateTime } from "@/modules/commerce/domain";
import { markRead } from "@/modules/automation/actions";
export default async function Inbox({ searchParams }: { searchParams: Query }) {
  const { db } = await session();
  const { pagina, aviso } = await searchParams;
  const page = pageNumber(pagina);
  const { data, count } = await db
    .from("notifications")
    .select("id,message,path,created_at,read_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id")
    .range((page - 1) * 20, page * 20 - 1)
    .throwOnError();
  return (
    <Panel title="Notificações" signed code={aviso}>
      {!data.length && <p>Nenhuma notificação por aqui.</p>}
      {notification
        .array()
        .parse(data)
        .map((n) => (
          <article
            key={n.id}
            className={
              "grid gap-3 rounded-xl border border-border p-4 " +
              (!n.read_at ? "bg-teal-50" : "")
            }
          >
            <p className="text-sm text-muted">
              {n.read_at ? "Lida" : "Nova"} · {dateTime(n.created_at)}
            </p>
            <Link prefetch={false} href={n.path}>
              {n.message}
            </Link>
            {!n.read_at && (
              <form action={markRead.bind(null, n.id)}>
                <button>Marcar como lida</button>
              </form>
            )}
          </article>
        ))}
      <nav className="flex justify-between">
        {page > 1 && <Link href={"?pagina=" + (page - 1)}>Anterior</Link>}
        {page * 20 < (count ?? 0) && <Link href={"?pagina=" + (page + 1)}>Próxima</Link>}
      </nav>
    </Panel>
  );
}
