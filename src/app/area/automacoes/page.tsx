import { T } from "@/components/language";
import Link from "next/link";
import { session } from "@/modules/identity/session";
import { Panel, type Query } from "@/modules/identity/ui";
import { kind, kinds, state, states, job, pageNumber } from "@/modules/automation/domain";
import {
  processJobs,
  saveMode,
  reconcile,
  testConnection,
} from "@/modules/automation/actions";
import { config, eligible, modes } from "@/modules/automation/n8n";
import { z } from "zod";
import { dateTime } from "@/modules/commerce/domain";
const results = {
  ...states,
  reprocessado: "Reprocessamento solicitado",
  fallback: "Retorno seguro ao nativo",
  confirmado: "Decisão confirmada",
  conciliado: "Conciliado pelo administrador",
};
export default async function Automations({ searchParams }: { searchParams: Query }) {
  const { db } = await session("administrador");
  const enabled = !!config();
  const preferences = z
    .array(z.object({ kind: eligible, mode: modes }))
    .parse(
      (await db.from("automation_modes").select().order("kind").throwOnError()).data,
    );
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
        <strong>
          <T>Fila de automações · a cada minuto</T>
        </strong>
        <p>
          <T>
            Pagamento e acesso são confirmados juntos pelo webhook. Reprocessar avisos
            mantém a vigência original.
          </T>
        </p>
        <small>
          <T>Os e-mails ficam em uma caixa de teste interna. Horário de Brasília.</T>
        </small>
      </div>
      <details className="rounded-xl border border-border p-4">
        <summary className="cursor-pointer font-bold">
          <T>Mecanismos de execução</T>
        </summary>
        <p className="my-3 text-sm">
          {enabled
            ? "Teste a conexão antes de mudar o mecanismo."
            : "n8n opcional. Configure N8N_URL e N8N_TOKEN no servidor para habilitar."}{" "}
          <T>
            O modo automático usa o nativo somente quando o envio não ocorreu. Alterações
            valem para novas execuções.
          </T>
        </p>
        <form action={testConnection}>
          <button disabled={!enabled}>
            <T>Testar conexão com n8n</T>
          </button>
        </form>
        {preferences.map((p) => (
          <form
            key={p.kind}
            className="mt-4 border-t border-border pt-4"
            action={saveMode}
          >
            <input type="hidden" name="kind" value={p.kind} />
            <label>
              {kinds[p.kind]}
              <select name="mode" defaultValue={p.mode}>
                <option value="nativo">
                  <T>Nativo</T>
                </option>
                <option disabled={!enabled} value="n8n">
                  n8n
                </option>
                <option disabled={!enabled} value="automatico">
                  <T>Automático com fallback seguro</T>
                </option>
              </select>
            </label>
            <button>
              <T>Salvar mecanismo</T>
            </button>
          </form>
        ))}
      </details>
      <form action={processJobs.bind(null, null)}>
        <button>
          <T>Processar lote disponível</T>
        </button>
      </form>
      <form method="get" className="sm:!grid-cols-2">
        <label>
          <T>Automação</T>
          <select name="tipo" defaultValue={type ?? ""}>
            <option value="">
              <T>Todas</T>
            </option>
            {Object.entries(kinds).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <T>Status</T>
          <select name="status" defaultValue={status ?? ""}>
            <option value="">
              <T>Todos</T>
            </option>
            {Object.entries(states).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button>
          <T>Filtrar</T>
        </button>
        <Link href="/area/automacoes" className="self-center">
          <T>Limpar filtros</T>
        </Link>
      </form>
      <h2>
        <T>Eventos (</T>
        {count})
      </h2>
      {!list.length && (
        <p>
          <T>Nenhum evento encontrado.</T>
        </p>
      )}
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
            <T>Registro em</T> {dateTime(e.created_at)} <T>· Ciclo</T> {e.cycle + 1}{" "}
            <T>· Tentativas</T> {e.attempts}
          </p>
          {["pendente", "repetir"].includes(e.state) && (
            <p>
              <T>Executar a partir de</T> {dateTime(e.due_at)}
            </p>
          )}
          <details>
            <summary className="cursor-pointer font-semibold">
              <T>Histórico de execução</T>
            </summary>
            <p className="my-2 break-all text-sm">
              <T>Evento</T> {e.id}
            </p>
            <p className="break-all text-sm">
              {e.ticket_id ? "Chamado " + e.ticket_id : "Pedido " + e.order_id}
            </p>
            {!e.automation_runs.length && (
              <p>
                <T>Sem tentativas.</T>
              </p>
            )}
            <ol>
              {e.automation_runs
                .sort((a, b) => b.id - a.id)
                .map((r) => (
                  <li className="mt-2 border-t border-border py-2 text-sm" key={r.id}>
                    {dateTime(r.started_at)} · {r.provider} <T>· Ciclo</T> {r.cycle + 1} ·{" "}
                    {r.attempt > 0 && "Tentativa " + r.attempt + " · "}
                    {results[r.result]}
                    {r.error_code && " · " + r.error_code}
                  </li>
                ))}
            </ol>
          </details>
          {e.test_mail && (
            <details>
              <summary className="cursor-pointer font-semibold">
                <T>Prévia do e-mail</T>
              </summary>
              <p className="mt-2 font-bold">{e.test_mail.subject}</p>
              <p className="whitespace-pre-wrap break-all">{e.test_mail.body}</p>
            </details>
          )}
          {e.state === "indeterminado" && (
            <form action={reconcile.bind(null, e.id)}>
              <p className="break-all">
                <T>Confira a execução no n8n pela chave fluent:</T>
                {e.id}
                <T>. Se houver dúvida, mantenha o evento pendente de conferência.</T>
              </p>
              <label>
                <T>Resultado verificado</T>
                <select required defaultValue="" name="verified">
                  <option value="" disabled>
                    <T>Selecione o resultado</T>
                  </option>
                  <option value="ausente">
                    <T>Envio não executado · reagendar</T>
                  </option>
                  <option value="ignorar">
                    <T>ignorar</T>
                  </option>
                  {(e.kind === "distribuir"
                    ? ["distribuir:alta", "distribuir:media", "distribuir:baixa"]
                    : e.kind === "atraso"
                      ? ["alertar"]
                      : ["solicitar"]
                  ).map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </label>
              <label className="!flex">
                <input type="checkbox" required name="checked" className="!w-4" />
                <T>Conferi o histórico e a chave no n8n</T>
              </label>
              <button>
                <T>Conciliar evento</T>
              </button>
            </form>
          )}
          {e.state === "falhou" && (
            <form action={processJobs.bind(null, e.id)}>
              <button>
                <T>Reprocessar evento</T>
              </button>
            </form>
          )}
        </article>
      ))}
      <nav className="flex justify-between">
        {page > 1 && (
          <Link href={path + (page - 1)}>
            <T>Anterior</T>
          </Link>
        )}
        {page * 15 < (count ?? 0) && (
          <Link href={path + (page + 1)}>
            <T>Próxima</T>
          </Link>
        )}
      </nav>
    </Panel>
  );
}
