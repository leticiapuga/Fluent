import { categories, priorities, states, late, type Ticket } from "./domain";
import { dateTime } from "@/modules/commerce/domain";
import { configure, openTicket } from "./actions";
import type { team } from "./server";
export function options(labels: Record<string, string>) {
  return Object.entries(labels).map(([id, name]) => (
    <option key={id} value={id}>
      {name}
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
      {label}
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
    <details className="rounded-xl bg-teal-50 p-4">
      <summary className="cursor-pointer font-bold text-deep">Abrir chamado</summary>
      <form className="mt-4" action={openTicket}>
        <label>
          Assunto
          <input required name="topic" minLength={3} maxLength={140} />
        </label>
        <label>
          Categoria
          <select required name="category_key" defaultValue="">
            <option value="" disabled>
              Escolha uma categoria
            </option>
            {options(categories)}
          </select>
        </label>
        <Text label="Descrição" name="description" />
        <small>Não envie senhas nem dados de cartão.</small>
        <button>Enviar chamado</button>
      </form>
    </details>
  );
}
export function Team({ agents }: { agents: Awaited<ReturnType<typeof team>> }) {
  return (
    <details className="rounded-xl bg-teal-50 p-4">
      <summary className="cursor-pointer font-bold">Equipe e disponibilidade</summary>
      <p className="my-3 text-sm">
        Escolha pelo menos uma categoria por atendente. Ao ativar a disponibilidade, a
        fila é distribuída automaticamente. Pausar novas atribuições mantém os chamados
        atuais.
      </p>
      {!agents.length && <p>Convide um atendente em Minha área.</p>}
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
                <legend className="mb-2 font-bold">Categorias</legend>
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
                    {label}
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
                Disponível para novos chamados
              </label>
              <button>Salvar disponibilidade</button>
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
          {states[t.status]}
        </strong>
        <span>{categories[t.category]}</span>
        <span>Prioridade {priorities[t.priority].toLowerCase()}</span>
      </div>
      <p className={overdue ? "font-bold text-red-800" : "text-muted"}>
        {t.resolved_at
          ? overdue
            ? "Resolvido com atraso"
            : "Resolvido no prazo"
          : overdue
            ? "Atrasado"
            : "Prazo de resolução"}{" "}
        · {dateTime(t.due_at)}
      </p>
    </div>
  );
}
