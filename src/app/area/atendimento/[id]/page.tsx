import { T } from "@/components/language";
import { z } from "zod";
import { notFound } from "next/navigation";
import { Panel, type Query } from "@/modules/identity/ui";
import { dateTime } from "@/modules/commerce/domain";
import { viewer, team } from "@/modules/support/server";
import { ticket, event, states } from "@/modules/support/domain";
import { Summary, Text } from "@/modules/support/ui";
import { update } from "@/modules/support/actions";
export default async function Detail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Query;
}) {
  const context = await viewer();
  const { db, person } = context;
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { data } = await db
    .from("tickets")
    .select()
    .eq("id", id)
    .maybeSingle()
    .throwOnError();
  if (!data) notFound();
  const t = ticket.parse(data);
  const admin = person.role === "administrador",
    student = person.role === "aluno",
    active = t.status !== "resolvido";
  const agents = await team(context);
  const eligible = agents.filter(
    (a) =>
      a.active &&
      a.id !== t.agent_id &&
      a.support_agents?.available &&
      a.support_agents.categories.includes(t.category),
  );
  const history = event
    .array()
    .parse(
      (
        await db
          .from("ticket_events")
          .select("seq,occurred_at,actor_role,kind,body,state")
          .eq("ticket_id", id)
          .order("seq")
          .throwOnError()
      ).data,
    );
  const save = update.bind(null, id);
  return (
    <Panel title={t.subject} signed code={(await searchParams).aviso}>
      <Summary t={t} />
      <p className="text-sm">
        <T>Abertura em</T> {dateTime(t.opened_at)} <T>· Horário de Brasília</T>
      </p>
      {admin && (
        <section className="grid gap-3 rounded-xl bg-background p-4">
          <h2>
            {agents.find((a) => a.id === t.agent_id)?.full_name ?? "Sem responsável"}
          </h2>
          {active &&
            (eligible.length ? (
              <form action={save}>
                <label>
                  <T>Novo responsável</T>
                  <select name="destination" required defaultValue="">
                    <option value="" disabled>
                      <T>Selecione um atendente</T>
                    </option>
                    {eligible.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.full_name}
                      </option>
                    ))}
                  </select>
                </label>
                <button name="operation" value="atribuir">
                  <T>Confirmar atribuição</T>
                </button>
              </form>
            ) : (
              <p>
                <T>
                  Nenhum outro atendente elegível. Confira as categorias e a
                  disponibilidade da equipe.
                </T>
              </p>
            ))}
          {active && t.agent_id && (
            <form action={save}>
              <button name="operation" value="atribuir">
                <T>Devolver à fila</T>
              </button>
            </form>
          )}
        </section>
      )}
      <h2>
        <T>Histórico do chamado</T>
      </h2>
      <ol className="grid min-w-0 gap-3">
        {history.map((e) => (
          <li
            key={e.seq}
            className={
              "rounded-xl p-4 " +
              (e.actor_role === "aluno" && e.kind !== "atribuicao"
                ? "bg-teal-50"
                : "bg-background")
            }
          >
            <p className="mb-2 text-sm font-semibold text-deep">
              {e.kind === "atribuicao"
                ? "Responsável"
                : e.kind === "resolucao"
                  ? "Resolução"
                  : e.actor_role === "aluno"
                    ? "Aluno"
                    : "Atendente"}{" "}
              · {dateTime(e.occurred_at)} · {states[e.state]}
            </p>
            <p className="whitespace-pre-wrap break-words">{e.body}</p>
          </li>
        ))}
      </ol>
      {active && !admin && (
        <form action={save}>
          <Text label="Mensagem" />
          <button name="operation" value="responder">
            <T>Enviar resposta</T>
          </button>
        </form>
      )}
      {active && person.role === "atendente" && (
        <>
          <form action={save}>
            {t.status === "andamento" ? (
              <button name="operation" value="aguardando">
                <T>Aguardar aluno</T>
              </button>
            ) : (
              <button name="operation" value="andamento">
                {t.status === "aberto" ? "Iniciar atendimento" : "Retomar atendimento"}
              </button>
            )}
          </form>
          {t.status !== "aberto" && (
            <form action={save}>
              <Text label="Resolução" />
              <button name="operation" value="resolver">
                <T>Resolver chamado</T>
              </button>
            </form>
          )}
        </>
      )}
      {t.rating ? (
        <section className="rounded-xl bg-teal-50 p-4">
          <h2>
            <T>Avaliação ·</T> {t.rating}/5
          </h2>
          <p className="break-words">{t.feedback}</p>
        </section>
      ) : (
        !active &&
        student && (
          <form action={save}>
            <h2>
              <T>Avaliar atendimento</T>
            </h2>
            <label>
              <T>Nota</T>
              <select name="score" defaultValue="" required>
                <option value="" disabled>
                  <T>Selecione de 1 a 5</T>
                </option>
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <Text label="Comentário (opcional)" required={false} />
            <button name="operation" value="avaliar">
              <T>Enviar avaliação</T>
            </button>
          </form>
        )
      )}
    </Panel>
  );
}
