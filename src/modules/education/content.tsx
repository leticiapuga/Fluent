import { states, type Version, type Outline } from "./domain";
import { review } from "./editorial-actions";
import { Editor } from "./editor";
function date(value: string) {
  return new Date(value).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
}
function Preview({ id, data }: { id: string; data: Version }) {
  return (
    <div className="grid gap-5 break-words">
      {data.submitted_at && (
        <p className="break-all text-sm">
          Envio em {date(data.submitted_at)} · Autor {data.author_id}
        </p>
      )}
      {data.reviewed_at && (
        <p className="break-all text-sm">
          Revisão em {date(data.reviewed_at)} · Responsável {data.reviewed_by}
        </p>
      )}
      {data.reason && (
        <p className="rounded-xl bg-orange-50 p-4">Justificativa: {data.reason}</p>
      )}
      <Lessons id={id} modules={data.modules} />
    </div>
  );
}
export function Lessons({ id, modules }: { id: string; modules: Outline }) {
  return (
    <div className="grid gap-5 break-words">
      {modules.map((m, i) => (
        <section key={m.id}>
          <h3 className="text-xl">
            {i + 1}. {m.title}
          </h3>
          {m.lessons.map((lesson, j) => (
            <div className="mt-4 grid gap-3 rounded-xl bg-background p-4" key={lesson.id}>
              <strong>
                {i + 1}.{j + 1} {lesson.title} ·{" "}
                {lesson.required ? "Obrigatória" : "Opcional"}
              </strong>
              <p>{lesson.description}</p>
              <p className="whitespace-pre-wrap">{lesson.text}</p>
              {lesson.video && (
                <iframe
                  loading="lazy"
                  src={lesson.video}
                  className="aspect-video w-full"
                  title={lesson.title}
                  allowFullScreen
                />
              )}
              {lesson.files.map((file, index) => (
                <a key={file} href={"/area/arquivos/" + id + "/" + file}>
                  Material {index + 1} (PDF)
                </a>
              ))}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
export function Content({
  admin,
  id,
  current,
  approved,
}: {
  admin: boolean;
  id: string;
  current: Version | null;
  approved: Version | null;
}) {
  const waiting = current?.state === "aguardando";
  return (
    <section id="conteudo" className="grid min-w-0 gap-5 border-t border-border pt-6">
      <h2>Conteúdo do curso</h2>
      <p>
        {current
          ? "Versão " + current.version + " · " + states[current.state]
          : "Nenhuma versão criada."}
      </p>
      {approved && approved.version !== current?.version && (
        <details>
          <summary className="mb-4 font-bold text-primary">
            Versão vigente · {approved.version}
          </summary>
          <Preview id={id} data={approved} />
        </details>
      )}
      {current && (admin || waiting) && <Preview id={id} data={current} />}
      {admin && waiting && (
        <form action={review.bind(null, id, current.revision)}>
          <label>
            Justificativa da rejeição
            <textarea maxLength={1000} name="reason" />
          </label>
          <div className="flex flex-wrap gap-3">
            <button name="decision" value="aprovar">
              Aprovar conteúdo
            </button>
            <button name="decision" value="rejeitar" className="!bg-red-800">
              Rejeitar conteúdo
            </button>
          </div>
          <small>
            A aprovação substitui a versão vigente e mantém a visibilidade comercial do
            curso.
          </small>
        </form>
      )}
      {!admin && !waiting && (
        <>
          {current?.reason && (
            <p className="break-words rounded-xl bg-orange-50 p-4">
              Justificativa: {current.reason}
            </p>
          )}
          {current?.state === "aprovado" && (
            <p>
              A edição criará uma nova versão. A atual segue vigente até a próxima
              aprovação.
            </p>
          )}
          <Editor
            key={current?.revision ?? "nova"}
            id={id}
            initial={current?.modules ?? []}
            revision={current?.revision ?? null}
          />
        </>
      )}
    </section>
  );
}
