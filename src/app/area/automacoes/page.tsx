import Link from "next/link";
import { session } from "@/modules/identity/session";
import { Panel, type Query } from "@/modules/identity/ui";
import { kind, kinds, state, states, job, pageNumber } from "@/modules/automation/domain";
import { processJobs } from "@/modules/automation/actions";
import { dateTime } from "@/modules/commerce/domain";
const results = {
  ...states,
  reprocessado: "Reprocessamento solicitado",
};
export default async function Automations({ searchParams }: { searchParams: Query }) {
  const { db } = await session("administrador");
  const q = await searchParams;
  const page = pageNumber(q.pagina);
  const type = kind.safeParse(q.tipo).data,
    status = state.safeParse(q.status).data;
  let query = db
    .from("automation_events")
    .select("*,automation_runs(*),test_mail(subject,body)", { count: "exact" });
  if (type) query = query.eq("kind", type);
  if (status) query = query.eq("state", status);
  const { data, count } = await query
    .order("created_at", { ascending: false })
    .order("id")
    .range((page - 1) * 15, page * 15 - 1)
    .throwOnError();
  const list = job.array().parse(data);
  const path = "?tipo=" + (type ?? "") + "&status=" + (status ?? "") + "&pagina=";
  return (
    <Panel signed title="Central de automações" code={q.aviso}>
      <div className="grid gap-2 rounded-xl bg-teal-50 p-4">
        <strong>Fila de automações · a cada minuto</strong>
        <p>
          Pagamento e acesso são confirmados juntos pelo webhook. Reprocessar avisos
          mantém a vigência original.
        </p>
        <small>
          Os e-mails ficam em uma caixa de teste interna. Horário de Brasília.
        </small>
      </div>
      <form action={processJobs.bind(null, null)}>
        <button>Processar lote disponível</button>
      </form>
      <form method="get" className="sm:!grid-cols-2">
        <label>
          Automação
          <select name="tipo" defaultValue={type ?? ""}>
            <option value="">Todas</option>
            {Object.entries(kinds).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select name="status" defaultValue={status ?? ""}>
            <option value="">Todos</option>
            {Object.entries(states).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button>Filtrar</button>
        <Link href="/area/automacoes" className="self-center">
          Limpar filtros
        </Link>
      </form>
      <h2>Eventos ({count})</h2>
      {!list.length && <p>Nenhum evento encontrado.</p>}
      {list.map((e) => (
        <article
          className="grid min-w-0 gap-2 rounded-xl border border-border p-4"
          key={e.id}
        >
          <h3 className="font-bold">{kinds[e.kind]}</h3>
          <p className={e.error_code ? "text-red-800" : "text-primary"}>
            {states[e.state]}
            {e.error_code && " · " + e.error_code}
          </p>
          <p className="text-sm">
            Registro em {dateTime(e.created_at)} · Ciclo {e.cycle + 1} · Tentativas{" "}
            {e.attempts}
          </p>
          {["pendente", "repetir"].includes(e.state) && (
            <p>Executar a partir de {dateTime(e.due_at)}</p>
          )}
          <details>
            <summary className="cursor-pointer font-semibold">
              Histórico de execução
            </summary>
            <p className="my-2 break-all text-sm">Evento {e.id}</p>
            <p className="break-all text-sm">
              {e.ticket_id ? "Chamado " + e.ticket_id : "Pedido " + e.order_id}
            </p>
            {!e.automation_runs.length && <p>Sem tentativas.</p>}
            <ol>
              {e.automation_runs
                .sort((a, b) => b.id - a.id)
                .map((r) => (
                  <li className="mt-2 border-t border-border py-2 text-sm" key={r.id}>
                    {dateTime(r.started_at)} · {r.provider} · Ciclo {r.cycle + 1} ·{" "}
                    {r.attempt > 0 && "Tentativa " + r.attempt + " · "}
                    {results[r.result]}
                    {r.error_code && " · " + r.error_code}
                  </li>
                ))}
            </ol>
          </details>
          {e.test_mail && (
            <details>
              <summary className="cursor-pointer font-semibold">Prévia do e-mail</summary>
              <p className="mt-2 font-bold">{e.test_mail.subject}</p>
              <p className="whitespace-pre-wrap break-all">{e.test_mail.body}</p>
            </details>
          )}
          {e.state === "falhou" && (
            <form action={processJobs.bind(null, e.id)}>
              <button>Reprocessar evento</button>
            </form>
          )}
        </article>
      ))}
      <nav className="flex justify-between">
        {page > 1 && <Link href={path + (page - 1)}>Anterior</Link>}
        {page * 15 < (count ?? 0) && <Link href={path + (page + 1)}>Próxima</Link>}
      </nav>
    </Panel>
  );
}
