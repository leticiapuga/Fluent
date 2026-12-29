import { T } from "@/components/language";
import { CategorySelect } from "./category-select";
import { categories, priorities, states, late, type Ticket } from "./domain";
import { dateTime } from "@/modules/commerce/domain";
import { configure, openTicket } from "./actions";
import type { team } from "./server";
export function options(labels: Record<string, string>) {
  return Object.entries(labels).map(([id, name]) => (
    <option key={id} value={id}>
      <T>{name}</T>
    </option>
  ));
}
export function Text({
  label,
  name = "message",
  required = true,
}: {
  label: string;
  name?: string;
  required?: boolean;
}) {
  return (
    <label>
      <T>{label}</T>
      <textarea
        rows={4}
        name={name}
        required={required}
        maxLength={required ? 4000 : 1000}
      />
    </label>
  );
}
export function NewTicket() {
  return (
    <details className="rounded-2xl border border-border bg-background p-5">
      <summary className="cursor-pointer font-bold text-deep">
        <T>Abrir chamado</T>
      </summary>
      <form className="mt-4" action={openTicket}>
        <label>
          <T>Assunto</T>
          <input required name="topic" minLength={3} maxLength={140} />
        </label>
        <CategorySelect />
        <Text label="Descrição" name="description" />
        <small>
          <T>Não envie senhas nem dados de cartão.</T>
        </small>
        <button>
          <T>Enviar chamado</T>
        </button>
      </form>
    </details>
  );
}
export function Team({ agents }: { agents: Awaited<ReturnType<typeof team>> }) {
  return (
    <details className="rounded-xl bg-teal-50 p-4">
      <summary className="cursor-pointer font-bold">
        <T>Equipe e disponibilidade</T>
      </summary>
      <p className="my-3 text-sm">
        <T>
          Escolha pelo menos uma categoria por atendente. Ao ativar a disponibilidade, a
          fila é distribuída automaticamente. Pausar novas atribuições mantém os chamados
          atuais.
        </T>
      </p>
      {!agents.length && (
        <p>
          <T>Convide um atendente em Minha área.</T>
        </p>
      )}
      {agents.map((a) => (
        <form
          className="mt-3 rounded-xl bg-white p-4"
          key={a.id}
          action={configure.bind(null, a.id)}
        >
          <strong className="break-words">
            {a.full_name} ·{" "}
            {!a.active
              ? "Conta inativa"
              : a.support_agents?.available
                ? "Disponível"
                : "Indisponível"}
          </strong>
          {a.active && (
            <>
              <fieldset className="grid gap-2 sm:grid-cols-2">
                <legend className="mb-2 font-bold">
                  <T>Categorias</T>
                </legend>
                {Object.entries(categories).map(([key, label]) => (
                  <label key={key} className="!flex items-center">
                    <input
                      type="checkbox"
                      className="!w-4"
                      name="skills"
                      value={key}
                      defaultChecked={
                        a.support_agents?.categories.some((c) => c === key) ?? true
                      }
                    />
                    <T>{label}</T>
                  </label>
                ))}
              </fieldset>
              <label className="!flex items-center">
                <input
                  className="!w-4"
                  type="checkbox"
                  name="enabled"
                  defaultChecked={a.support_agents?.available}
                />
                <T>Disponível para novos chamados</T>
              </label>
              <button>
                <T>Salvar disponibilidade</T>
              </button>
            </>
          )}
        </form>
      ))}
    </details>
  );
}
export function Summary({ t }: { t: Ticket }) {
  const overdue = late(t);
  return (
    <div className="grid gap-2 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <strong className="rounded-full bg-teal-50 px-3 py-1 text-deep">
          <T>{states[t.status]}</T>
        </strong>
        <span>
          <T>{categories[t.category]}</T>
        </span>
        <span>
          <T>Prioridade</T> <T>{priorities[t.priority].toLowerCase()}</T>
        </span>
      </div>
      <p className={overdue ? "font-bold text-red-800" : "text-muted"}>
        <T>
          {t.resolved_at
            ? overdue
              ? "Resolvido com atraso"
              : "Resolvido no prazo"
            : overdue
              ? "Atrasado"
              : "Prazo de resolução"}
        </T>{" "}
        · {dateTime(t.due_at)}
      </p>
    </div>
  );
}
