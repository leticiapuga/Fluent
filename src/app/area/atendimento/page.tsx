import { T } from "@/components/language";
import { Clock3 } from "lucide-react";
import Link from "next/link";
import { Panel, type Query } from "@/modules/identity/ui";
import { viewer, root, team } from "@/modules/support/server";
import {
  states,
  priorities,
  deadlines,
  status,
  priority,
  ticket,
} from "@/modules/support/domain";
import { NewTicket, Team, Summary, options } from "@/modules/support/ui";
export default async function Page({ searchParams }: { searchParams: Query }) {
  const context = await viewer();
  const { db, person } = context;
  const admin = person.role === "administrador",
    student = person.role === "aluno";
  const agents = await team(context);
  const q = await searchParams;
  const filters = new URLSearchParams();
  const state = status.safeParse(q.status).data;
  const rank = priority.safeParse(q.prioridade).data;
  const deadline =
    typeof q.prazo === "string" && Object.hasOwn(deadlines, q.prazo) ? q.prazo : "";
  const page =
    typeof q.pagina === "string" && /^[1-9]\d{0,5}$/.test(q.pagina)
      ? Number(q.pagina)
      : 1;
  const now = new Date().toISOString();
  let query = db.from("tickets").select("*", { count: "exact" });
  if (state) {
    query = query.eq("status", state);
    filters.set("status", state);
  }
  if (rank) {
    query = query.eq("priority", rank);
    filters.set("prioridade", rank);
  }
  if (deadline) {
    filters.set("prazo", deadline);
    query = query.is("resolved_at", null);
    if (deadline === "atrasado") query = query.lt("due_at", now);
    else if (deadline === "fila") query = query.is("agent_id", null);
    else {
      query = query.gte("due_at", now);
      if (deadline === "hoje")
        query = query.lte("due_at", new Date(Date.parse(now) + 14400000).toISOString());
    }
  }
  const { data, count } = await query
    .order("resolved_at", { nullsFirst: true, ascending: false })
    .order("due_at")
    .order("id")
    .range((page - 1) * 15, page * 15 - 1)
    .throwOnError();
  const list = ticket.array().parse(data);
  const late = admin
    ? (
        await db
          .from("tickets")
          .select("id", { head: true, count: "exact" })
          .is("resolved_at", null)
          .lt("due_at", now)
          .throwOnError()
      ).count
    : 0;
  return (
    <Panel title="Central de atendimento" signed code={q.aviso}>
      <section className="flex items-center gap-4 rounded-2xl bg-deep p-5 text-white">
        <Clock3 className="shrink-0 text-lime" aria-hidden />
        <div>
          <h2>
            <T>Horário de atendimento</T>
          </h2>
          <p className="mt-1 text-sm">
            <T>Segunda a sexta, das 08:00 às 18:00 (horário de Brasília).</T>
          </p>
        </div>
      </section>
      {student && <NewTicket />}
      {admin && (
        <>
          <Team agents={agents} />
          <div className="flex flex-wrap gap-5 rounded-xl bg-background p-4">
            <Link href={root + "?prazo=atrasado"}>
              <T>Atrasados (</T>
              {late})
            </Link>
            <Link href={root + "?prazo=fila"}>
              <T>Fila sem responsável</T>
            </Link>
          </div>
        </>
      )}
      <h2>
        <T>
          {student ? "Meus chamados" : admin ? "Todos os chamados" : "Atribuídos a mim"}
        </T>{" "}
        ({count})
      </h2>
      <p className="text-sm text-muted">
        <T>
          Horário de Brasília. O prazo corre desde a abertura, inclusive enquanto o
          atendimento aguarda o aluno.
        </T>
      </p>
      {!student && (
        <form method="get" className="sm:!grid-cols-3">
          <label>
            <T>Status</T>
            <select name="status" defaultValue={state ?? ""}>
              <option value="">
                <T>Todos</T>
              </option>
              {options(states)}
            </select>
          </label>
          <label>
            <T>Prioridade</T>
            <select name="prioridade" defaultValue={rank ?? ""}>
              <option value="">
                <T>Todas</T>
              </option>
              {options(priorities)}
            </select>
          </label>
          <label>
            <T>Prazo</T>
            <select name="prazo" defaultValue={deadline}>
              <option value="">
                <T>Todos</T>
              </option>
              {options(
                admin
                  ? deadlines
                  : {
                      atrasado: deadlines.atrasado,
                      hoje: deadlines.hoje,
                      prazo: deadlines.prazo,
                    },
              )}
            </select>
          </label>
          <button>
            <T>Filtrar</T>
          </button>
          <Link className="self-center" href={root}>
            <T>Limpar filtros</T>
          </Link>
        </form>
      )}
      {!list.length && (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-muted">
          <T>Nenhum chamado encontrado.</T>
        </p>
      )}
      {list.map((t) => (
        <article
          key={t.id}
          className="grid min-w-0 gap-3 rounded-2xl border border-border p-5 shadow-sm"
        >
          <h3 className="font-bold">
            <Link prefetch={false} href={root + "/" + t.id}>
              {t.subject}
            </Link>
          </h3>
          <Summary t={t} />
          {admin && (
            <p className="break-words">
              {agents.find((a) => a.id === t.agent_id)?.full_name ?? "Sem responsável"}
            </p>
          )}
        </article>
      ))}
      <nav className="flex justify-between">
        {page > 1 && (
          <Link href={root + "?" + filters + "&pagina=" + (page - 1)}>
            <T>Anterior</T>
          </Link>
        )}
        {page * 15 < (count ?? 0) && (
          <Link href={root + "?" + filters + "&pagina=" + (page + 1)}>
            <T>Próxima</T>
          </Link>
        )}
      </nav>
    </Panel>
  );
}
